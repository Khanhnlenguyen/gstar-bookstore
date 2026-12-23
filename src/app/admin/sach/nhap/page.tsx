import type { Metadata } from 'next';
import Link from 'next/link';
import { ImportForm } from '@/components/ops-forms';
import { requireStaff } from '@/lib/auth';

export const metadata: Metadata = { title: 'Nhập sách từ Excel' };

export default async function ImportPage() {
  await requireStaff('kho');
  return (
    <>
      <Link href="/admin/sach" className="link text-sm">Tất cả sách</Link>
      <h1 className="mt-2 mb-2 text-3xl">Nhập sách từ Excel</h1>
      <p className="mb-6 max-w-3xl text-ink-soft">Sách trùng ISBN hoặc trùng tên được cập nhật giá và thông tin. Sách mới được tạo ở trạng thái ẩn, bạn thêm ảnh bìa rồi bật bán.</p>
      <ImportForm />
    </>
  );
}
