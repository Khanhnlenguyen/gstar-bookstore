import { ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/actions/auth';
import { AdminLink } from '@/components/admin-link';
import { pendingWork } from '@/lib/admin-queries';
import { requireTeam } from '@/lib/auth';
import { can, type Permission } from '@/lib/permissions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'Quản trị', template: '%s | Quản trị G-STAR' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireTeam();
  const work = await pendingWork();
  const groups: [string, [string, string, Permission | 'admin' | 'all', number?][]][] = [
    ['Bán hàng', [['/admin', 'Tổng quan', 'all'], ['/admin/don-hang', 'Đơn hàng', 'don-hang', work.pending], ['/admin/doi-tra', 'Đổi trả', 'don-hang', work.returning], ['/admin/giao-dich', 'Chuyển khoản', 'don-hang', work.transfers]]],
    ['Sách và kho', [['/admin/sach', 'Sách', 'kho'], ['/admin/the-loai', 'Thể loại', 'kho'], ['/admin/kho', 'Kho hàng', 'kho', work.low]]],
    ['Khuyến mãi', [['/admin/flash-sale', 'Flash sale', 'khuyen-mai'], ['/admin/combo', 'Combo', 'khuyen-mai'], ['/admin/ma-giam-gia', 'Mã giảm giá', 'khuyen-mai']]],
    ['Nội dung', [['/admin/bo-suu-tap', 'Bộ sưu tập', 'noi-dung'], ['/admin/bai-viet', 'Bài viết', 'noi-dung'], ['/admin/hoi-dap', 'Hỏi đáp', 'noi-dung', work.asked], ['/admin/danh-gia', 'Đánh giá', 'noi-dung']]],
    ['Khách hàng', [['/admin/khach-hang', 'Khách hàng', 'khach-hang'], ['/admin/gop-y', 'Góp ý', 'khach-hang', work.unread]]],
    ['Quản lý', [['/admin/bao-cao', 'Báo cáo', 'admin'], ['/admin/nhan-vien', 'Nhân viên', 'admin'], ['/admin/nhat-ky', 'Nhật ký', 'admin'], ['/admin/loi', 'Lỗi hệ thống', 'admin', work.faults], ['/admin/sao-luu', 'Sao lưu', 'admin'], ['/admin/ket-noi', 'Kết nối dịch vụ', 'admin'], ['/admin/cai-dat', 'Cài đặt', 'admin']]],
  ];
  const mine = groups.map(([title, links]) => [title, links.filter(([, , need]) => need === 'all' || (need === 'admin' ? me.role === 'admin' : can(me, need)))] as const).filter(([, links]) => links.length);
  return (
    <div className="min-h-dvh bg-night lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <Link href="/admin" className="block px-5 pt-5 pb-3"><img src="/logo-toi.png" alt="G-STAR Bookstore, quản trị" className="h-12" /></Link>
        <nav aria-label="Quản trị" className="no-bar flex gap-1 overflow-x-auto p-3 lg:grow lg:flex-col lg:overflow-y-auto">
          {mine.map(([title, links]) => (
            <div key={title} role="group" aria-label={title} className="flex gap-1 lg:mb-3 lg:flex-col lg:gap-0.5"><p aria-hidden className="hidden px-4 pb-1 text-xs text-white/55 lg:block">{title}</p>
              {links.map(([href, label, , count]) => <AdminLink key={href} href={href}>{label}{Boolean(count) && <span className="ml-2 rounded-full bg-star px-2 text-xs font-bold text-night">{count}</span>}</AdminLink>)}</div>
          ))}
        </nav>
        <div className="hidden space-y-2 border-t border-white/15 p-5 text-sm lg:block">
          <p className="truncate">{me.name}{me.role === 'staff' && ', nhân viên'}</p>
          <p className="flex gap-4"><Link href="/" className="underline">Xem cửa hàng</Link></p>
          <form action={logoutAction}><button className="underline">Đăng xuất</button></form>
        </div>
      </aside>
      <main className="min-w-0 bg-mist p-4 sm:p-8 lg:rounded-l-[2rem]">
        {!me.totpEnabledAt && <p className="no-print mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-card px-4 py-3 text-sm"><ShieldAlert size={19} aria-hidden className="text-ruby" />Tài khoản của bạn vào được trang quản trị chỉ bằng mật khẩu. <Link href="/tai-khoan/bao-mat" className="link">Bật xác thực hai lớp</Link></p>}
        {children}
      </main>
    </div>
  );
}
