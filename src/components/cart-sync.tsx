'use client';

import { useEffect } from 'react';
import { openCart, storeCart } from '@/actions/shop';
import { cart, isDirty, markSaved, readCart } from '@/lib/cart-store';

const OWNER = 'gstar-chu-gio';
const owner = { get: () => { try { return localStorage.getItem(OWNER); } catch { return null; } }, set: (v: string | null) => { try { if (v) localStorage.setItem(OWNER, v); else localStorage.removeItem(OWNER); } catch { /* bỏ qua */ } } };

/** Giữ giỏ hàng của thành viên giống nhau trên mọi thiết bị */
export function CartSync({ userId }: { userId: number | null }) {
  useEffect(() => {
    if (!userId) {
      // Vừa đăng xuất: giỏ thuộc về tài khoản, không để lại trên máy
      if (owner.get()) { owner.set(null); cart.clear(); }
      return;
    }
    let ready = false;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const send = () => { const text = JSON.stringify(readCart()); return storeCart(readCart()).then(() => { if (JSON.stringify(readCart()) === text) markSaved(); }).catch(() => {}); };
    const push = () => { clearTimeout(timer); if (ready) timer = setTimeout(send, 400); };
    const mine = owner.get() === String(userId);
    if (mine && isDirty()) { ready = true; void send(); } else {
      const before = JSON.stringify(readCart());
      openCart(mine ? [] : readCart()).then(result => {
        if (!alive || !result) return;
        owner.set(String(result.owner));
        ready = true;
        // Khách vừa đổi giỏ trong lúc chờ thì giữ thay đổi đó
        if (JSON.stringify(readCart()) === before) { cart.replace(result.items); clearTimeout(timer); markSaved(); } else push();
      }).catch(() => {});
    }
    window.addEventListener('gstar-cart', push);
    return () => { alive = false; clearTimeout(timer); window.removeEventListener('gstar-cart', push); };
  }, [userId]);
  return null;
}
