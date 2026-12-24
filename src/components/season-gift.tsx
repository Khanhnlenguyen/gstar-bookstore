'use client';

import { Gift, X } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, type CSSProperties } from 'react';
import { calm, starBurst } from '@/lib/effects';
import { spineInk, spineTitle } from '@/lib/spine';
import { money } from '@/lib/text';
import { toneOf } from '@/lib/tone';
import { AddButton } from './book-bits';
import { Book3D } from './book-3d';
import type { WallBook } from './book-wall';

const BULBS = ['#ffd91f', '#ff5d85', '#6fdcae', '#7cc7ff', '#ff8a4c'];

/** Cuốn sách vừa rơi khỏi cây hoặc nằm trong bao lì xì */
function Found({ book, close, note }: { book: WallBook; close: () => void; note: string }) {
  return (
    <div key={book.id} data-book={book.id} role="status" className="animate-hien-len relative mt-7 flex max-w-lg items-center gap-5 rounded-3xl bg-card p-5 text-ink shadow-2xl">
      <Link href={`/sach/${book.slug}`} className="book w-24 shrink-0 sm:w-28" tabIndex={-1} aria-hidden><Book3D image={book.image} depth={18} sizes="7rem" eager style={{ transform: 'rotateY(-22deg)' }} /></Link>
      <div className="min-w-0"><p className="pr-7 text-sm text-ink-soft">{note}</p><h3 className="mt-1 line-clamp-2 text-xl leading-snug"><Link href={`/sach/${book.slug}`} className="hover:text-ruby">{book.title}</Link></h3><p className="truncate text-sm text-ink-soft">{book.author}</p><p className="mt-1 text-lg font-bold text-ruby">{money(book.price)}</p><AddButton id={book.id} stock={book.stock} title={book.title} preorder={book.preorder} className="mt-3" /></div>
      <button type="button" onClick={close} aria-label="Đóng gợi ý" className="btn-icon absolute top-1 right-1 size-9 text-ink-soft hover:bg-mist"><X size={17} /></button>
    </div>
  );
}

/** Cây thông xếp bằng sách thật trong kho. Rung cây thì tuyết rơi và một cuốn rớt xuống. */
export function BookTree({ books }: { books: WallBook[] }) {
  const [gift, setGift] = useState<WallBook | null>(null);
  const [round, setRound] = useState(0);
  const tree = useRef<HTMLDivElement>(null);
  const layers = books.slice(0, 11);
  const pool = books.filter(b => b.stock > 0);
  const shake = () => {
    if (!pool.length) return;
    const next = pool[(round * 7 + 3 + new Date().getSeconds()) % pool.length]!;
    setRound(r => r + 1);
    const box = tree.current!.getBoundingClientRect();
    if (!calm()) {
      tree.current!.animate([0, -3.4, 3, -2.4, 1.8, -1, 0].map(a => ({ transform: `rotate(${a}deg)` })), { duration: 760, easing: 'ease-in-out' });
      starBurst(box.left + box.width / 2, box.top + 40, 34);
    }
    setTimeout(() => setGift(next), calm() ? 0 : 520);
  };
  return (
    <section className="relative mt-20 overflow-hidden bg-[radial-gradient(44rem_30rem_at_74%_42%,#17806e,#062b27_75%)] text-white">
      <div className="wrap grid items-center gap-x-10 gap-y-12 pt-16 lg:grid-cols-2">
        <div className="pb-4 lg:pb-16">
          <h2 className="text-4xl sm:text-5xl">Cây thông này xếp bằng sách</h2>
          <p className="mt-4 max-w-md text-lg text-white/85">{layers.length} cuốn đang có trên kệ, chồng lên nhau và quấn đèn. Rung nhẹ một cái, một cuốn sẽ rơi xuống cho bạn.</p>
          <div className="mt-7 flex flex-wrap gap-3"><button type="button" onClick={shake} className="btn btn-star min-h-12 px-7"><Gift size={18} aria-hidden />Rung cây</button><Link href="/combo" className="btn btn-ghost min-h-12 px-7">Mua trọn bộ làm quà</Link></div>
          {gift && <Found book={gift} close={() => setGift(null)} note="Rơi xuống từ cây thông" />}
        </div>
        <div className="relative mx-auto w-full max-w-md self-end">
          <div ref={tree} className="relative flex origin-bottom flex-col items-center">
            <img src="/star.png" alt="" width={196} height={196} className="relative z-10 -mb-2 h-24 w-auto drop-shadow-[0_0_26px_rgb(255_217_31/.8)]" />
            {layers.map((b, i) => {
              const tone = toneOf(b.image);
              return (
                <div key={b.id} className="shelf-item relative" style={{ '--i': layers.length - i } as CSSProperties}>
                  <Link href={`/sach/${b.slug}`} title={b.title} className="tree-book px-5 text-[0.82rem] font-semibold" style={{ '--tone': tone, '--spine-ink': spineInk(tone), '--w': `min(${7.5 + i * 1.95}rem, ${26 + i * 6.8}vw)`, '--t': `${28 + (b.pages > 300 ? 8 : b.pages > 180 ? 4 : 0)}px`, '--x': `${((i * 37) % 13) - 6}px`, '--r': `${(((i * 53) % 9) - 4) * 0.22}deg` } as CSSProperties}><span className="truncate">{spineTitle(b.title)}</span></Link>
                  {[8, 50, 90].filter((_, k) => i > 2 || k !== 1).map((left, k) => <span key={left} aria-hidden className="bulb animate-den-nhay" style={{ left: `${left + ((i * 11) % 9) - 4}%`, bottom: -7, '--c': BULBS[(i + k) % BULBS.length], animationDelay: `${((i * 3 + k) % 5) * -0.55}s` } as CSSProperties} />)}
                </div>
              );
            })}
            <span aria-hidden className="h-12 w-16 bg-[linear-gradient(90deg,#4a2c12,#8a5a2a_45%,#3c230d)]" />
          </div>
          <div aria-hidden className="relative -mx-16 h-14 rounded-[50%_50%_0_0/100%_100%_0_0] bg-[linear-gradient(180deg,#fff,#cfe9e1)]">
            <span className="absolute -top-9 left-[21%] h-14 w-16 rounded-md bg-ruby before:absolute before:inset-y-0 before:left-1/2 before:w-2.5 before:-translate-x-1/2 before:bg-star after:absolute after:-top-3 after:left-1/2 after:h-4 after:w-9 after:-translate-x-1/2 after:rounded-[50%] after:border-4 after:border-star" />
            <span className="absolute -top-5 right-[20%] h-10 w-20 rounded-md bg-emerald before:absolute before:inset-y-0 before:left-1/2 before:w-2.5 before:-translate-x-1/2 before:bg-white after:absolute after:-top-3 after:left-1/2 after:h-4 after:w-9 after:-translate-x-1/2 after:rounded-[50%] after:border-4 after:border-white" />
          </div>
        </div>
      </div>
    </section>
  );
}

const WISHES = ['Năm mới đọc thêm một cuốn', 'Bình an trong từng trang sách', 'Gặp đúng cuốn sách đúng lúc', 'Mỗi tối một chương thật vui', 'Kệ đầy sách, nhà đầy chuyện', 'Đọc đến đâu, sáng đến đó'];
/** Hái lộc đầu xuân: mỗi bao lì xì giấu một cuốn sách */
export function LuckyBranch({ books }: { books: WallBook[] }) {
  const picks = books.filter(b => b.stock > 0).slice(0, WISHES.length);
  const [open, setOpen] = useState<number | null>(null);
  const book = open === null ? null : picks[open];
  return (
    <section className="relative mt-20 overflow-hidden bg-[radial-gradient(46rem_28rem_at_50%_0,#c2184a,#5d0a26_80%)] py-16 text-center text-white">
      <div className="wrap max-w-5xl">
        <h2 className="text-4xl sm:text-5xl">Hái lộc đầu xuân</h2><p className="mx-auto mt-3 max-w-md text-lg text-white/90">Mỗi bao lì xì giấu một cuốn sách và một lời chúc. Bạn chọn bao nào?</p>
        <svg viewBox="0 0 900 90" aria-hidden className="mx-auto mt-6 w-full"><path d="M10 70C180 10 320 60 470 34S760 20 890 62" fill="none" stroke="#5a3417" strokeWidth="10" strokeLinecap="round" />{Array.from({ length: 15 }, (_, i) => <g key={i} transform={`translate(${40 + i * 59} ${38 + Math.sin(i * 1.7) * 16})`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy="-8" rx="6" ry="8.5" transform={`rotate(${a})`} fill={i % 3 ? '#ffd91f' : '#ffb3c7'} />)}<circle r="3.4" fill="#c25a00" /></g>)}</svg>
        <ul className="-mt-3 grid grid-cols-3 gap-4 sm:grid-cols-6">{picks.map((b, i) => (
          <li key={b.id} className="lamp-sway" style={{ animationDelay: `${i * -1.1}s` }}><span aria-hidden className="mx-auto block h-7 w-px bg-star" />
            <button type="button" aria-pressed={open === i} aria-label={`Bao lì xì số ${i + 1}`} onClick={e => { setOpen(i); const box = e.currentTarget.getBoundingClientRect(); starBurst(box.left + box.width / 2, box.top + 30, 20); }} className="relative mx-auto block aspect-[2/3] w-full max-w-28 overflow-hidden rounded-xl bg-[linear-gradient(180deg,#e8274f,#b30f38)] shadow-xl ring-2 ring-star transition duration-300 hover:-translate-y-1 aria-pressed:scale-105 aria-pressed:ring-4"><span className="absolute inset-x-0 top-0 h-1/3 bg-[#c3123f] [clip-path:polygon(0_0,100%_0,50%_100%)]" /><img src="/star.png" alt="" className="absolute top-1/2 left-1/2 w-1/2 -translate-1/2" /></button></li>
        ))}</ul>
        {book && <div className="flex justify-center text-left"><Found book={book} close={() => setOpen(null)} note={WISHES[open!]!} /></div>}
      </div>
    </section>
  );
}
