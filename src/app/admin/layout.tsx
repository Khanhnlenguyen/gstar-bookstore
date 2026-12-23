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
    ['/admin', 'Tổng quan'], ['/admin/don-hang', 'Đơn hàng', pending], ['/admin/sach', 'Sách'], ['/admin/the-loai', 'Thể loại'], ['/admin/ma-giam-gia', 'Mã giảm giá'],
    ['/admin/danh-gia', 'Đánh giá'], ['/admin/khach-hang', 'Khách hàng'], ['/admin/gop-y', 'Góp ý', unread], ['/admin/ket-noi', 'Thanh toán và email'], ['/admin/cai-dat', 'Cài đặt'],
  ];
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-cocoa text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <Link href="/admin" className="block border-b-4 border-star bg-white px-5 py-3"><img src="/logo.png" alt="G-STAR Bookstore, quản trị" className="h-10" /></Link>
        <nav aria-label="Quản trị" className="flex overflow-x-auto p-2 lg:grow lg:flex-col lg:overflow-y-auto">
          {links.map(([href, label, count]) => <AdminLink key={href} href={href}>{label}{Boolean(count) && <span className="ml-2 rounded-full bg-star px-2 text-xs font-bold text-cocoa">{count}</span>}</AdminLink>)}
        </nav>
        <div className="hidden space-y-2 border-t border-white/15 p-5 text-sm lg:block">
          <p className="truncate">{me.name}</p>
          <p className="flex gap-4"><Link href="/" className="underline">Xem cửa hàng</Link></p>
          <form action={logoutAction}><button className="underline">Đăng xuất</button></form>
        </div>
      </aside>
      <main className="min-w-0 bg-sand p-4 sm:p-8">{children}</main>
    </div>
  );
}
