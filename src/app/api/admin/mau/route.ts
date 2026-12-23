import { requireStaff } from '@/lib/auth';
import { BOOK_COLUMNS, RECEIPT_COLUMNS } from '@/lib/import';
import { writeXlsx } from '@/lib/sheet';

/** Tệp Excel mẫu để nhập sách hoặc nhập hàng */
export async function GET(request: Request) {
  await requireStaff('kho');
  const receipt = new URL(request.url).searchParams.get('loai') === 'phieu';
  const data = receipt
    ? writeXlsx([[...RECEIPT_COLUMNS], ['9786042000000', 'Tên đúng như trên website', 20, 45000]], [20, 40, 12, 14])
    : writeXlsx([[...BOOK_COLUMNS], ['Ví dụ: Tên sách mới', 'Tên tác giả', 'Manga - Comic', 45000, 50000, 20, 30000, '9786042000000', 192, '11.3 x 17.6', 'Bìa mềm', 150, 'Vài dòng giới thiệu sách']], [36, 24, 22, 12, 12, 10, 12, 18, 10, 14, 12, 12, 50]);
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${receipt ? 'mau-phieu-nhap' : 'mau-nhap-sach'}.xlsx"`, 'Cache-Control': 'no-store' } });
}
