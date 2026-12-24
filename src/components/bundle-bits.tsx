'use client';

import { Layers, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { cart } from '@/lib/cart-store';
import { flyToCart, starBurst } from '@/lib/effects';
import type { BundleView } from '@/lib/queries';
import { money } from '@/lib/text';
import { toast } from '@/lib/toast';
import { smallCover } from '@/lib/cover';
import { toneOf } from '@/lib/tone';

/** Hộp sách trọn bộ: các cuốn đứng trong hộp, rê chuột thì nhô lên */
export function BoxSet({ bundle }: { bundle: BundleView }) {
  const shown = bundle.books.slice(0, 7);
  const width = 38;
  const step = Math.min(29, (94 - width) / (shown.length - 1));
  const start = (100 - width - step * (shown.length - 1)) / 2;
  const tone = toneOf(shown[0]!.image);
  return (
    <div className="box-set" aria-hidden>
      {shown.map((b, i) => <img key={b.id} src={smallCover(b.image)} alt="" loading="lazy" width={560} height={840} className="box-book rounded-[2px_4px_0_0] shadow-lg" style={{ width: `${width}%`, left: `${start + i * step}%`, zIndex: i, '--i': i, '--mid': (shown.length - 1) / 2 } as CSSProperties} />)}
      <div className="box-case z-10 grid place-items-center px-4 text-center text-white" style={{ background: `linear-gradient(100deg, color-mix(in oklab, ${tone} 82%, white), ${tone} 40%, color-mix(in oklab, ${tone} 60%, black))` }}>
        <p className="line-clamp-2 font-display text-lg leading-tight font-semibold [text-shadow:0_1px_6px_rgb(0_0_0/.55)] sm:text-xl">{bundle.name}</p>
      </div>
      {bundle.saving > 0 && <span className="absolute -top-1 right-0 z-20 grid size-16 rotate-12 place-items-center rounded-full bg-star text-lg font-bold text-night shadow-lg transition-transform duration-500 group-hover:rotate-[372deg]">-{bundle.percent}%</span>}
    </div>
  );
}

export function BundleCard({ bundle, current, heading: Heading = 'h3' }: { bundle: BundleView; current?: number; heading?: 'h2' | 'h3' }) {
  return (
    <li className="group flex flex-col rounded-3xl border border-line bg-card p-5 sm:p-6" data-book={bundle.id}>
      <BoxSet bundle={bundle} />
      <Heading className="sr-only">{bundle.name}</Heading>
      {bundle.description && <p className="mt-5 text-ink-soft">{bundle.description}</p>}
      <ul className="mt-4 space-y-1.5 text-sm">{bundle.books.map(b => <li key={b.id} className="flex justify-between gap-3">{b.id === current ? <b>{b.title}</b> : <Link href={`/sach/${b.slug}`} className="hover:text-ruby hover:underline">{b.title}</Link>}<span className="text-ink-soft tabular-nums">{money(b.price)}</span></li>)}</ul>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-6">
        <p>{bundle.saving > 0 && <s className="block text-sm text-ink-soft"><span className="sr-only">Mua lẻ </span>{money(bundle.full)}</s>}<b className="font-display text-3xl text-ruby tabular-nums">{money(bundle.price)}</b><span className="block text-sm text-leaf">{bundle.saving > 0 ? `Tiết kiệm ${money(bundle.saving)}` : 'Bộ có sách flash sale nên tạm không giảm thêm'}</span></p>
        <button type="button" className="btn btn-primary" disabled={!bundle.ready} onClick={e => {
          bundle.books.forEach(b => cart.add(b.id, 1, b.stock));
          flyToCart(e.currentTarget);
          const box = e.currentTarget.getBoundingClientRect();
          starBurst(box.left + box.width / 2, box.top, 20);
          toast(`Đã thêm ${bundle.books.length} cuốn của ${bundle.name} vào giỏ.`, 'ok', { href: '/gio-hang', label: 'Xem giỏ hàng' });
        }}>{bundle.ready ? <><ShoppingBag size={18} aria-hidden />Mua trọn bộ</> : <><Layers size={18} aria-hidden />Tạm hết hàng</>}</button>
      </div>
    </li>
  );
}
