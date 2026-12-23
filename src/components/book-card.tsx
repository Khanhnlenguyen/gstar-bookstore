import { Star } from 'lucide-react';
import Link from 'next/link';
import type { BookCardData } from '@/lib/queries';
import { money, percentOff } from '@/lib/text';
import { AddButton, WishButton } from './book-bits';

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value.toLocaleString('vi-VN')} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} aria-hidden className={value >= i - 0.25 ? 'fill-star text-[#c99a00]' : 'text-cocoa/30'} />)}
    </span>
  );
}

export function Price({ price, oldPrice, large }: { price: number; oldPrice: number; large?: boolean }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold text-berry ${large ? 'text-3xl' : 'text-lg'}`}>{money(price)}</span>
      {oldPrice > price && <s className={`text-cocoa-soft ${large ? 'text-lg' : 'text-sm'}`}><span className="sr-only">Giá bìa </span>{money(oldPrice)}</s>}
    </p>
  );
}

export function SaleTag({ book, className = '' }: { book: { price: number; oldPrice: number }; className?: string }) {
  const off = percentOff(book);
  if (off < 1) return null;
  return <span className={`bg-star px-2 py-1 text-sm font-bold text-cocoa ${className}`}>-{off}%</span>;
}

export function BookCard({ book, saved }: { book: BookCardData; saved?: boolean }) {
  return (
    <li className="relative flex flex-col">
      <Link href={`/sach/${book.slug}`} className="cover aspect-[2/3]" tabIndex={-1} aria-hidden>
        <img src={book.image} alt="" loading="lazy" width={560} height={840} className="size-full object-cover" />
      </Link>
      <SaleTag book={book} className="absolute top-3 left-0 z-10" />
      <WishButton id={book.id} saved={Boolean(saved)} title={book.title} />
      <div className="flex grow flex-col pt-3">
        <h3 className="line-clamp-2 font-sans text-[0.95rem] leading-snug font-semibold tracking-normal">
          <Link href={`/sach/${book.slug}`} className="hover:text-berry">{book.title}</Link>
        </h3>
        <p className="mt-0.5 truncate text-sm text-cocoa-soft">{book.author}</p>
        <div className="mt-auto pt-2">
          {book.rating !== null && <p className="flex items-center gap-1 text-sm text-cocoa-soft"><Stars value={book.rating} size={14} />({book.reviewCount})</p>}
          <Price price={book.price} oldPrice={book.oldPrice} />
          <div className="mt-2"><AddButton id={book.id} stock={book.stock} title={book.title} /></div>
        </div>
      </div>
    </li>
  );
}

export function BookGrid({ books, saved = [] }: { books: BookCardData[]; saved?: number[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
      {books.map(book => <BookCard key={book.id} book={book} saved={saved.includes(book.id)} />)}
    </ul>
  );
}
