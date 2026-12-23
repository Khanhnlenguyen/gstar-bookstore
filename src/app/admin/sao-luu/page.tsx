import type { Metadata } from 'next';
import { BackupForm } from '@/components/ops-forms';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: 'Sao lưu' };
const Code = ({ children }: { children: string }) => <code className="bg-mist px-1.5 py-0.5 text-sm break-all">{children}</code>;

export default async function BackupPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="mb-2 text-3xl">Sao lưu</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Bản sao lưu chứa toàn bộ dữ liệu, gồm cả thông tin khách hàng, nên tệp được mã hóa bằng mật khẩu bạn đặt.</p>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="panel"><h2 className="mb-4 text-xl">Tải về máy</h2><BackupForm /></section>
        <section className="panel space-y-3"><h2 className="text-xl">Sao lưu hằng tuần</h2><p>GitHub tự sao lưu mỗi Chủ nhật và giữ bản đã mã hóa trong 90 ngày. Để bật, mở kho mã trên GitHub, vào Settings, Secrets and variables, Actions rồi thêm:</p><p><Code>DATABASE_URL</Code> là chuỗi kết nối của Neon</p><p><Code>BACKUP_PASSWORD</Code> là mật khẩu mở tệp, ít nhất 12 ký tự</p>
          <h2 className="pt-3 text-xl">Khôi phục</h2><p>Chạy trên máy có mã nguồn, với một cơ sở dữ liệu trống:</p><p><Code>npm run khoi-phuc -- gstar-2026-12-24.saoluu</Code></p><p className="text-sm text-ink-soft">Lệnh hỏi hai biến ở trên và không chạy trên cơ sở dữ liệu đang có đơn hàng, trừ khi bạn thêm --ghi-de.</p></section>
      </div>
    </>
  );
}
