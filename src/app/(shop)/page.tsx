import Link from 'next/link';
import { BookGrid } from '@/components/book-card';
import { VoucherTicket } from '@/components/voucher-ticket';
import { getUser } from '@/lib/auth';
import { activeVouchers, findBooks, getCategories, wishlistIds } from '@/lib/queries';

export const dynamic = 'force-dynamic';

/** Chiều cao so le để kệ sách trông tự nhiên */
const HEIGHTS = ['h-[86%]', 'h-full', 'h-[74%]', 'h-[92%]', 'h-[80%]', 'h-[97%]', 'h-[76%]', 'h-[90%]'];

export default async function HomePage() {
  const [sale, best, categories, vouchers, user] = await Promise.all([
    findBooks({ sort: 'giam-gia', inStock: true, perPage: 13 }), findBooks({ sort: 'ban-chay', inStock: true, perPage: 5 }), getCategories(), activeVouchers(), getUser(),
  ]);
  const saved = user ? await wishlistIds(user.id) : [] as number[];
  const shown = categories.filter(c => c.total > 0).slice(0, 4);
  const groups = await Promise.all(shown.map(async c => ({ ...c, books: (await findBooks({ category: c.slug, perPage: 5 })).items })));
  const shelf = sale.items.slice(5, 13);
  const total = categories.reduce((sum, c) => sum + c.total, 0);

  return (
    <>
      <section className="overflow-hidden bg-star">
        <div className="wrap grid items-end gap-x-12 pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-14">
          <div className="pb-10 lg:pb-20">
            <h1 className="text-[2.6rem] leading-[1.05] sm:text-6xl">Tìm cuốn sách tiếp theo của bạn</h1>
            <p className="mt-5 max-w-md text-lg">{total} đầu sách văn học và manga, giảm đến {sale.items[0] ? Math.round((1 - sale.items[0].price / sale.items[0].oldPrice) * 100) : 0}% so với giá bìa. Đặt mua không cần tài khoản.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/sach" className="btn btn-dark">Xem tất cả sách</Link>
              <Link href="/khuyen-mai" className="btn border border-cocoa hover:bg-white/50">Lấy mã giảm giá</Link>
            </div>
          </div>
          <div className="min-w-0">
            <ul className="-mr-[calc((100vw-min(100vw,80rem))/2+1.5rem)] flex h-60 items-end gap-3 overflow-x-auto pt-4 [scrollbar-width:none] sm:h-80 sm:gap-4 lg:h-[22.5rem]">
              {shelf.map((book, i) => (
                <li key={book.id} className={`${HEIGHTS[i % HEIGHTS.length]} aspect-[2/3] shrink-0`}>
                  <Link href={`/sach/${book.slug}`} aria-label={book.title} className="cover h-full transition-transform duration-200 hover:-translate-y-3 focus-visible:-translate-y-3">
                    <img src={book.image} alt="" width={560} height={840} className="size-full object-cover" />
                  </Link>
                </li>
              ))}
            </ul>
            <div aria-hidden className="-mx-[50vw] h-4 bg-cocoa sm:h-5" />
          </div>
        </div>
      </section>

      <div className="wrap space-y-16 pt-14 sm:space-y-20">
        <Section title="Giảm giá nhiều nhất" href="/sach?sap-xep=giam-gia"><BookGrid books={sale.items.slice(0, 5)} saved={saved} /></Section>
        {best.items.filter(b => b.sold > 0).length >= 5 && <Section title="Bán chạy" href="/sach?sap-xep=ban-chay"><BookGrid books={best.items} saved={saved} /></Section>}
        {vouchers.length > 0 && (
          <Section title="Mã giảm giá đang có" href="/khuyen-mai">
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{vouchers.slice(0, 3).map(v => <VoucherTicket key={v.voucher.code} {...v} />)}</ul>
          </Section>
        )}
        {groups.map(g => <Section key={g.id} title={g.name} href={`/sach?the-loai=${g.slug}`}><BookGrid books={g.books} saved={saved} /></Section>)}
      </div>
    </>
  );
}

const Section = ({ title, href, children }: { title: string; href: string; children: React.ReactNode }) => (
  <section>
    <div className="mb-6 flex items-baseline justify-between gap-4"><h2 className="text-2xl sm:text-3xl">{title}</h2><Link href={href} className="link whitespace-nowrap" aria-label={`Xem tất cả: ${title}`}>Xem tất cả</Link></div>
    {children}
  </section>
);
