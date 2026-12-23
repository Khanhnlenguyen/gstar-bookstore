'use client';

import { Heart, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toggleWishAction } from '@/actions/shop';
import { cart, MAX_PER_BOOK, useCart } from '@/lib/cart-store';
import { toast } from '@/lib/toast';

export function CartCount() {
  const count = useCart().reduce((sum, i) => sum + i.quantity, 0);
  if (!count) return null;
  return <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-berry px-1 text-xs font-bold text-white">{count}<span className="sr-only"> cuốn trong giỏ</span></span>;
}

function addAndTell(id: number, quantity: number, stock: number) {
  const { limited, quantity: final } = cart.add(id, quantity, stock);
  toast(limited ? `Bạn chỉ có thể mua tối đa ${final} cuốn này.` : 'Đã thêm vào giỏ hàng.', limited ? 'error' : 'ok', { href: '/gio-hang', label: 'Xem giỏ hàng' });
}

export function AddButton({ id, stock, title }: { id: number; stock: number; title: string }) {
  if (!stock) return <span className="btn btn-small w-full bg-sand text-cocoa-soft">Hết hàng</span>;
  return (
    <button type="button" className="btn btn-small btn-line w-full" aria-label={`Thêm “${title}” vào giỏ hàng`} onClick={() => addAndTell(id, 1, stock)}>
      <ShoppingCart size={16} aria-hidden />Thêm vào giỏ
    </button>
  );
}

export function Quantity({ value, max, onChange, label }: { value: number; max: number; onChange: (value: number) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex h-11 items-stretch rounded-lg border border-cocoa/30 bg-white">
      <button type="button" className="px-3 disabled:opacity-30" aria-label="Giảm số lượng" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
      <output className="grid min-w-8 place-items-center font-semibold tabular-nums">{value}</output>
      <button type="button" className="px-3 disabled:opacity-30" aria-label="Tăng số lượng" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
    </div>
  );
}

export function BuyBox({ id, stock }: { id: number; stock: number }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  if (!stock) return <p className="rounded-lg bg-sand px-4 py-3 font-semibold">Sách tạm hết hàng.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Quantity value={quantity} max={Math.min(stock, MAX_PER_BOOK)} onChange={setQuantity} label="Số lượng mua" />
      <button type="button" className="btn btn-line" onClick={() => addAndTell(id, quantity, stock)}><ShoppingCart size={18} aria-hidden />Thêm vào giỏ</button>
      <button type="button" className="btn btn-primary" onClick={() => { cart.add(id, quantity, stock); router.push('/gio-hang'); }}>Mua ngay</button>
    </div>
  );
}

export function WishButton({ id, saved, title, wide }: { id: number; saved: boolean; title: string; wide?: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(saved);
  const [pending, start] = useTransition();
  const toggle = () => start(async () => {
    const result = await toggleWishAction(id);
    if (result.login) return router.push(`/dang-nhap?tiep=${encodeURIComponent(window.location.pathname)}`);
    setOn(Boolean(result.saved));
    toast(result.saved ? 'Đã lưu vào danh sách yêu thích.' : 'Đã bỏ khỏi danh sách yêu thích.');
  });
  return (
    <button
      type="button" onClick={toggle} disabled={pending} aria-pressed={on} aria-label={wide ? undefined : `Yêu thích “${title}”`}
      className={wide ? 'btn btn-line' : 'absolute top-2 right-2 z-10 grid size-10 place-items-center rounded-full bg-white/95 shadow'}
    >
      <Heart size={19} className={on ? 'fill-berry text-berry' : 'text-cocoa'} aria-hidden />{wide && (on ? 'Đã yêu thích' : 'Yêu thích')}
    </button>
  );
}
