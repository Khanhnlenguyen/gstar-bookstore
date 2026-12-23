import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import { getTableName, is, sql } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import type { DB } from './db';
import * as schema from './db/schema';

const MAGIC = Buffer.from('GSTAR-SAOLUU-1\n');
/** Dữ liệu tạm hoặc bí mật ngắn hạn, không cần giữ */
const SKIP = new Set(['sessions', 'tokens', 'rate_limits', 'shipping_quotes']);
const zip = promisify(gzip);
const unzip = promisify(gunzip);
const keyOf = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) =>
  scrypt(password.normalize('NFC'), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key)));

const TABLES = (Object.values(schema) as unknown[]).filter((t): t is PgTable => is(t, PgTable));

/** Bảng cha đứng trước bảng con, để khi khôi phục không vướng khóa ngoại */
export function tablesInOrder(): string[] {
  const done: string[] = [];
  const visit = (table: PgTable) => {
    const name = getTableName(table);
    if (done.includes(name)) return;
    for (const key of getTableConfig(table).foreignKeys) { const parent = key.reference().foreignTable as PgTable; if (parent !== table) visit(parent); }
    done.push(name);
  };
  TABLES.forEach(visit);
  return done;
}

const rowsOf = <T>(result: unknown): T[] => (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];

/** Toàn bộ dữ liệu, nén rồi mã hóa AES-256-GCM bằng mật khẩu do người sao lưu đặt */
export async function makeBackup(db: DB, password: string): Promise<Buffer> {
  const parts: string[] = [];
  let version = '';
  await db.transaction(async tx => {
    // Một ảnh chụp nhất quán: đơn đặt trong lúc sao lưu không làm lệch các bảng
    version = rowsOf<{ v: string }>(await tx.execute(sql`select coalesce(max(created_at), 0)::text as v from drizzle.__drizzle_migrations`))[0]?.v ?? '';
    for (const name of tablesInOrder()) {
      if (SKIP.has(name)) continue;
      const rows = rowsOf<{ j: string }>(await tx.execute(sql`select row_to_json(t)::text as j from ${sql.identifier(name)} t`));
      parts.push(`${JSON.stringify(name)}:[${rows.map(r => r.j).join(',')}]`);
    }
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
  const body = await zip(Buffer.from(`{"meta":${JSON.stringify({ madeAt: new Date().toISOString(), version })},"tables":{${parts.join(',')}}}`));
  const [salt, iv] = [randomBytes(16), randomBytes(12)];
  const cipher = createCipheriv('aes-256-gcm', await keyOf(password, salt), iv);
  const sealed = Buffer.concat([cipher.update(body), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), sealed]);
}

export type Backup = { meta: { madeAt: string; version: string }; tables: Record<string, unknown[]> };
export async function openBackup(file: Buffer, password: string): Promise<Backup> {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Đây không phải tệp sao lưu của G-STAR Bookstore.');
  const at = MAGIC.length;
  const decipher = createDecipheriv('aes-256-gcm', await keyOf(password, file.subarray(at, at + 16)), file.subarray(at + 16, at + 28));
  decipher.setAuthTag(file.subarray(at + 28, at + 44));
  let body: Buffer;
  try { body = Buffer.concat([decipher.update(file.subarray(at + 44)), decipher.final()]); } catch { throw new Error('Sai mật khẩu hoặc tệp sao lưu đã bị hỏng.'); }
  return JSON.parse((await unzip(body)).toString('utf8'));
}

/** Ghi đè toàn bộ dữ liệu bằng bản sao lưu. Cơ sở dữ liệu phải có sẵn cấu trúc bảng mới nhất. */
export async function restoreBackup(db: DB, backup: Backup): Promise<Record<string, number>> {
  const order = tablesInOrder();
  const counts: Record<string, number> = {};
  await db.transaction(async tx => {
    await tx.execute(sql.raw(`truncate ${order.map(n => `"${n}"`).join(', ')} restart identity cascade`));
    for (const name of order) {
      const rows = backup.tables[name] ?? [];
      const columns = getTableConfig(TABLES.find(t => getTableName(t) === name)!).columns.map(c => c.name);
      for (let i = 0; i < rows.length; i += 200) {
        const part = rows.slice(i, i + 200) as Record<string, unknown>[];
        // Bản sao lưu cũ có thể thiếu cột mới, những cột đó nhận giá trị mặc định
        const present = columns.filter(c => c in part[0]!).map(c => sql.identifier(c));
        await tx.execute(sql`insert into ${sql.identifier(name)} (${sql.join(present, sql`, `)}) select ${sql.join(present, sql`, `)} from json_populate_recordset(null::${sql.identifier(name)}, ${JSON.stringify(part)}::json)`);
      }
      counts[name] = rows.length;
      if (columns.includes('id')) await tx.execute(sql`select setval(s, coalesce((select max(id::text::int) from ${sql.identifier(name)} where id::text ~ '^[0-9]+$'), 1)) from pg_get_serial_sequence(${name}, 'id') s where s is not null`);
    }
  });
  return counts;
}
