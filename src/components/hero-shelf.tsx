'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { calm } from '@/lib/effects';
import { money } from '@/lib/text';
import { toneOf } from '@/lib/tone';
import { Book3D } from './book-3d';
import { CoverLink } from './cover-link';
import { Lamp } from './lamp';
import { Stardust } from './stardust';

export type HeroBook = { id: number; slug: string; title: string; author: string; image: string; price: number; oldPrice: number };

/** Kệ sách xoay dưới ánh đèn. Màu căn phòng đổi theo bìa cuốn đang đứng giữa. */
export function HeroShelf({ books, children }: { books: HeroBook[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [moved, setMoved] = useState(false);
  const room = useRef<HTMLElement>(null);
  const paused = useRef(false);
  const start = useRef<number | null>(null);
  const total = books.length;
  const go = useCallback((step: number) => setIndex(i => (i + step + total) % total), [total]);

  useEffect(() => {
    if (moved || total < 2 || calm()) return;
    const timer = setInterval(() => { if (!paused.current && !document.hidden) go(1); }, 4200);
    return () => clearInterval(timer);
  }, [go, moved, total]);

  const current = books[index];
  if (!current) return null;
  const choose = (step: number) => { setMoved(true); go(step); };
  return (
    <section
      ref={room} className="reading-room relative isolate overflow-hidden text-white [--lamp-x:50%] [--lamp-y:5.6rem] sm:[--lamp-y:7.4rem] lg:[--lamp-x:70%]" style={{ '--tone': toneOf(current.image) } as CSSProperties}
      onPointerMove={e => { const box = room.current!.getBoundingClientRect(); room.current!.style.setProperty('--mx', `${e.clientX - box.left}px`); room.current!.style.setProperty('--my', `${e.clientY - box.top}px`); }}
    >
      <div aria-hidden className="lamp-light" /><div aria-hidden className="lamp-glow" />
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden opacity-70 mix-blend-soft-light lg:block" style={{ background: 'radial-gradient(22rem circle at var(--mx, -30rem) var(--my, 0), rgb(255 240 180 / .9), transparent 70%)' }} />
      <Stardust />
      <Lamp />
      <div className="wrap relative grid items-center gap-x-8 pt-32 sm:pt-40 lg:min-h-[41rem] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-14">
        <div className="order-2 pt-8 pb-14 text-center lg:order-1 lg:py-16 lg:text-left">{children}</div>
        <div className="order-1 min-w-0 lg:order-2 lg:pt-24" role="group" aria-roledescription="kệ xoay" aria-label="Sách nổi bật"
          onPointerEnter={() => { paused.current = true; }} onPointerLeave={() => { paused.current = false; start.current = null; }} onFocus={() => { paused.current = true; }} onBlur={() => { paused.current = false; }}
          onKeyDown={e => { if (e.key === 'ArrowLeft') choose(-1); if (e.key === 'ArrowRight') choose(1); }}>
          <div className="relative mx-auto h-[17rem] touch-pan-y select-none [perspective:1300px] sm:h-[22rem]"
            onPointerDown={e => { start.current = e.clientX; }}
            onPointerUp={e => { if (start.current !== null && Math.abs(e.clientX - start.current) > 40) choose(e.clientX < start.current ? 1 : -1); start.current = null; }}>
            {books.map((book, i) => {
              let d = i - index;
              if (d > total / 2) d -= total;
              if (d < -total / 2) d += total;
              const far = Math.abs(d);
              const style: CSSProperties = {
                transform: `translateX(calc(-50% + ${Math.sign(d) * (far ? 62 + (far - 1) * 46 : 0)}%)) translateZ(${-far * 130 + (far ? 0 : 60)}px) rotateY(${d ? -Math.sign(d) * 38 : -9}deg)`,
                opacity: far > 3 ? 0 : 1, zIndex: 20 - far, visibility: far > 3 ? 'hidden' : 'visible', filter: far ? `brightness(${1 - far * 0.17})` : 'none', transition: 'transform .8s cubic-bezier(.2,.8,.2,1), opacity .5s, filter .8s',
              };
              const body = <Book3D image={book.image} title={book.title} depth={34} spineTitle eager={far ? far < 2 : 'first'} sizes={far ? '7rem' : '15rem'} />;
              return (
                <div key={book.id} className="absolute top-0 left-1/2 w-[11.3rem] [transform-style:preserve-3d] sm:w-[14.6rem]" style={style} aria-hidden={far > 0}>
                  {far ? <button type="button" tabIndex={-1} className="block w-full [transform-style:preserve-3d]" onClick={() => { setMoved(true); setIndex(i); }} aria-label={`Chọn ${book.title}`}>{body}</button>
                    : <CoverLink bookId={book.id} href={`/sach/${book.slug}`} className="block [transform-style:preserve-3d]" aria-label={book.title} onDragStart={e => e.preventDefault()}>{body}</CoverLink>}
                </div>
              );
            })}
          </div>
          <div aria-hidden className="relative z-10 mx-auto h-3 max-w-2xl rounded-full bg-gradient-to-r from-transparent via-[#ffe99a] to-transparent opacity-80 shadow-[0_22px_40px_6px_rgb(0_0_0/0.55)]" />
          <div className="relative z-10 mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => choose(-1)} className="btn-icon border border-white/30 hover:border-star hover:text-star" aria-label="Cuốn trước"><ArrowLeft size={20} /></button>
            <div key={current.id} className="animate-hien-len w-60 text-center sm:w-72">
              <Link href={`/sach/${current.slug}`} className="line-clamp-1 font-display text-lg font-semibold hover:text-star">{current.title}</Link>
              <p className="mt-0.5 text-sm text-white/75"><b className="text-star">{money(current.price)}</b> <span className="ml-1">{current.author.split(',')[0]}</span></p>
            </div>
            <button type="button" onClick={() => choose(1)} className="btn-icon border border-white/30 hover:border-star hover:text-star" aria-label="Cuốn tiếp theo"><ArrowRight size={20} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
