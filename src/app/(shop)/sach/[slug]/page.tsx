import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BookGrid, Price, SaleTag, Stars } from '@/components/book-card';
import { BuyBox, WishButton } from '@/components/book-bits';
import { ReviewForm } from '@/components/review-form';
import { getUser } from '@/lib/auth';
import { siteUrl } from '@/lib/env';
import { bookReviews, canReview, getBook, relatedBooks, wishlistIds } from '@/lib/queries';
import { formatDate, money } from '@/lib/text';

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (props: Props) => (await getBook(decodeURIComponent((await props.params).slug))) ?? notFound());

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { book } = await load(props);
  const description = book.description.replace(/\s+/g, ' ').slice(0, 155);
  return { title: `${book.title} - ${book.author}`, description, alternates: { canonical: `/sach/${book.slug}` }, openGraph: { title: book.title, description, images: [book.image] } };
}

export default async function BookPage(props: Props) {
  const { book, category, rating, reviewCount } = await load(props);
  const user = await getUser();
  const [reviews, related, saved, allowed] = await Promise.all([
    bookReviews(book.id), relatedBooks(book.id, book.categoryId, book.author), user ? wishlistIds(user.id) : [] as number[], user ? canReview(user.id, book.id) : false,
  ]);
  const facts: [string, string][] = [
    ['Tác giả', book.author], ['ISBN', book.isbn], ['Số trang', book.pages ? String(book.pages) : ''], ['Kích thước', book.dimensions && `${book.dimensions} cm`],
    ['Bìa', book.cover], ['Trọng lượng', book.weight ? `${book.weight} g` : ''],
  ];
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Book', name: book.title, author: { '@type': 'Person', name: book.author }, isbn: book.isbn || undefined, image: new URL(book.image, siteUrl()).href,
    offers: { '@type': 'Offer', price: book.price, priceCurrency: 'VND', availability: `https://schema.org/${book.stock ? 'InStock' : 'OutOfStock'}`, url: `${siteUrl()}/sach/${book.slug}` },
    ...(rating !== null ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating, reviewCount } } : {}),
  };
  return (
    <div className="wrap pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Đường dẫn" className="mb-6 text-sm text-cocoa-soft"><Link href="/sach" className="hover:underline">Tất cả sách</Link> / <Link href={`/sach?the-loai=${category.slug}`} className="hover:underline">{category.name}</Link></nav>
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,20rem)_1fr] lg:grid-cols-[24rem_1fr] lg:gap-14">
        <div className="relative mx-auto w-full max-w-72 md:sticky md:top-6 md:max-w-none">
          <div className="cover"><img src={book.image} alt={`Bìa sách ${book.title}`} width={560} height={840} className="w-full" /></div>
          <SaleTag book={book} className="absolute top-4 left-0 z-10 text-lg" />
        </div>
        <div>
          <h1 className="text-3xl leading-tight sm:text-[2.6rem]">{book.title}</h1>
          <p className="mt-2 text-lg"><Link href={`/sach?q=${encodeURIComponent(book.author)}`} className="hover:text-berry hover:underline">{book.author}</Link></p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-cocoa-soft">
            {rating !== null ? <><Stars value={rating} /><a href="#danh-gia" className="hover:underline">{rating.toLocaleString('vi-VN')} trên 5, {reviewCount} đánh giá</a></> : <a href="#danh-gia" className="hover:underline">Chưa có đánh giá</a>}
            {book.sold > 0 && <span>Đã bán {book.sold}</span>}
          </p>
          <div className="mt-5"><Price price={book.price} oldPrice={book.oldPrice} large /></div>
          {book.oldPrice > book.price && <p className="mt-1 text-sm text-leaf">Tiết kiệm {money(book.oldPrice - book.price)}</p>}
          <p className={`mt-4 text-sm font-semibold ${book.stock ? 'text-leaf' : 'text-berry'}`}>{book.stock > 10 ? 'Còn hàng' : book.stock ? `Chỉ còn ${book.stock} cuốn` : 'Hết hàng'}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3"><BuyBox id={book.id} stock={book.stock} /><WishButton id={book.id} saved={saved.includes(book.id)} title={book.title} wide /></div>
          <div className="mt-10 max-w-[70ch] border-t border-line pt-8">
            <h2 className="text-2xl">Giới thiệu sách</h2>
            <p className="mt-4 leading-relaxed whitespace-pre-line">{book.description || 'Sách chưa có phần giới thiệu.'}</p>
          </div>
          <h2 className="mt-10 text-2xl">Thông tin chi tiết</h2>
          <dl className="mt-4 max-w-xl">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex border-b border-line py-2.5"><dt className="w-36 shrink-0 text-cocoa-soft">{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>

      <section id="danh-gia" className="mt-16 scroll-mt-6 border-t border-line pt-10">
        <h2 className="text-2xl sm:text-3xl">Đánh giá của người đọc</h2>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_24rem]">
          <div>
            {reviews.length ? (
              <ul className="space-y-6">{reviews.map(r => (
                <li key={r.id} className="border-b border-line pb-6"><p className="flex flex-wrap items-center gap-x-3"><b>{r.name}</b><Stars value={r.rating} /><span className="text-sm text-cocoa-soft">{formatDate(r.createdAt)}</span></p><p className="mt-2 leading-relaxed whitespace-pre-line">{r.content}</p></li>
              ))}</ul>
            ) : <p className="text-cocoa-soft">Chưa có đánh giá nào cho cuốn sách này.</p>}
          </div>
          {allowed ? <ReviewForm bookId={book.id} /> : <p className="bg-sand p-5 text-sm">Bạn có thể đánh giá sau khi mua và nhận cuốn sách này{!user && <>. <Link href={`/dang-nhap?tiep=/sach/${book.slug}`} className="link">Đăng nhập</Link> nếu bạn đã mua</>}.</p>}
        </div>
      </section>
      {related.length > 0 && <section className="mt-16"><h2 className="mb-6 text-2xl sm:text-3xl">Sách cùng thể loại</h2><BookGrid books={related} saved={saved} /></section>}
    </div>
  );
}
