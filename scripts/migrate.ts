/** Chạy trước mỗi lần build trên Vercel: cập nhật lược đồ và nạp dữ liệu ban đầu */
import { connectPostgres } from '../src/lib/db';
import { seed } from '../src/lib/db/seed';
import { seedExtras } from '../src/lib/db/seed-extras';
import { seedMore } from '../src/lib/db/seed-more';

async function main() {
  // Ưu tiên kết nối trực tiếp của Neon vì migration cần giữ khóa trong suốt phiên
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    console.log('Chưa có DATABASE_URL, bỏ qua bước cập nhật cơ sở dữ liệu.');
    return;
  }
  const pg = await connectPostgres(url);
  try {
    await pg.migrate();
    console.log((await seed(pg.db)) ? 'Đã tạo bảng và nạp 40 cuốn sách.' : 'Cơ sở dữ liệu đã được cập nhật.');
    if (await seedExtras(pg.db)) console.log('Đã thêm bộ sưu tập, bài viết và một đợt flash sale mẫu.');
    if (await seedMore(pg.db)) console.log('Đã thêm combo, trang đọc thử và phiếu nhập mẫu.');
  } finally {
    await pg.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
