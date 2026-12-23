import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/actions/auth';
import { VerifyNotice } from '@/components/verify-notice';
import { requireUser } from '@/lib/auth';
import { mailConfig } from '@/lib/env';

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser('/tai-khoan');
  const links = [['/tai-khoan', 'Đơn hàng'], ['/tai-khoan/yeu-thich', 'Sách yêu thích'], ['/tai-khoan/dia-chi', 'Địa chỉ'], ['/tai-khoan/ho-so', 'Hồ sơ và mật khẩu']] as const;
  return (
    <div className="wrap pt-10">
      {!user.emailVerifiedAt && mailConfig() && <VerifyNotice email={user.email} />}
      <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
        <aside>
          <p className="font-display text-xl font-bold">{user.name}</p><p className="truncate text-sm text-cocoa-soft">{user.email}</p>
          <nav aria-label="Tài khoản" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
            {links.map(([href, label]) => <Link key={href} href={href} className="rounded-lg px-3 py-2.5 font-medium whitespace-nowrap hover:bg-sand lg:-ml-3">{label}</Link>)}
            {user.role === 'admin' && <Link href="/admin" className="rounded-lg px-3 py-2.5 font-medium whitespace-nowrap hover:bg-sand lg:-ml-3">Trang quản trị</Link>}
            <form action={logoutAction} className="lg:-ml-3"><button className="rounded-lg px-3 py-2.5 font-medium whitespace-nowrap hover:bg-sand">Đăng xuất</button></form>
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
