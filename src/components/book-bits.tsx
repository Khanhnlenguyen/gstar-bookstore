'use client';

import { CalendarClock, Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toggleWishAction } from '@/actions/shop';
import { cart, MAX_PER_BOOK } from '@/lib/cart-store';
import { flyToCart } from '@/lib/effects';
import { toast } from '@/lib/toast';

export function addAndTell(id: number, quantity: number, stock: number, from?: Element | null) {
  const { limited, quantity: final } = cart.add(id, quantity, stock);
  flyToCart(from);
  toast(limited ? `Bạn chỉ có thể mua tối đa ${final} cuốn này.` : 'Đã thêm vào giỏ hàng.', limited ? 'error' : 'ok', { href: '/gio-hang', label: 'Xem giỏ hàng' });
}

export function AddButton({ id, stock, title, className = '', preorder }: { id: number; stock: number; title: string; className?: string; preorder?: boolean }) {
  if (!stock) return <span className={`btn btn-small bg-mist text-ink-soft ${className}`}>Hết hàng</span>;
  return (
    <button type="button" className={`btn btn-small btn-line hover:border-ruby hover:bg-ruby hover:text-white ${className}`} aria-label={preorder ? `Đặt trước “${title}”` : `Thêm “${title}” vào giỏ hàng`} onClick={e => addAndTell(id, 1, stock, e.currentTarget)}>
      {preorder ? <CalendarClock size={16} aria-hidden /> : <ShoppingBag size={16} aria-hidden />}{preorder ? 'Đặt trước' : 'Thêm vào giỏ'}
    </button>
  );
}

export function Quantity({ value, max, onChange, label }: { value: number; max: number; onChange: (value: number) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex h-11 items-stretch overflow-hidden rounded-full border border-ink/25 bg-card">
      <button type="button" className="px-3.5 transition-colors hover:bg-mist disabled:opacity-30" aria-label="Giảm số lượng" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
      <output className="grid min-w-8 place-items-center overflow-hidden font-semibold tabular-nums"><span key={value} className="animate-lat-so">{value}</span></output>
      <button type="button" className="px-3.5 transition-colors hover:bg-mist disabled:opacity-30" aria-label="Tăng số lượng" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
    </div>
  );
}

export function BuyBox({ id, stock, preorder }: { id: number; stock: number; preorder?: boolean }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Quantity value={quantity} max={Math.min(stock, MAX_PER_BOOK)} onChange={setQuantity} label="Số lượng mua" />
      <button type="button" className="btn btn-line" onClick={e => addAndTell(id, quantity, stock, e.currentTarget)}><ShoppingBag size={18} aria-hidden />Thêm vào giỏ</button>
      <button type="button" className="btn btn-primary" onClick={() => { cart.add(id, quantity, stock); router.push('/gio-hang'); }}>{preorder ? 'Đặt trước ngay' : 'Mua ngay'}</button>
    </div>
  );
}

export function WishButton({ id, saved, title, wide }: { id: number; saved: boolean; title: string; wide?: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [pending, start] = useTransition();
  const toggle = () => start(async () => {
    const result = await toggleWishAction(id);
    if (result.login) return router.push(`/dang-nhap?tiep=${encodeURIComponent(window.location.pathname)}`);
    setOn(Boolean(result.saved));
    setTouched(true);
    toast(result.saved ? 'Đã lưu vào danh sách yêu thích.' : 'Đã bỏ khỏi danh sách yêu thích.');
  });
  return (
    <button
      type="button" onClick={toggle} disabled={pending} aria-pressed={on} aria-label={wide ? undefined : `Yêu thích “${title}”`}
      className={wide ? 'btn btn-line' : 'absolute top-2 right-2 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-night shadow-md transition-transform hover:scale-110'}
    >
      <Heart key={String(on)} size={19} className={`${on ? 'fill-[#d4144f] text-[#d4144f]' : ''} ${touched && on ? 'animate-nay' : ''}`} aria-hidden />{wide && (on ? 'Đã yêu thích' : 'Yêu thích')}
    </button>
  );
}
