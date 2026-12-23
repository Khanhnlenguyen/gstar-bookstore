import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/actions/auth';
import { AdminLink } from '@/components/admin-link';
import { pendingWork } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'Quản trị', template: '%s | Quản trị G-STAR' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  const { pending, unread } = await pendingWork();
  const links: [string, string, number?][] = [
    ['/admin', 'Tổng quan'], ['/admin/don-hang', 'Đơn hàng', pending], ['/admin/sach', 'Sách'], ['/admin/the-loai', 'Thể loại'], ['/admin/flash-sale', 'Flash sale'], ['/admin/ma-giam-gia', 'Mã giảm giá'], ['/admin/bo-suu-tap', 'Bộ sưu tập'], ['/admin/bai-viet', 'Bài viết'],
    ['/admin/danh-gia', 'Đánh giá'], ['/admin/khach-hang', 'Khách hàng'], ['/admin/gop-y', 'Góp ý', unread], ['/admin/ket-noi', 'Thanh toán và email'], ['/admin/cai-dat', 'Cài đặt'],
  ];
  return (
    <div className="min-h-dvh bg-night lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <Link href="/admin" className="block px-5 pt-5 pb-3"><img src="/logo-toi.png" alt="G-STAR Bookstore, quản trị" className="h-12" /></Link>
        <nav aria-label="Quản trị" className="no-bar flex gap-1 overflow-x-auto p-3 lg:grow lg:flex-col lg:overflow-y-auto">
          {links.map(([href, label, count]) => <AdminLink key={href} href={href}>{label}{Boolean(count) && <span className="ml-2 rounded-full bg-star px-2 text-xs font-bold text-night">{count}</span>}</AdminLink>)}
        </nav>
        <div className="hidden space-y-2 border-t border-white/15 p-5 text-sm lg:block">
          <p className="truncate">{me.name}</p>
          <p className="flex gap-4"><Link href="/" className="underline">Xem cửa hàng</Link></p>
          <form action={logoutAction}><button className="underline">Đăng xuất</button></form>
        </div>
      </aside>
      <main className="min-w-0 bg-mist p-4 sm:p-8 lg:rounded-l-[2rem]">{children}</main>
    </div>
  );
}
