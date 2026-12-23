'use client';

import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartBooks } from '@/actions/shop';
import { cart, MAX_PER_BOOK, useCart, useMounted } from '@/lib/cart-store';
import type { BookCardData } from '@/lib/queries';
import { money } from '@/lib/text';
import { Quantity } from './book-bits';
import { Empty } from './ui';

/** Lấy tên, giá và tồn kho mới nhất cho các sách trong giỏ */
export function useCartBooks() {
  const items = useCart();
  const mounted = useMounted();
  const [books, setBooks] = useState<BookCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const ids = items.map(i => i.id).sort((a, b) => a - b).join(',');

  useEffect(() => {
    if (!mounted || !ids) return;
    let alive = true;
    const wanted = ids.split(',').map(Number);
    cartBooks(wanted).then(found => {
      if (!alive) return;
      setBooks(found);
      setFailed(false);
      if (found.length < wanted.length) cart.keep(found.map(b => b.id)); // sách đã ngừng bán
    }).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [ids, mounted]);

  const lines = items.flatMap(i => { const book = books?.find(b => b.id === i.id); return book ? [{ ...i, book }] : []; });
  return { items, lines, failed, loading: !mounted || (items.length > 0 && lines.length < items.length && !failed) };
}

export function CartView({ shippingFee, freeShippingFrom }: { shippingFee: number; freeShippingFrom: number }) {
  const { items, lines, loading, failed } = useCartBooks();
  if (failed) return <Empty title="Chưa tải được giỏ hàng">Kiểm tra kết nối mạng rồi tải lại trang.</Empty>;
  if (loading) return <div aria-busy className="h-64 animate-pulse bg-sand"><span className="sr-only">Đang tải giỏ hàng</span></div>;
  if (!items.length) return <Empty title="Giỏ hàng đang trống"><Link href="/sach" className="btn btn-primary mt-2">Chọn sách</Link></Empty>;

  const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.quantity, 0);
  const problem = lines.some(l => l.quantity > l.book.stock);
  const missing = freeShippingFrom - subtotal;
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <ul className="border-t border-line">
        {lines.map(({ id, quantity, book }) => (
          <li key={id} className="flex gap-4 border-b border-line py-5 sm:gap-6">
            <Link href={`/sach/${book.slug}`} className="cover h-32 w-[5.4rem] shrink-0" tabIndex={-1} aria-hidden><img src={book.image} alt="" className="size-full object-cover" /></Link>
            <div className="flex min-w-0 grow flex-col">
              <Link href={`/sach/${book.slug}`} className="font-semibold hover:text-berry">{book.title}</Link>
              <p className="text-sm text-cocoa-soft">{book.author}</p>
              <p className="mt-1 text-sm">{money(book.price)}</p>
              {quantity > book.stock && <p className="mt-1 text-sm font-semibold text-berry">{book.stock ? `Chỉ còn ${book.stock} cuốn, hãy giảm số lượng.` : 'Đã hết hàng, hãy xóa khỏi giỏ.'}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
                <Quantity value={quantity} max={Math.max(1, Math.min(book.stock, MAX_PER_BOOK))} onChange={v => cart.set(id, v)} label={`Số lượng ${book.title}`} />
                <button type="button" className="grid size-11 place-items-center rounded-lg text-cocoa-soft hover:bg-sand hover:text-berry" aria-label={`Xóa “${book.title}” khỏi giỏ`} onClick={() => cart.remove(id)}><Trash2 size={19} /></button>
                <b className="ml-auto text-lg tabular-nums">{money(book.price * quantity)}</b>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="bg-sand p-6 lg:sticky lg:top-6">
        <p className="flex justify-between text-lg"><span>Tạm tính</span><b className="tabular-nums" data-testid="tam-tinh">{money(subtotal)}</b></p>
        <p className="mt-2 text-sm text-cocoa-soft">{freeShippingFrom > 0 && missing > 0 ? `Phí giao hàng ${money(shippingFee)}. Mua thêm ${money(missing)} để được miễn phí.` : 'Đơn hàng được miễn phí giao hàng.'}</p>
        {problem ? <button className="btn btn-primary mt-5 w-full" disabled>Thanh toán</button> : <Link href="/thanh-toan" className="btn btn-primary mt-5 w-full">Thanh toán</Link>}
        <Link href="/sach" className="btn mt-2 w-full">Chọn thêm sách</Link>
      </aside>
    </div>
  );
}
