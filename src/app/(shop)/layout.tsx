import { Menu, Search, ShoppingCart, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CartCount } from '@/components/book-bits';
import { SearchBox } from '@/components/search-box';
import { getUser } from '@/lib/auth';
import { getCategories } from '@/lib/queries';
import { getSettings } from '@/lib/settings';
import { money } from '@/lib/text';

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [user, categories, settings] = await Promise.all([getUser(), getCategories(), getSettings()]);
  const notice = settings.announcement || (settings.freeShippingFrom > 0 ? `Miễn phí giao hàng cho đơn từ ${money(settings.freeShippingFrom)}` : '');
  const links = [
    { href: '/sach', label: 'Tất cả sách' },
    ...categories.filter(c => c.total > 0).map(c => ({ href: `/sach?the-loai=${c.slug}`, label: c.name })),
    { href: '/khuyen-mai', label: 'Mã giảm giá' },
    { href: '/tra-cuu', label: 'Tra cứu đơn hàng' },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#noi-dung" className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Đến nội dung chính</a>
      {notice && <p className="bg-cocoa px-4 py-2 text-center text-sm text-white">{notice}</p>}
      <header className="border-b border-line bg-white">
        <div className="wrap flex items-center gap-1 py-3 sm:gap-3 lg:gap-8">
          <details className="group lg:hidden">
            <summary className="grid size-11 list-none place-items-center rounded-lg hover:bg-sand [&::-webkit-details-marker]:hidden" aria-label="Mở menu"><Menu /></summary>
            <nav aria-label="Menu" className="absolute inset-x-0 z-40 mt-3 border-y border-line bg-white shadow-lg">
              <ul className="wrap py-2">{links.map(l => <li key={l.href}><Link href={l.href} className="block py-3 text-lg font-medium">{l.label}</Link></li>)}</ul>
            </nav>
          </details>
          <Link href="/" className="shrink-0" aria-label="G-STAR Bookstore, về trang chủ"><img src="/logo.png" alt="" width={412} height={118} className="h-8 w-auto min-[22rem]:h-9 xs:h-11 sm:h-14" /></Link>
          <div className="hidden min-w-0 grow md:block"><SearchBox /></div>
          <div className="ml-auto flex shrink-0 items-center sm:gap-2">
            <Link href="/sach" className="grid size-11 place-items-center rounded-lg hover:bg-sand md:hidden" aria-label="Tìm sách"><Search /></Link>
            <Link href={user ? (user.role === 'admin' ? '/admin' : '/tai-khoan') : '/dang-nhap'} className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 font-medium hover:bg-sand">
              <UserRound aria-hidden /><span className="sr-only sm:not-sr-only sm:max-w-32 sm:truncate md:sr-only lg:not-sr-only lg:truncate">{user ? (user.role === 'admin' ? 'Quản trị' : user.name.split(' ').at(-1)) : 'Đăng nhập'}</span>
            </Link>
            <Link href="/gio-hang" className="relative flex min-h-11 items-center gap-2 rounded-lg px-2.5 font-medium hover:bg-sand">
              <span className="relative"><ShoppingCart aria-hidden /></span><span className="sr-only sm:not-sr-only sm:whitespace-nowrap md:sr-only lg:not-sr-only lg:whitespace-nowrap">Giỏ hàng</span><CartCount />
            </Link>
          </div>
        </div>
        <nav aria-label="Danh mục" className="hidden border-t border-line lg:block">
          <ul className="wrap flex gap-8">{links.map(l => <li key={l.href}><Link href={l.href} className="block border-b-[3px] border-transparent py-3 text-[0.95rem] font-medium hover:border-star">{l.label}</Link></li>)}</ul>
        </nav>
      </header>
      <main id="noi-dung" className="grow">{children}</main>
      <footer className="mt-20 bg-cocoa text-white/85">
        <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-display text-xl font-bold text-white">G-STAR Bookstore</p>
            <p className="mt-3 text-sm leading-relaxed">Dự án cá nhân của Nguyễn Lê Nguyên Khánh. Website phục vụ học tập, không kinh doanh thực tế.</p>
          </div>
          <FooterList title="Mua sách" links={links.slice(0, -2)} />
          <FooterList title="Hỗ trợ" links={[
            { href: '/tra-cuu', label: 'Tra cứu đơn hàng' }, { href: '/chinh-sach/giao-hang', label: 'Giao hàng và thanh toán' },
            { href: '/chinh-sach/doi-tra', label: 'Đổi trả và hoàn tiền' }, { href: '/chinh-sach/bao-mat', label: 'Bảo mật thông tin' },
          ]} />
          <div>
            <FooterList title="Nhà sách" links={[{ href: '/gioi-thieu', label: 'Giới thiệu' }, { href: '/lien-he', label: 'Liên hệ' }, { href: '/chinh-sach/dieu-khoan', label: 'Điều khoản sử dụng' }]} />
            {(settings.contactEmail || settings.contactPhone) && <p className="mt-3 text-sm">{settings.contactEmail && <a href={`mailto:${settings.contactEmail}`} className="block hover:underline">{settings.contactEmail}</a>}{settings.contactPhone}</p>}
          </div>
        </div>
        <p className="border-t border-white/15 py-5 text-center text-sm">Hình ảnh và nội dung sách thuộc về tác giả và nhà xuất bản.</p>
      </footer>
    </div>
  );
}

const FooterList = ({ title, links }: { title: string; links: { href: string; label: string }[] }) => (
  <div>
    <p className="font-semibold text-white">{title}</p>
    <ul className="mt-3 space-y-2 text-sm">{links.map(l => <li key={l.href}><Link href={l.href} className="hover:text-white hover:underline">{l.label}</Link></li>)}</ul>
  </div>
);
