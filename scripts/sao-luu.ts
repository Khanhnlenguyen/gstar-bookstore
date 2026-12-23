/** Sao lưu từ dòng lệnh, dùng cho lịch hằng tuần trên GitHub: npm run sao-luu -- ten-tep.saoluu */
import { writeFile } from 'node:fs/promises';
import { makeBackup } from '../src/lib/backup';
import { connectPostgres } from '../src/lib/db';

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const password = process.env.BACKUP_PASSWORD ?? '';
  if (!url || password.length < 12) throw new Error('Cần DATABASE_URL và BACKUP_PASSWORD (ít nhất 12 ký tự).');
  const file = process.argv[2] ?? `gstar-${new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)}.saoluu`;
  const pg = await connectPostgres(url);
  try {
    const data = await makeBackup(pg.db, password);
    await writeFile(file, data);
    console.log(`Đã ghi ${file}, ${(data.length / 1024 / 1024).toFixed(2)} MB.`);
  } finally { await pg.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
