import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/actions/auth';
import { NavLink } from '@/components/shell-bits';
import { VerifyNotice } from '@/components/verify-notice';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { mailConfig } from '@/lib/env';
import { isTeam } from '@/lib/permissions';
import { unreadCount } from '@/lib/queries';
import { starBalance } from '@/lib/services/stars';

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser('/tai-khoan');
  const [unread, stars] = await Promise.all([unreadCount(user.id), getDb().then(db => starBalance(db, user.id))]);
  const links: [string, string, string?][] = [
    ['/tai-khoan', 'Đơn hàng'], ['/tai-khoan/ke-sach', 'Kệ sách của tôi'], ['/tai-khoan/nam-doc-sach', 'Năm đọc sách'], ['/tai-khoan/sao-thuong', 'Sao thưởng', stars.toLocaleString('vi-VN')], ['/tai-khoan/thong-bao', 'Thông báo', unread ? String(unread) : undefined],
    ['/tai-khoan/yeu-thich', 'Sách yêu thích'], ['/tai-khoan/dia-chi', 'Địa chỉ'], ['/tai-khoan/ho-so', 'Hồ sơ và mật khẩu'], ['/tai-khoan/bao-mat', 'Xác thực hai lớp'],
  ];
  const item = 'flex items-center justify-between gap-3 rounded-full px-4 py-2.5 font-medium whitespace-nowrap transition-colors hover:bg-mist aria-[current]:bg-night aria-[current]:text-white dark:aria-[current]:bg-star dark:aria-[current]:text-night';
  return (
    <div className="wrap pt-10">
      {!user.emailVerifiedAt && mailConfig() && <VerifyNotice email={user.email} />}
      <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-4"><span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-emerald font-display text-2xl font-semibold text-star">{user.name.split(' ').at(-1)?.[0]}</span><div className="min-w-0"><p className="line-clamp-2 font-display text-lg leading-tight font-semibold">{user.name}</p><p className="truncate text-sm text-ink-soft">{user.email}</p></div></div>
          <nav aria-label="Tài khoản" className="no-bar mt-5 flex gap-1 overflow-x-auto lg:flex-col">
            {links.map(([href, label, note]) => <NavLink key={href} href={href} className={item}>{label}{note && <span className="rounded-full bg-star px-2 text-xs font-bold text-night">{note}</span>}</NavLink>)}
            {isTeam(user) && <Link href="/admin" className={item}>Trang quản trị</Link>}
            <form action={logoutAction}><button className={`${item} w-full`}>Đăng xuất</button></form>
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

