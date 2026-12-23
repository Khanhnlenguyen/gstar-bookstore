/** Khôi phục từ bản sao lưu: npm run khoi-phuc -- ten-tep.saoluu [--ghi-de] */
import { readFile } from 'node:fs/promises';
import { count } from 'drizzle-orm';
import { openBackup, restoreBackup } from '../src/lib/backup';
import { connectPostgres } from '../src/lib/db';
import { orders } from '../src/lib/db/schema';

async function main() {
  const [file, ...flags] = process.argv.slice(2);
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!file || !url || !process.env.BACKUP_PASSWORD) throw new Error('Cách dùng: đặt DATABASE_URL và BACKUP_PASSWORD, rồi chạy npm run khoi-phuc -- ten-tep.saoluu');
  const backup = await openBackup(await readFile(file), process.env.BACKUP_PASSWORD);
  const pg = await connectPostgres(url);
  try {
    await pg.migrate();
    const [row] = await pg.db.select({ total: count() }).from(orders);
    if (row?.total && !flags.includes('--ghi-de')) throw new Error(`Cơ sở dữ liệu này đang có ${row.total} đơn hàng. Thêm --ghi-de nếu bạn chắc chắn muốn thay toàn bộ.`);
    const counts = await restoreBackup(pg.db, backup);
    console.log(`Đã khôi phục bản sao lưu ngày ${backup.meta.madeAt}:`);
    for (const [name, total] of Object.entries(counts)) if (total) console.log(`  ${name}: ${total}`);
  } finally { await pg.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
