import { BookOpen, CalendarClock, Clock, Gift, Star, Truck, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Expand } from '@/components/expand';
import { BookGrid, Price, SaleTag, Stars } from '@/components/book-card';
import { BuyBox, WishButton } from '@/components/book-bits';
import { BundleCard } from '@/components/bundle-bits';
import { PreviewReader } from '@/components/preview-reader';
import { Questions } from '@/components/question-bits';
import { BookViewer } from '@/components/book-viewer';
import { Countdown } from '@/components/countdown';
import { ReviewList, ShareButton, StockAlert, Together } from '@/components/detail-bits';
import { RecentBooks } from '@/components/recent';
import { ShelfButton } from '@/components/shelf-button';
import { ReviewForm } from '@/components/review-form';
import { getUser } from '@/lib/auth';
import { mailConfig, siteUrl } from '@/lib/env';
import { FLASH_PER_ORDER, isPreorder, unitPrice } from '@/lib/pricing';
import { authorsOf, bookQuestions, bookReviews, boughtTogether, canReview, getBook, getBundles, previewOf, relatedBooks, wishlistIds } from '@/lib/queries';
import { getDb } from '@/lib/db';
import { shelfOf } from '@/lib/services/reading';
import { getSettings } from '@/lib/settings';
import { formatDate, money } from '@/lib/text';
import { REVIEW_STARS } from '@/lib/tiers';
import { toneOf } from '@/lib/tone';

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (props: Props) => (await getBook(decodeURIComponent((await props.params).slug))) ?? notFound());

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { book } = await load(props);
  const description = book.description.replace(/\s+/g, ' ').slice(0, 155);
  return { title: `${book.title} - ${book.author}`, description, alternates: { canonical: `/sach/${book.slug}` }, openGraph: { title: book.title, description } };
}

/** Ước tính 1,4 phút cho một trang chữ, 0,35 phút cho một trang truyện tranh */
function readingTime(pages: number, comic: boolean): string {
  const minutes = pages * (comic ? 0.35 : 1.4);
  return minutes < 60 ? `${Math.max(10, Math.round(minutes / 5) * 5)} phút` : `${(Math.round(minutes / 30) / 2).toLocaleString('vi-VN')} giờ`;
}

export default async function BookPage(props: Props) {
  const { book, category, rating, reviewCount, flash } = await load(props);
  const user = await getUser();
  const [onShelf, reviews, related, together, saved, allowed, settings, pages, questions, bundles] = await Promise.all([
    user ? getDb().then(db => shelfOf(db, user.id)).then(list => list.some(b => b.id === book.id)) : false, bookReviews(book.id, user?.id), relatedBooks(book.id, book.categoryId, book.author), boughtTogether(book.id, book.categoryId), user ? wishlistIds(user.id) : [] as number[],
    user ? canReview(user.id, book.id) : false, getSettings(), previewOf(book.id), bookQuestions(book.id), getBundles(),
  ]);
  const mine = bundles.filter(b => b.books.some(x => x.id === book.id));
  const preorder = isPreorder(book.releaseAt);
  const priced = { ...book, flash };
  const now = unitPrice(priced);
  const facts: [string, string][] = [
    ['Tác giả', book.author], ['Thể loại', category.name], ['ISBN', book.isbn], ['Số trang', book.pages ? String(book.pages) : ''], ['Kích thước', book.dimensions && `${book.dimensions} cm`],
    ['Bìa', book.cover], ['Trọng lượng', book.weight ? `${book.weight} g` : ''],
  ];
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Book', name: book.title, author: authorsOf(book.author).map(a => ({ '@type': 'Person', name: a.name })), isbn: book.isbn || undefined, numberOfPages: book.pages || undefined, image: new URL(book.image, siteUrl()).href,
    offers: { '@type': 'Offer', price: now, priceCurrency: 'VND', availability: `https://schema.org/${!book.stock ? 'OutOfStock' : preorder ? 'PreOrder' : 'InStock'}`, url: `${siteUrl()}/sach/${book.slug}` },
    ...(rating !== null ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating, reviewCount } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[36rem] [mask-image:linear-gradient(#000,transparent)]" style={{ background: `radial-gradient(50rem 30rem at 22% 30%, color-mix(in oklab, ${toneOf(book.image)} 38%, transparent), transparent 70%)` }} />
        <div className="wrap relative pt-6 lg:pt-11">
          <nav aria-label="Đường dẫn" className="mb-6 text-sm text-ink-soft"><Link href="/sach" className="hover:underline">Tất cả sách</Link> / <Link href={`/sach?the-loai=${category.slug}`} className="hover:underline">{category.name}</Link></nav>
          <div className="grid items-start gap-10 md:grid-cols-2 lg:grid-cols-[30rem_1fr] lg:gap-14" data-book={book.id}>
            <div className="relative md:sticky md:top-24"><BookViewer id={book.id} image={book.image} title={book.title} pages={book.pages} /><SaleTag book={priced} className="absolute top-0 left-0 z-10 rounded-l-full !px-4 text-lg" /></div>
            <div>
              <h1 className="text-3xl leading-tight sm:text-[2.7rem]">{book.title}</h1>
              <p className="mt-3 text-lg">{authorsOf(book.author).map((a, i) => <span key={a.slug}>{i > 0 && ', '}<Link href={`/tac-gia/${a.slug}`} className="underline-grow pb-0.5 hover:text-ruby">{a.name}</Link></span>)}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-ink-soft">
                {rating !== null ? <><Stars value={rating} /><a href="#danh-gia" className="hover:underline">{rating.toLocaleString('vi-VN')} trên 5, {reviewCount} đánh giá</a></> : <a href="#danh-gia" className="hover:underline">Chưa có đánh giá</a>}
                {book.sold > 0 && <span>Đã bán {book.sold}</span>}
              </p>
              {flash && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(105deg,#8f0a35,#d4144f_60%,#ff5a3c)] px-5 py-3 text-white">
                  <p className="flex items-center gap-2 font-semibold"><Zap aria-hidden className="fill-star text-star" />Flash sale, còn {flash.left} suất</p><Countdown to={flash.endsAt} label="Flash sale kết thúc sau" small />
                </div>
              )}
              {preorder && book.releaseAt && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald px-5 py-3 text-white">
                  <p className="flex items-center gap-2 font-semibold"><CalendarClock aria-hidden className="text-star" />Phát hành ngày {formatDate(book.releaseAt)}</p><Countdown to={book.releaseAt.toISOString()} label="Sách phát hành sau" small />
                </div>
              )}
              <div className="mt-6"><Price book={priced} large /></div>
              {book.oldPrice > now && <p className="mt-1 text-leaf">Tiết kiệm {money(book.oldPrice - now)} so với giá bìa</p>}
              {flash && <p className="mt-1 text-sm text-ink-soft">Giá flash sale áp dụng cho tối đa {Math.min(FLASH_PER_ORDER, flash.left)} cuốn mỗi đơn.</p>}
              <p className={`mt-4 text-sm font-semibold ${book.stock ? 'text-leaf' : 'text-ruby'}`}>{preorder && book.stock ? 'Nhận đặt trước, giao ngay khi sách phát hành' : book.stock > 10 ? 'Còn hàng' : book.stock ? `Chỉ còn ${book.stock} cuốn` : 'Hết hàng'}</p>
              <div className="mt-4">{book.stock ? <BuyBox id={book.id} stock={book.stock} preorder={preorder} /> : <StockAlert bookId={book.id} email={user?.email} canMail={Boolean(mailConfig())} />}</div>
              <div className="mt-3 flex flex-wrap gap-3">{pages.length > 0 && <PreviewReader pages={pages.map(({ text, image }) => ({ text, image }))} title={book.title} author={book.author} cover={book.image}>{book.stock > 0 && <BuyBox id={book.id} stock={book.stock} preorder={preorder} />}</PreviewReader>}<WishButton id={book.id} saved={saved.includes(book.id)} title={book.title} wide />{user && <ShelfButton key={String(onShelf)} id={book.id} on={onShelf} />}<ShareButton title={book.title} /></div>
              <ul className="mt-7 grid gap-x-6 gap-y-3 border-y border-line py-5 text-[0.95rem] sm:grid-cols-2">
                <Perk icon={Truck}>{settings.freeShippingFrom ? `Miễn phí giao cho đơn từ ${money(settings.freeShippingFrom)}` : `Phí giao ${money(settings.shippingFee)}`}</Perk>
                <Perk icon={Star}>Nhận {Math.floor(now / 1000)} sao khi giao xong</Perk>
                <Perk icon={Gift}>Có gói quà kèm thiệp</Perk>
                {book.pages > 0 && <Perk icon={Clock}>Đọc khoảng {readingTime(book.pages, category.slug === 'manga-comic')}</Perk>}
              </ul>
              <div className="mt-9 max-w-[68ch]"><h2 className="flex items-center gap-3 text-2xl"><BookOpen aria-hidden className="text-emerald dark:text-star" />Giới thiệu sách</h2><div className="mt-4"><Expand><p className="text-[1.05rem] leading-[1.75] whitespace-pre-line">{book.description || 'Sách chưa có phần giới thiệu.'}</p></Expand></div></div>
              <h2 className="mt-10 text-2xl">Thông tin chi tiết</h2>
              <dl className="mt-4 max-w-xl overflow-hidden rounded-2xl border border-line">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex px-4 py-2.5 odd:bg-mist"><dt className="w-36 shrink-0 text-ink-soft">{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
          </div>
        </div>
      </div>
      <div className="wrap">
        {book.stock > 0 && together.books.length > 0 && <Together main={{ ...book, rating, reviewCount, flash, hasPreview: pages.length > 0 }} others={together.books} real={together.real} />}
        {mine.length > 0 && <section className="mt-20"><h2 className="mb-8 text-3xl sm:text-4xl">Mua trọn bộ, giảm thêm</h2><ul className={`grid gap-6 ${mine.length > 1 ? 'md:grid-cols-2 lg:grid-cols-3' : 'max-w-xl'}`}>{mine.slice(0, 3).map(b => <BundleCard key={b.id} bundle={b} current={book.id} />)}</ul></section>}
        <section id="danh-gia" className="mt-20 scroll-mt-24">
          <h2 className="text-3xl sm:text-4xl">Đánh giá của người đọc</h2>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
            <div>{reviews.length ? <ReviewList reviews={reviews} /> : <p className="text-ink-soft">Chưa có đánh giá nào. Mỗi đánh giá của người mua được cộng {REVIEW_STARS} sao.</p>}</div>
            {allowed ? <ReviewForm bookId={book.id} /> : <p className="h-fit rounded-2xl bg-mist p-5 text-sm">Bạn có thể đánh giá sau khi mua và nhận cuốn sách này{!user && <>. <Link href={`/dang-nhap?tiep=/sach/${book.slug}`} className="link">Đăng nhập</Link> nếu bạn đã mua</>}.</p>}
          </div>
        </section>
        <Questions bookId={book.id} slug={book.slug} list={questions} signedIn={Boolean(user)} />
        {related.length > 0 && <section className="mt-20"><h2 className="mb-8 text-3xl sm:text-4xl">Sách cùng thể loại</h2><BookGrid books={related} saved={saved} /></section>}
      </div>
      <RecentBooks current={book.id} />
    </>
  );
}

const Perk = ({ icon: Icon, children }: { icon: typeof Star; children: React.ReactNode }) => <li className="flex items-center gap-2.5"><Icon size={20} aria-hidden className="shrink-0 text-emerald dark:text-star" />{children}</li>;
