import { CalendarClock, Star, Zap } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Flash } from '@/lib/pricing';
import { isPreorder, unitPrice } from '@/lib/pricing';
import type { BookCardData } from '@/lib/queries';
import { formatDate, money, percentOff } from '@/lib/text';
import { Book3D } from './book-3d';
import { AddButton, WishButton } from './book-bits';
import { CoverLink } from './cover-link';

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value.toLocaleString('vi-VN')} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} aria-hidden className={value >= i - 0.25 ? 'fill-star text-[#b98a00] dark:text-star' : 'text-ink/30'} />)}
    </span>
  );
}

type Priced = { price: number; oldPrice: number; flash?: Flash | null };

export function Price({ book, large }: { book: Priced; large?: boolean }) {
  const now = unitPrice(book);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span data-testid="gia-ban" className={`font-bold text-ruby ${large ? 'text-4xl' : 'text-lg'}`}>{money(now)}</span>
      {book.oldPrice > now && <s className={`text-ink-soft ${large ? 'text-lg' : 'text-sm'}`}><span className="sr-only">Giá bìa </span>{money(book.oldPrice)}</s>}
    </p>
  );
}

export function SaleTag({ book, className = '' }: { book: Priced; className?: string }) {
  const off = percentOff({ price: unitPrice(book), oldPrice: book.oldPrice });
  if (off < 1) return null;
  return <span className={`inline-flex items-center gap-1 rounded-r-full py-1 pr-3 pl-2 text-sm font-bold ${book.flash ? 'bg-ruby text-white' : 'bg-star text-night'} ${className}`}>{book.flash && <Zap size={14} className="fill-star text-star" aria-label="Flash sale" />}-{off}%</span>;
}

export function BookCard({ book, saved, index = 0 }: { book: BookCardData; saved?: boolean; index?: number }) {
  return (
    <li className="group flex flex-col" data-book={book.id}>
      <div className="relative">
        <CoverLink bookId={book.id} href={`/sach/${book.slug}`} className="book shelf-item px-1" style={{ '--i': index % 5 } as CSSProperties} tabIndex={-1} aria-hidden>
          <Book3D image={book.image} className={`book-tilt ${book.stock ? '' : 'opacity-60'}`} />
        </CoverLink>
        {isPreorder(book.releaseAt) ? <span className="absolute top-3 left-1 z-10 inline-flex items-center gap-1 rounded-r-full bg-emerald py-1 pr-3 pl-2 text-sm font-bold text-star"><CalendarClock size={14} aria-hidden />{formatDate(new Date(book.releaseAt!))}</span> : <SaleTag book={book} className="absolute top-3 left-1 z-10" />}
        <WishButton id={book.id} saved={Boolean(saved)} title={book.title} />
        <div aria-hidden className="plank -mx-2 sm:-mx-3" />
      </div>
      <div className="flex grow flex-col pt-4">
        <h3 className="line-clamp-2 font-sans text-[0.95rem] leading-snug font-semibold tracking-normal"><Link href={`/sach/${book.slug}`} className="transition-colors hover:text-ruby">{book.title}</Link></h3>
        <p className="mt-0.5 truncate text-sm text-ink-soft">{book.author}</p>
        <div className="mt-auto pt-2">
          {book.rating !== null && <p className="flex items-center gap-1 text-sm text-ink-soft"><Stars value={book.rating} size={14} />({book.reviewCount})</p>}
          <Price book={book} />
          <AddButton id={book.id} stock={book.stock} title={book.title} className="mt-2 w-full" preorder={isPreorder(book.releaseAt)} />
        </div>
      </div>
    </li>
  );
}

export function BookGrid({ books, saved = [] }: { books: BookCardData[]; saved?: number[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
      {books.map((book, i) => <BookCard key={book.id} book={book} saved={saved.includes(book.id)} index={i} />)}
    </ul>
  );
}
