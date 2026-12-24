'use client';

import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { smallCover } from '@/lib/cover';
import { calm } from '@/lib/effects';
import { pageSound } from '@/lib/sound';
import { heightOf, hueOf, spineInk, spineTitle, thickOf } from '@/lib/spine';
import { money } from '@/lib/text';
import { toneOf } from '@/lib/tone';
import { AddButton } from './book-bits';
import { Decor, type DecorKind } from './shelf-decor';

export type WallBook = { id: number; slug: string; title: string; author: string; image: string; pages: number; dimensions: string; category: string; price: number; oldPrice: number; stock: number; preorder: boolean };
type Spine = Pick<WallBook, 'id' | 'slug' | 'title' | 'author' | 'image' | 'pages' | 'dimensions'> & { ribbon?: number };

/** Một tầng kệ. Dùng phím mũi tên để đi giữa các cuốn, Enter để rút sách ra. */
export function Shelf<T extends Spine>({ label, books, open, onOpen, decor = [], children }: {
  label: string; books: T[]; open: number | null; onOpen: (id: number | null) => void; decor?: [number, DecorKind][]; children: (book: T | null) => ReactNode;
}) {
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  const [spot, setSpot] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const show = (id: number) => setSeen(s => s.has(id) ? s : new Set(s).add(id));
  const chosen = books.find(b => b.id === open) ?? null;
  const move = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? books.length - 1 : null;
    if (e.key === 'Escape') onOpen(null);
    if (to === null || to < 0 || to >= books.length) return;
    e.preventDefault();
    setSpot(to);
    list.current?.querySelectorAll<HTMLButtonElement>('button[data-spine]')[to]?.focus();
  };
  return (
    <section aria-label={label} className="scroll-mt-20 scroll-mb-20">
      <div className="no-bar overflow-x-auto overflow-y-hidden px-[max(1rem,calc((100%-76rem)/2+1.5rem))] pt-12">
        <div className="w-max min-w-full">
        <ul ref={list} className="wall flex items-end [transform-style:preserve-3d]">
          {books.map((b, i) => {
            const tone = toneOf(b.image);
            const pulled = b.id === open;
            const style = { '--h': heightOf(b.dimensions), '--thick': `${thickOf(b.pages)}px`, '--tone': tone, '--spine-ink': spineInk(tone) } as CSSProperties;
            return [
              ...decor.filter(([at]) => at === i).map(([, kind]) => <Decor key={`t-${kind}`} kind={kind} />),
              <li key={b.id} data-wall={b.id} data-open={pulled} className="wall-slot" style={style}>
                <button type="button" data-spine tabIndex={i === Math.min(spot, books.length - 1) ? 0 : -1} aria-expanded={pulled} aria-label={`${b.title}, ${b.author}`}
                  className="absolute inset-0 outline-offset-4 [transform-style:preserve-3d]" onPointerEnter={() => show(b.id)} onFocus={() => { show(b.id); setSpot(i); }} onKeyDown={e => move(e, i)}
                  onClick={e => {
                    show(b.id); pageSound(); onOpen(pulled ? null : b.id);
                    const slot = e.currentTarget.parentElement!;
                    if (!pulled) setTimeout(() => {
                      const behavior = calm() ? 'auto' : 'smooth';
                      const strip = slot.closest<HTMLElement>('.no-bar');
                      // Khách bấm sang trang khác trước khi cuốn sách mở xong
                      if (!strip?.isConnected) return;
                      strip.scrollTo({ left: strip.scrollLeft + slot.getBoundingClientRect().left + slot.offsetWidth / 2 - strip.clientWidth / 2, behavior });
                      strip.parentElement!.scrollIntoView({ block: 'nearest', behavior });
                    }, 480);
                  }}>
                  <span aria-hidden className="wall-body">
                    <span className="book-back" />
                    <span className="book-spine">
                      <Mark id={b.id} />
                      <span className={`min-h-0 grow truncate py-1 text-center leading-none [writing-mode:vertical-rl] ${b.id % 3 ? 'font-display' : 'font-sans'} ${b.pages > 260 ? 'text-[1.02rem] xl:text-[1.3rem]' : 'text-[0.86rem] xl:text-[1.05rem]'} font-semibold`}>{spineTitle(b.title)}</span>
                      <svg viewBox="0 0 20 20" className="size-3 shrink-0 xl:size-4 fill-current opacity-80"><path d="m10 1 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L10 14.8 4.4 18l1.3-6.2L1 7.5l6.3-.7Z" /></svg>
                      {b.ribbon !== undefined && <span className="absolute top-0 right-1.5 w-2 bg-star shadow-md transition-[height] duration-700 [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-6px),0_100%)]" style={{ height: `${Math.max(10, b.ribbon * 100)}%` }} />}
                    </span>
                    <span className="book-pages" />
                    <span className="book-front">{(seen.has(b.id) || pulled) && <img src={smallCover(b.image)} alt="" draggable={false} className="size-full object-cover" />}</span>
                  </span>
                </button>
              </li>,
            ];
          })}
          {decor.filter(([at]) => at >= books.length).map(([, kind]) => <Decor key={`t-${kind}`} kind={kind} />)}
        </ul>
        <div className="wall-board" />
        </div>
      </div>
      <div className="wrap max-w-[76rem] pt-4 pb-2" aria-live="polite">{children(chosen)}</div>
    </section>
  );
}

/** Hoa văn ở đầu gáy, đổi theo từng cuốn để kệ không đều tăm tắp */
function Mark({ id }: { id: number }) {
  const kind = id % 4;
  if (kind === 0) return <span className="h-1 w-3/4 shrink-0 rounded-full bg-current opacity-60" />;
  if (kind === 1) return <span className="flex w-full shrink-0 flex-col gap-1"><i className="h-px bg-current opacity-70" /><i className="h-px bg-current opacity-70" /></span>;
  if (kind === 2) return <span className="size-2 shrink-0 rotate-45 bg-current opacity-70" />;
  return <span className="h-3 w-full shrink-0 bg-current opacity-25" />;
}

const MODES = [['the-loai', 'Thể loại'], ['mau', 'Màu gáy'], ['cao', 'Chiều cao'], ['ten', 'Tên sách']] as const;
type Mode = (typeof MODES)[number][0];

function arrange(books: WallBook[], mode: Mode, rows: number): { label: string; books: WallBook[] }[] {
  if (mode === 'the-loai') return [...new Set(books.map(b => b.category))].map(name => ({ label: name, books: books.filter(b => b.category === name) }));
  const sorted = [...books].sort(mode === 'mau' ? (a, b) => hueOf(a.image) - hueOf(b.image) : mode === 'cao' ? (a, b) => heightOf(b.dimensions) - heightOf(a.dimensions) || b.pages - a.pages : (a, b) => a.title.localeCompare(b.title, 'vi'));
  const size = Math.ceil(sorted.length / rows);
  return Array.from({ length: rows }, (_, i) => ({ label: `Tầng ${i + 1}`, books: sorted.slice(i * size, (i + 1) * size) })).filter(r => r.books.length);
}

const DECOR: [number, DecorKind][][] = [[[6, 'dong-ho'], [99, 'cay']], [[4, 'cay'], [99, 'meo']], [[0, 'sao'], [9, 'dong-ho']]];

/** Nhãn dưới kệ: tên tầng, hoặc thông tin cuốn vừa rút ra */
function BuyLabel({ book, label, total, close }: { book: WallBook | null; label: string; total: number; close: () => void }) {
  if (!book) return <p className="flex min-h-28 items-start gap-3 text-white/75 sm:min-h-16"><b className="font-display text-lg text-white">{label}</b><span className="pt-0.5">{total} cuốn</span></p>;
  return (
    <div key={book.id} data-book={book.id} className="animate-hien-len flex min-h-28 flex-wrap items-center gap-x-5 gap-y-3 sm:min-h-16">
      <img src={smallCover(book.image)} alt="" className="hidden h-16 w-11 rounded-[2px_4px_4px_2px] object-cover sm:block" />
      <div className="min-w-0 grow basis-60"><p className="line-clamp-1 font-display text-lg font-semibold">{book.title}</p><p className="truncate text-sm text-white/75">{book.author}{book.pages ? `, ${book.pages} trang` : ''}</p></div>
      <p className="text-lg font-bold text-star">{money(book.price)}{book.oldPrice > book.price && <s className="ml-2 text-sm font-normal text-white/65"><span className="sr-only">Giá bìa </span>{money(book.oldPrice)}</s>}</p>
      <div className="flex items-center gap-2"><AddButton id={book.id} stock={book.stock} title={book.title} preorder={book.preorder} className="!border-white/40 !bg-transparent text-white" /><Link href={`/sach/${book.slug}`} className="btn btn-small btn-star">Xem sách</Link><button type="button" onClick={close} className="btn-icon size-9 hover:bg-white/10" aria-label="Cất sách vào kệ"><X size={18} /></button></div>
    </div>
  );
}

/** Cả bức tường. Đổi cách xếp thì từng cuốn tự trượt sang chỗ mới. */
export function BookWall({ books }: { books: WallBook[] }) {
  const [mode, setMode] = useState<Mode>('the-loai');
  const [open, setOpen] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, DOMRect> | null>(null);
  const rows = new Set(books.map(b => b.category)).size || 1;
  const spots = () => new Map([...box.current!.querySelectorAll<HTMLElement>('[data-wall]')].map(el => [el.dataset.wall!, el.getBoundingClientRect()]));

  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || !box.current || calm()) return;
    let i = 0;
    for (const el of box.current.querySelectorAll<HTMLElement>('[data-wall]')) {
      const from = old.get(el.dataset.wall!);
      if (!from) continue;
      const to = el.getBoundingClientRect();
      const [dx, dy] = [from.left - to.left, from.top - to.top];
      if (Math.abs(dx) + Math.abs(dy) < 2) continue;
      el.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: `translate3d(${dx * .4}px, ${dy * .4 - 24}px, 60px)`, offset: .5 }, { transform: 'none' }], { duration: 760, delay: (i++ % 16) * 16, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
    }
  }, [mode]);

  return (
    <div ref={box} className="wall-room pt-6 pb-10 text-white">
      <div className="wrap max-w-[76rem]">
        <div role="group" aria-label="Cách xếp sách" className="flex w-fit flex-wrap gap-1 rounded-[1.6rem] bg-black/25 p-1">
          {MODES.map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key} onClick={() => { if (key === mode) return; before.current = spots(); setOpen(null); setMode(key); }} className="min-h-10 rounded-full px-2.5 text-sm sm:px-4 font-semibold transition-colors hover:text-star aria-pressed:bg-star aria-pressed:text-night">{label}</button>)}
        </div>
      </div>
      {arrange(books, mode, rows).map((row, i) => (
        <Shelf key={i} label={row.label} books={row.books} open={open} onOpen={setOpen} decor={DECOR[i % DECOR.length]}>{book => <BuyLabel book={book} label={row.label} total={row.books.length} close={() => setOpen(null)} />}</Shelf>
      ))}
    </div>
  );
}

/** Một tầng kệ xếp theo màu, đặt ở trang chủ */
export function WallTeaser({ books, total }: { books: WallBook[]; total: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const sorted = [...books].sort((a, b) => hueOf(a.image) - hueOf(b.image));
  return (
    <section className="wall-room mt-20 pt-14 pb-8 text-white">
      <div className="wrap max-w-[76rem]"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-3xl sm:text-4xl">Rút một cuốn khỏi kệ</h2><p className="mt-2 text-white/80">Gáy sách xếp theo màu, cao thấp đúng theo khổ sách thật.</p></div><Link href="/tuong-sach" className="group inline-flex items-center gap-2 font-semibold hover:text-star">Xem cả bức tường {total} cuốn<ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" /></Link></div></div>
      <Shelf label="Kệ sách xếp theo màu" books={sorted} open={open} onOpen={setOpen} decor={[[8, 'meo'], [99, 'cay']]}>{book => <BuyLabel book={book} label="Bấm vào một gáy sách để xem bìa" total={sorted.length} close={() => setOpen(null)} />}</Shelf>
    </section>
  );
}
