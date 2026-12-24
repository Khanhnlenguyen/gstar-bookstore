'use client';

import { CalendarClock, Gift, Layers, Plus, Trash2, Truck, Zap } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartData } from '@/actions/shop';
import { cart, MAX_PER_BOOK, useCart, useMounted } from '@/lib/cart-store';
import { bundleHits, FLASH_PER_ORDER, flashApplies, isPreorder, unitPrice } from '@/lib/pricing';
import type { BookCardData, BundleView } from '@/lib/queries';
import { formatDate, money } from '@/lib/text';
import { smallCover } from '@/lib/cover';
import { starBurst } from '@/lib/effects';
import { Quantity } from './book-bits';
import { Empty } from './ui';

/** Lấy tên, giá và tồn kho mới nhất cho các sách trong giỏ */
export function useCartBooks(enabled = true) {
  const items = useCart();
  const mounted = useMounted();
  const [books, setBooks] = useState<BookCardData[] | null>(null);
  const [bundles, setBundles] = useState<BundleView[]>([]);
  const [failed, setFailed] = useState(false);
  const ids = items.map(i => i.id).sort((a, b) => a - b).join(',');

  useEffect(() => {
    if (!mounted || !ids || !enabled) return;
    let alive = true;
    const wanted = ids.split(',').map(Number);
    cartData(wanted).then(({ books: found, bundles: offers }) => {
      if (!alive) return;
      setBundles(offers);
      setBooks(found);
      setFailed(false);
      if (found.length < wanted.length) cart.keep(found.map(b => b.id)); // sách đã ngừng bán
    }).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [ids, mounted, enabled]);

  // Sách vừa thêm từ gợi ý combo đã có sẵn thông tin, không cần chờ tải lại
  const offered = bundles.flatMap(b => b.books);
  const lines = items.flatMap(i => { const book = books?.find(b => b.id === i.id) ?? (books && offered.find(b => b.id === i.id)); return book ? [{ ...i, book, price: unitPrice(book, i.quantity) }] : []; });
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  // Cùng một hàm với máy chủ nên số tiền trong giỏ luôn khớp với bước thanh toán
  const inCart = new Set(items.map(i => i.id));
  const hits = bundleHits(lines.map(l => ({ id: l.id, quantity: l.quantity, price: l.price, flash: flashApplies(l.book.flash, l.quantity) })),
    bundles.filter(b => b.books.every(x => inCart.has(x.id))).map(b => ({ id: b.id, slug: b.slug, name: b.name, percent: b.percent, bookIds: b.books.map(x => x.id) })));
  const saved = hits.reduce((sum, h) => sum + h.amount, 0);
  /** Combo chỉ còn thiếu một hoặc hai cuốn nữa là đủ */
  const almost = bundles.flatMap(b => { const missing = b.books.filter(x => !inCart.has(x.id)); return b.ready && b.saving > 0 && missing.length > 0 && missing.length <= 2 && missing.length < b.books.length ? [{ bundle: b, missing }] : []; }).sort((a, b) => a.missing.length - b.missing.length)[0];
  return { items, lines, subtotal, hits, saved, almost, failed, loading: !mounted || (items.length > 0 && lines.length < items.length && !failed) };
}

export function ShippingGoal({ subtotal, fee, from }: { subtotal: number; fee: number; from: number }) {
  if (from <= 0) return <p className="text-sm text-ink-soft">Phí giao hàng {money(fee)}.</p>;
  const missing = from - subtotal;
  const part = Math.min(1, subtotal / from);
  return (
    <div>
      <p className="flex items-center gap-2 text-sm"><Truck size={18} aria-hidden className={missing > 0 ? 'text-ink-soft' : 'text-leaf'} />{missing > 0 ? <span>Mua thêm <b>{money(missing)}</b> để được miễn phí giao hàng</span> : <b className="text-leaf">Đơn hàng được miễn phí giao hàng</b>}</p>
      <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full transition-[width] duration-700 ease-out-soft ${missing > 0 ? 'bg-star' : 'bg-leaf'}`} style={{ width: `${part * 100}%` }} /></div>
    </div>
  );
}

export function CartLine({ line: { id, quantity, book, price }, compact }: { line: ReturnType<typeof useCartBooks>['lines'][number]; compact?: boolean }) {
  return (
    <li className="flex gap-4 border-b border-line py-4 sm:gap-5" data-book={id}>
      <Link href={`/sach/${book.slug}`} className={`cover shrink-0 ${compact ? 'h-24 w-16' : 'h-32 w-[5.4rem]'}`} tabIndex={-1} aria-hidden><img src={smallCover(book.image)} alt="" className="size-full object-cover" /></Link>
      <div className="flex min-w-0 grow flex-col">
        <Link href={`/sach/${book.slug}`} className={`font-semibold transition-colors hover:text-ruby ${compact ? 'line-clamp-2 text-sm' : ''}`}>{book.title}</Link>
        {!compact && <p className="text-sm text-ink-soft">{book.author}</p>}
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">{money(price)}{flashApplies(book.flash, quantity) && <span className="inline-flex items-center gap-1 font-semibold text-ruby"><Zap size={13} aria-hidden />Giá flash sale</span>}</p>
        {isPreorder(book.releaseAt) && <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft"><CalendarClock size={15} aria-hidden />Đặt trước, phát hành {formatDate(new Date(book.releaseAt!))}</p>}
        {book.flash && !flashApplies(book.flash, quantity) && <p className="mt-1 text-sm text-ink-soft">Mua tối đa {Math.min(FLASH_PER_ORDER, book.flash.left)} cuốn để được giá flash {money(book.flash.price)}.</p>}
        {quantity > book.stock && <p className="mt-1 text-sm font-semibold text-ruby">{book.stock ? `Chỉ còn ${book.stock} cuốn, hãy giảm số lượng.` : 'Đã hết hàng, hãy xóa khỏi giỏ.'}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          <Quantity value={quantity} max={Math.max(1, Math.min(book.stock, MAX_PER_BOOK))} onChange={v => cart.set(id, v)} label={`Số lượng ${book.title}`} />
          <button type="button" className="btn-icon text-ink-soft hover:bg-mist hover:text-ruby" aria-label={`Xóa “${book.title}” khỏi giỏ`} onClick={() => cart.remove(id)}><Trash2 size={19} /></button>
          <b className={`ml-auto tabular-nums ${compact ? '' : 'text-lg'}`}>{money(price * quantity)}</b>
        </div>
      </div>
    </li>
  );
}

type Cart = ReturnType<typeof useCartBooks>;
export const BundleSavings = ({ hits }: { hits: Cart['hits'] }) => hits.length ? (
  <ul className="space-y-1.5 text-sm text-leaf">{hits.map(h => <li key={h.id} className="animate-hien-len flex justify-between gap-3 font-medium"><span className="flex gap-2"><Layers size={17} aria-hidden className="mt-0.5 shrink-0" />{h.name}{h.sets > 1 && ` x${h.sets}`}</span><span className="tabular-nums">-{money(h.amount)}</span></li>)}</ul>
) : null;

/** Gợi ý mua thêm cho đủ bộ */
export function AlmostBundle({ almost }: { almost: Cart['almost'] }) {
  if (!almost) return null;
  const { bundle, missing } = almost;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-emerald/50 bg-card p-3 dark:border-star/50">
      <span className="flex shrink-0 -space-x-5">{missing.map(b => <img key={b.id} src={smallCover(b.image)} alt="" className="h-16 w-11 rounded-[2px_4px_4px_2px] object-cover shadow-md" />)}</span>
      <p className="min-w-0 grow text-sm">Thêm {missing.map(b => `“${b.title}”`).join(' và ')} để đủ <Link href="/combo" className="link">{bundle.name}</Link>, tiết kiệm {money(bundle.saving)}</p>
      <button type="button" className="btn-icon bg-star text-night hover:bg-[#ffe45c]" aria-label={`Thêm cho đủ ${bundle.name}`} onClick={e => { const box = e.currentTarget.getBoundingClientRect(); missing.forEach(b => cart.add(b.id, 1, b.stock)); starBurst(box.left + 22, box.top, 18); }}><Plus size={20} /></button>
    </div>
  );
}

export function CartView({ shippingFee, freeShippingFrom, giftFee }: { shippingFee: number; freeShippingFrom: number; giftFee: number }) {
  const { items, lines, subtotal, hits, saved, almost, loading, failed } = useCartBooks();
  if (failed) return <Empty title="Chưa tải được giỏ hàng">Kiểm tra kết nối mạng rồi tải lại trang.</Empty>;
  if (loading) return <div aria-busy className="skeleton h-64"><span className="sr-only">Đang tải giỏ hàng</span></div>;
  if (!items.length) return <Empty title="Giỏ hàng đang trống"><p>Kệ sách còn nhiều cuốn đang chờ bạn.</p><Link href="/sach" className="btn btn-primary mt-5">Chọn sách</Link></Empty>;

  const problem = lines.some(l => l.quantity > l.book.stock);
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_23rem]">
      <ul className="border-t border-line">{lines.map(line => <CartLine key={line.id} line={line} />)}</ul>
      <aside className="rounded-3xl bg-mist p-6 lg:sticky lg:top-24">
        <ShippingGoal subtotal={subtotal - saved} fee={shippingFee} from={freeShippingFrom} />
        <div className="mt-5 space-y-4"><AlmostBundle almost={almost} /><BundleSavings hits={hits} /></div>
        <p className="mt-5 flex items-baseline justify-between text-lg"><span>Tạm tính</span><b className="font-display text-2xl tabular-nums" data-testid="tam-tinh">{money(subtotal - saved)}</b></p>
        <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft"><Gift size={17} aria-hidden />Gói quà kèm thiệp ở bước sau, {money(giftFee)}</p>
        {problem ? <button className="btn btn-primary mt-5 w-full" disabled>Thanh toán</button> : <Link href="/thanh-toan" className="btn btn-primary mt-5 w-full">Thanh toán</Link>}
        <Link href="/sach" className="btn mt-2 w-full hover:text-ruby">Chọn thêm sách</Link>
      </aside>
    </div>
  );
}
