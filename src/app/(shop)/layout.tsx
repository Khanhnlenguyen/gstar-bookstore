import { Bell, Menu, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CartButton } from '@/components/cart-drawer';
import { CartSync } from '@/components/cart-sync';
import { AmbienceButton, AmbiencePanel } from '@/components/ambience';
import { LampButton } from '@/components/lamp';
import { MegaMenu } from '@/components/mega-menu';
import { Palette } from '@/components/palette';
import { InstallButton } from '@/components/pwa';
import { SearchBox } from '@/components/search-box';
import { BottomBar, MobileMenu, NavLink, PageMotion, ScrollTop } from '@/components/shell-bits';
import { Stardust } from '@/components/stardust';
import { Assistant } from '@/components/assistant';
import { Garland } from '@/components/season';
import { TrackPage } from '@/components/track';
import { getUser } from '@/lib/auth';
import { aiConfig } from '@/lib/env';
import { isTeam } from '@/lib/permissions';
import { seasonNow } from '@/lib/season';
import { currentFlashSale, findBooks, getBundles, getCategories, getCollections, unreadCount } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { money } from '@/lib/text';

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [user, categories, settings, collections, flash, bundles] = await Promise.all([getUser(), getCategories(), getSettings(), getCollections(), currentFlashSale(), getBundles()]);
  const season = seasonNow(settings.season);
  const team = user ? isTeam(user) : false;
  const shown = categories.filter(c => c.total > 0);
  const [groups, unread] = await Promise.all([
    Promise.all(shown.slice(0, 6).map(async c => ({ slug: c.slug, name: c.name, total: c.total, books: (await findBooks({ category: c.slug, sort: 'ban-chay', perPage: 5 })).items.map(({ slug, title, image }) => ({ slug, title, image })) }))),
    user ? unreadCount(user.id) : 0,
  ]);
  const account = user ? (team ? '/admin' : '/tai-khoan') : '/dang-nhap';
  const news = [
    settings.announcement, settings.freeShippingFrom > 0 && `Miễn phí giao hàng cho đơn từ ${money(settings.freeShippingFrom)}`, flash?.running && `${flash.sale.name}: flash sale đang mở`,
    bundles[0] && `Mua trọn bộ, giảm đến ${Math.max(...bundles.map(b => b.percent))}%`, 'Tích sao mỗi lần mua, đổi mã giảm giá', `Gói quà kèm thiệp in lời nhắn của bạn, chỉ ${money(settings.giftFee)}`,
  ].filter((t): t is string => Boolean(t));
  const nav: [string, string][] = [['/flash-sale', 'Flash sale'], ...(bundles.length ? [['/combo', 'Combo'] as [string, string]] : []), ['/tuong-sach', 'Tường sách'], ['/doan-sach', 'Đoán sách'], ['/bo-suu-tap', 'Bộ sưu tập'], ['/khuyen-mai', 'Mã giảm giá'], ['/goc-doc-sach', 'Góc đọc sách']];
  const extra: [string, string][] = [['/tac-gia', 'Tác giả'], ['/tim-sach-hop-ban', 'Tìm sách hợp bạn']];
  const mobile: [string, string][] = [['/sach', 'Tất cả sách'], ...shown.map((c): [string, string] => [`/sach?the-loai=${c.slug}`, c.name]), ...nav, ...extra, ['/tra-cuu', 'Tra cứu đơn hàng']];
  const places: [string, string, string?][] = [
    ['/', 'Trang chủ'], ...mobile, ['/gio-hang', 'Giỏ hàng'], ['/tai-khoan', 'Đơn hàng của tôi', 'tài khoản'], ['/tai-khoan/ke-sach', 'Kệ sách của tôi', 'đang đọc mục tiêu'], ['/tai-khoan/nam-doc-sach', 'Năm đọc sách của tôi', 'tổng kết'],
    ['/tai-khoan/sao-thuong', 'Sao thưởng', 'điểm danh đổi quà'], ['/tai-khoan/yeu-thich', 'Sách yêu thích'], ['/tai-khoan/ho-so', 'Hồ sơ và mật khẩu'], ['/chinh-sach/giao-hang', 'Giao hàng và thanh toán'], ['/chinh-sach/doi-tra', 'Đổi trả và hoàn tiền'], ['/gioi-thieu', 'Giới thiệu'], ['/lien-he', 'Liên hệ'],
    ...(team ? [['/admin', 'Trang quản trị', 'admin'] as [string, string, string]] : []),
  ];
  const ideas = [...collections.slice(0, 4).map(c => ({ label: c.name, href: `/bo-suu-tap/${c.slug}` })), { label: 'Đang giảm giá', href: '/sach?sap-xep=giam-gia' }];
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <CartSync userId={user?.id ?? null} />
      <a href="#noi-dung" className="btn btn-star sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Đến nội dung chính</a>
      <div role="region" aria-label="Ưu đãi" className="no-print overflow-hidden bg-star py-1.5 text-sm font-medium text-night">
        <div className="animate-chay-ngang flex w-max hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:justify-center">
          {[0, 1].map(half => (
            <ul key={half} aria-hidden={half === 1} className={`flex shrink-0 ${half ? 'motion-reduce:hidden' : ''}`}>
              {[...news, ...news].map((n, i) => <li key={i} aria-hidden={i >= news.length} className={`flex items-center px-6 whitespace-nowrap ${i ? 'motion-reduce:hidden' : ''}`}><svg viewBox="0 0 20 20" aria-hidden className="mr-3 size-3.5 fill-[#d4144f]"><path d="M10 0Q10 10 20 10 10 10 10 20 10 10 0 10 10 10 10 0Z" /></svg>{n}</li>)}
            </ul>
          ))}
        </div>
      </div>
      <header className="no-print header-shrink sticky top-0 z-40 bg-night text-white">
        <div className="wrap flex items-center gap-1 py-2.5 sm:gap-3 lg:gap-8">
          <MobileMenu label={<summary className="btn-icon list-none hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="Mở menu"><Menu /></summary>}>
            <nav aria-label="Menu" className="animate-hien-len absolute inset-x-0 top-full max-h-[75dvh] overflow-auto bg-card text-ink shadow-2xl"><ul className="wrap grid grid-cols-2 gap-x-4 py-3">{mobile.map(([href, label]) => <li key={href}><Link href={href} className="block border-b border-line py-3 font-medium">{label}</Link></li>)}</ul><div className="wrap pt-2 pb-6 sm:hidden"><AmbiencePanel /></div></nav>
          </MobileMenu>
          <Link href="/" className="shrink-0" aria-label="G-STAR Bookstore, về trang chủ"><img src="/logo-toi.png" alt="" width={412} height={118} className="h-8 w-auto min-[22rem]:h-9 xs:h-11 sm:h-13" /></Link>
          <div className="hidden min-w-0 grow md:block"><SearchBox ideas={ideas} /></div>
          <div className="ml-auto flex shrink-0 items-center">
            <Link href="/sach" className="btn-icon hover:bg-white/10 md:hidden" aria-label="Tìm sách"><Search size={21} /></Link>
            <AmbienceButton />
            <LampButton />
            {user && <Link href="/tai-khoan/thong-bao" className="btn-icon relative hidden hover:bg-white/10 hover:text-star xs:grid" aria-label={unread ? `Thông báo, ${unread} tin mới` : 'Thông báo'}><Bell size={21} />{unread > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-ruby px-1 text-[0.65rem] font-bold">{unread}</span>}</Link>}
            <Link href={account} className="hidden min-h-11 items-center gap-2 rounded-full px-3 font-medium hover:bg-white/10 hover:text-star xs:flex">
              <UserRound size={21} aria-hidden /><span className="sr-only lg:not-sr-only lg:max-w-28 lg:truncate">{user ? (team ? 'Quản trị' : user.name.split(' ').at(-1)) : 'Đăng nhập'}</span>
            </Link>
            <CartButton shippingFee={settings.shippingFee} freeShippingFrom={settings.freeShippingFrom} />
          </div>
        </div>
      </header>
      <div className="no-print relative z-30 hidden bg-night text-white lg:block">
        <div className="wrap relative flex items-end gap-7">
          <MegaMenu groups={groups} collections={collections.map(({ slug, name }) => ({ slug, name }))} more={extra} />
          <nav aria-label="Trang chính" className="grow"><ul className="flex gap-7">{nav.map(([href, label]) => <li key={href}><NavLink href={href} className="underline-grow block py-3 text-[0.95rem] font-medium text-white/85 hover:text-star aria-[current]:text-star">{label}</NavLink></li>)}<li className="ml-auto"><NavLink href="/tra-cuu" className="block py-3 text-[0.95rem] text-white/70 hover:text-star">Tra cứu đơn hàng</NavLink></li></ul></nav>
        </div>
        {season && <Garland season={season} />}
      </div>
      <main id="noi-dung" className="grow"><PageMotion>{children}</PageMotion></main>
      <footer className="no-print relative mt-24 overflow-hidden bg-night text-white/80">
        <Stardust count={34} className="opacity-60" />
        <div className="wrap relative grid grid-cols-2 gap-x-6 gap-y-10 pt-14 pb-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <img src="/logo-toi.png" alt="G-STAR Bookstore" width={412} height={118} className="h-14 w-auto" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">Dự án cá nhân của Nguyễn Lê Nguyên Khánh. Website phục vụ học tập, không kinh doanh thực tế.</p>
            {(settings.contactEmail || settings.contactPhone) && <p className="mt-3 text-sm">{settings.contactEmail && <a href={`mailto:${settings.contactEmail}`} className="block hover:text-star">{settings.contactEmail}</a>}{settings.contactPhone}</p>}
            <InstallButton />
          </div>
          <FooterList title="Mua sách" links={[['/sach', 'Tất cả sách'], ...shown.map((c): [string, string] => [`/sach?the-loai=${c.slug}`, c.name]), ['/tuong-sach', 'Tường sách'], ['/bo-suu-tap', 'Bộ sưu tập'], ['/tac-gia', 'Tác giả']]} />
          <FooterList title="Ưu đãi" links={[['/flash-sale', 'Flash sale'], ['/combo', 'Combo trọn bộ'], ['/khuyen-mai', 'Mã giảm giá'], ['/doan-sach', 'Đoán sách mỗi ngày'], ['/tai-khoan/sao-thuong', 'Sao thưởng'], ['/tim-sach-hop-ban', 'Tìm sách hợp bạn'], ['/goc-doc-sach', 'Góc đọc sách']]} />
          <FooterList title="Hỗ trợ" links={[['/tra-cuu', 'Tra cứu đơn hàng'], ['/chinh-sach/giao-hang', 'Giao hàng và thanh toán'], ['/chinh-sach/doi-tra', 'Đổi trả và hoàn tiền'], ['/chinh-sach/sao-thuong', 'Sao thưởng và flash sale'], ['/chinh-sach/bao-mat', 'Bảo mật thông tin'], ['/chinh-sach/dieu-khoan', 'Điều khoản sử dụng'], ['/gioi-thieu', 'Giới thiệu'], ['/lien-he', 'Liên hệ']]} />
        </div>
        <p className="relative border-t border-white/15 px-4 py-5 text-center text-sm">Hình ảnh và nội dung sách thuộc về tác giả và nhà xuất bản.</p>
      </footer>
      <TrackPage />
      <Palette pages={places} />
      <ScrollTop />
      <Assistant smart={Boolean(aiConfig())} />
      <BottomBar account={account} />
    </div>
  );
}

const FooterList = ({ title, links }: { title: string; links: [string, string][] }) => (
  <div>
    <p className="font-display text-lg font-semibold text-white">{title}</p>
    <ul className="mt-3 space-y-2.5 text-sm">{links.map(([href, label]) => <li key={href}><Link href={href} className="underline-grow pb-0.5 transition-colors hover:text-star">{label}</Link></li>)}</ul>
  </div>
);
