import { ArrowRight, Zap } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Post } from '@/lib/db/schema';
import type { BookCardData, currentFlashSale } from '@/lib/queries';
import { formatDate, money, percentOff } from '@/lib/text';
import { smallCover } from '@/lib/cover';
import { toneOf } from '@/lib/tone';
import { Book3D } from './book-3d';
import { AddButton } from './book-bits';
import { CoverLink } from './cover-link';

export type Sale = NonNullable<Awaited<ReturnType<typeof currentFlashSale>>>;

export function FlashCard({ book, item, running }: { book: BookCardData; item: Sale['items'][number]['item']; running: boolean }) {
  const left = item.quota - item.sold;
  const part = Math.round(item.sold / item.quota * 100);
  const label = !left ? 'Đã hết suất' : item.sold ? `Đã bán ${item.sold}/${item.quota}` : `Còn ${left} suất`;
  return (
    <li className="group flex w-44 shrink-0 snap-start flex-col rounded-2xl bg-card p-3 text-ink shadow-lg transition-transform duration-300 hover:-translate-y-1.5 sm:w-52 xl:w-[11.75rem]" data-book={book.id}>
      <div className="relative">
        <CoverLink bookId={book.id} href={`/sach/${book.slug}`} className="book px-2 pt-1" tabIndex={-1} aria-hidden><Book3D image={book.image} className={`book-tilt ${left && book.stock ? '' : 'opacity-50'}`} /></CoverLink>
        <span className="absolute -top-1 right-0 grid size-12 rotate-12 place-items-center rounded-full bg-star text-sm font-bold text-night shadow-md">-{percentOff({ price: item.price, oldPrice: book.oldPrice })}%</span>
      </div>
      <h3 className="mt-4 line-clamp-2 min-h-[2.75em] font-sans text-sm leading-snug font-semibold tracking-normal"><Link href={`/sach/${book.slug}`} className="hover:text-ruby">{book.title}</Link></h3>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2"><b className="text-lg text-ruby">{money(item.price)}</b><s className="text-xs text-ink-soft"><span className="sr-only">Giá bìa </span>{money(book.oldPrice)}</s></p>
      <div className="relative mt-2 h-5 overflow-hidden rounded-full bg-ruby-soft text-xs font-semibold" role="img" aria-label={left ? `Đã bán ${item.sold} trên ${item.quota} suất` : 'Đã hết suất'}>
        <span className="absolute inset-0 grid place-items-center text-ink" aria-hidden>{label}</span>
        <span className="absolute inset-0 grid place-items-center bg-gradient-to-r from-[#cf3a1c] to-[#d4144f] text-white" style={{ clipPath: `inset(0 ${100 - Math.max(part, 8)}% 0 0 round 99px)` }} aria-hidden>{label}</span>
      </div>
      {running && <AddButton id={book.id} stock={left ? book.stock : 0} title={book.title} className="mt-3 w-full" />}
    </li>
  );
}

export const FlashTitle = ({ sale }: { sale: Sale }) => <span className="flex items-center gap-2"><Zap aria-hidden className="size-9 fill-star text-star motion-safe:animate-pulse" />{sale.sale.name}</span>;

const TILES = [
  { box: 'bg-star text-night', note: 'text-night/75' }, { box: 'bg-emerald text-white', note: 'text-white/80' }, { box: 'bg-[#ffb3c6] text-[#4a0a20]', note: 'text-[#4a0a20]/80' }, { box: 'bg-night text-white', note: 'text-white/80' },
];
/** Ô thể loại, ba bìa sách xòe ra khi rê chuột */
export function CategoryTile({ name, slug, total, covers, index, wide }: { name: string; slug: string; total: number; covers: string[]; index: number; wide?: boolean }) {
  const tile = TILES[index % TILES.length]!;
  return (
    <li className={`rise ${wide ? 'md:col-span-2' : ''}`}>
      <Link href={`/sach?the-loai=${slug}`} className={`group relative flex h-56 overflow-hidden rounded-3xl p-6 sm:h-64 sm:p-8 ${tile.box}`}>
        <div className="relative z-10 flex max-w-[52%] flex-col"><h3 className="text-2xl leading-tight sm:text-3xl">{name.replace(' - ', '\u00a0- ')}</h3><p className={`mt-2 ${tile.note}`}>{total} đầu sách</p><span className="mt-auto inline-flex items-center gap-2 font-semibold">Xem kệ sách<ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1.5" /></span></div>
        <div aria-hidden className="absolute right-4 -bottom-12 h-56 w-36 sm:right-5 sm:-bottom-14 sm:h-64 sm:w-40">
          {covers.slice(0, 3).map((src, i) => (
            <img key={src} src={smallCover(src)} alt="" loading="lazy" width={560} height={840} className="absolute bottom-0 left-1/2 w-28 origin-bottom -translate-x-1/2 rounded-[2px_5px_5px_2px] object-cover shadow-xl transition-transform duration-500 ease-out-soft [transform:rotate(var(--a))] group-hover:[transform:rotate(var(--b))_translateY(-20px)] sm:w-32"
              style={{ '--a': `${(i - 1) * 9}deg`, '--b': `${(i - 1) * 21}deg`, zIndex: i === 1 ? 3 : i } as CSSProperties} />
          ))}
        </div>
      </Link>
    </li>
  );
}

/** Màu nền của từng bộ sưu tập, chọn theo mã để không đổi khi sắp xếp lại */
export const COLLECTION_TONES = [['#c4420f', '#6e1405'], ['#1a4fa0', '#0a1f52'], ['#b8103f', '#5a0520'], ['#0d7565', '#053029'], ['#7a2a86', '#33093f'], ['#a9660a', '#4c2400']] as const;
export const collectionTone = (id: number) => COLLECTION_TONES[(id - 1) % COLLECTION_TONES.length]!;

export function CollectionCard({ collection: c, large }: { collection: { id: number; slug: string; name: string; description: string; books: { image: string }[] }; large?: boolean }) {
  const [from, to] = collectionTone(c.id);
  return (
    <li className="rise h-full">
      <Link href={`/bo-suu-tap/${c.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-3xl p-6 text-white sm:p-8" style={{ background: `radial-gradient(36rem 26rem at 88% 0, color-mix(in oklab, ${from} 70%, white 14%), transparent 62%), linear-gradient(150deg, ${from}, ${to})` }}>
        <h3 className={large ? 'text-3xl' : 'text-2xl'}>{c.name}</h3>
        <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-white/85">{c.description}</p>
        <div aria-hidden className="mt-auto flex items-end pt-8">
          {c.books.slice(0, 5).map((b, i) => <img key={b.image} src={smallCover(b.image)} alt="" loading="lazy" width={560} height={840} className="-mr-5 w-[21%] rounded-[2px_4px_4px_2px] shadow-lg transition-transform duration-500 ease-out-soft group-hover:-translate-y-2" style={{ transitionDelay: `${i * 45}ms`, zIndex: 5 - i }} />)}
        </div>
        <span className="mt-6 inline-flex items-center gap-2 font-semibold text-star">Xem {c.books.length} cuốn<ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1.5" /></span>
      </Link>
    </li>
  );
}

export function PostCard({ post, image }: { post: Post; image?: string }) {
  return (
    <li className="rise">
      <Link href={`/goc-doc-sach/${post.slug}`} className="group block">
        <span className="relative grid h-52 place-items-center overflow-hidden rounded-3xl" style={{ background: `linear-gradient(140deg, ${toneOf(image ?? post.slug)}, var(--color-night))` }}>
          {image && <img src={smallCover(image)} alt="" loading="lazy" width={560} height={840} className="w-28 rotate-[-7deg] rounded-[2px_5px_5px_2px] shadow-2xl transition-transform duration-500 ease-out-soft group-hover:scale-110 group-hover:rotate-0" />}
        </span>
        <span className="mt-4 block text-sm text-ink-soft">{formatDate(post.createdAt)}</span>
        <span className="mt-1 block font-display text-xl leading-snug font-semibold transition-colors group-hover:text-ruby">{post.title}</span>
        <span className="mt-2 line-clamp-2 text-ink-soft">{post.excerpt}</span>
      </Link>
    </li>
  );
}
