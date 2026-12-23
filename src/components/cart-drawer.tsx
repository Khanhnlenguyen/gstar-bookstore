'use client';

import { ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart-store';
import { money } from '@/lib/text';
import { AlmostBundle, BundleSavings, CartLine, ShippingGoal, useCartBooks } from './cart-view';

/** Nút giỏ hàng trên đầu trang, bấm vào thì mở ngăn kéo bên phải */
export function CartButton({ shippingFee, freeShippingFrom }: { shippingFee: number; freeShippingFrom: number }) {
  const count = useCart().reduce((sum, i) => sum + i.quantity, 0);
  const [bump, setBump] = useState(0);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const listen = () => { setTimeout(() => setBump(b => b + 1), 620); };
    window.addEventListener('gstar-nay-gio', listen);
    return () => window.removeEventListener('gstar-nay-gio', listen);
  }, []);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(false); }

  const onCartPage = path === '/gio-hang' || path === '/thanh-toan';
  return (
    <>
      <Link id="nut-gio" href="/gio-hang" className="btn-icon relative text-white hover:bg-white/10 hover:text-star" aria-label={count ? `Giỏ hàng, ${count} cuốn` : 'Giỏ hàng'}
        onClick={event => { if (onCartPage || event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); setOpen(true); }}>
        <ShoppingBag key={bump} aria-hidden className={bump ? 'animate-nay' : ''} />
        {count > 0 && <span key={`so-${count}`} aria-hidden className="animate-nay absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-star px-1 text-xs font-bold text-night">{count}</span>}
      </Link>
      <dialog ref={dialog} aria-label="Giỏ hàng" onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
        className="ml-auto h-dvh max-h-none w-full max-w-md bg-page text-ink shadow-2xl backdrop:bg-night/60 backdrop:backdrop-blur-[2px] open:animate-truot">
        {open && <Drawer close={() => setOpen(false)} shippingFee={shippingFee} freeShippingFrom={freeShippingFrom} />}
      </dialog>
    </>
  );
}

function Drawer({ close, shippingFee, freeShippingFrom }: { close: () => void; shippingFee: number; freeShippingFrom: number }) {
  const { items, lines, subtotal, hits, saved, almost, loading, failed } = useCartBooks();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="text-xl">Giỏ hàng</h2><button type="button" onClick={close} className="btn-icon hover:bg-mist" aria-label="Đóng giỏ hàng"><X /></button></div>
      {items.length > 0 && !loading && <div className="border-b border-line bg-mist px-5 py-4"><ShippingGoal subtotal={subtotal - saved} fee={shippingFee} from={freeShippingFrom} /></div>}
      <div className="grow overflow-y-auto px-5">
        {failed ? <p className="py-10 text-center text-ink-soft">Chưa tải được giỏ hàng. Kiểm tra kết nối mạng rồi thử lại.</p>
          : loading ? <div className="space-y-4 py-5"><div className="skeleton h-24" /><div className="skeleton h-24" /><span className="sr-only">Đang tải giỏ hàng</span></div>
            : items.length ? <ul>{lines.map(line => <CartLine key={line.id} line={line} compact />)}</ul>
              : <div className="py-16 text-center"><img src="/star.png" alt="" className="mx-auto h-24" /><p className="mt-5 font-display text-lg font-semibold">Giỏ hàng đang trống</p><Link href="/sach" onClick={close} className="btn btn-primary mt-4">Chọn sách</Link></div>}
      </div>
      {items.length > 0 && (
        <div className="border-t border-line px-5 py-4">
          <div className="mb-3 space-y-3 empty:hidden"><AlmostBundle almost={almost} /><BundleSavings hits={hits} /></div>
          <p className="flex items-baseline justify-between"><span>Tạm tính</span><b className="font-display text-2xl tabular-nums">{money(subtotal - saved)}</b></p>
          <div className="mt-3 grid grid-cols-2 gap-3"><Link href="/gio-hang" onClick={close} className="btn btn-line">Xem giỏ hàng</Link><Link href="/thanh-toan" onClick={close} className="btn btn-primary">Thanh toán</Link></div>
        </div>
      )}
    </div>
  );
}
