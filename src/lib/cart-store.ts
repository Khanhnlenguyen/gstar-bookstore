'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'gstar-gio-hang';
/** Có thay đổi chưa gửi lên máy chủ */
const DIRTY = 'gstar-gio-chua-luu';
export const MAX_PER_BOOK = 20;
export type CartItem = { id: number; quantity: number };

const EMPTY: CartItem[] = [];
let raw: string | null = null;
let items: CartItem[] = EMPTY;
let memory: string | null = null; // dùng khi trình duyệt chặn localStorage

function readRaw(): string | null {
  try { return localStorage.getItem(KEY); } catch { return memory; }
}

function snapshot(): CartItem[] {
  const next = readRaw();
  if (next !== raw) {
    raw = next;
    try {
      const value: unknown = JSON.parse(next ?? '[]');
      items = Array.isArray(value)
        ? value.filter((i): i is CartItem => Number.isInteger(i?.id) && Number.isInteger(i?.quantity) && i.quantity > 0 && i.quantity <= MAX_PER_BOOK)
        : EMPTY;
    } catch { items = EMPTY; }
  }
  return items;
}

export const readCart = snapshot;
export const isDirty = () => { try { return localStorage.getItem(DIRTY) === '1'; } catch { return false; } };
export const markSaved = () => { try { localStorage.removeItem(DIRTY); } catch { /* bỏ qua */ } };

function save(next: CartItem[]) {
  const text = JSON.stringify(next);
  if (text === (readRaw() ?? '[]')) return;
  try { localStorage.setItem(KEY, text); localStorage.setItem(DIRTY, '1'); } catch { memory = text; }
  window.dispatchEvent(new Event('gstar-cart'));
}

function subscribe(listener: () => void) {
  window.addEventListener('gstar-cart', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('gstar-cart', listener);
    window.removeEventListener('storage', listener);
  };
}

/** Giỏ hàng chỉ giữ mã sách và số lượng. Giá luôn lấy từ máy chủ. */
export const useCart = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);
export const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export const cart = {
  /** Trả về số lượng trong giỏ sau khi thêm, đã giới hạn theo tồn kho */
  add(id: number, quantity: number, stock: number): { quantity: number; limited: boolean } {
    const current = snapshot();
    const wanted = (current.find(i => i.id === id)?.quantity ?? 0) + quantity;
    const final = Math.min(wanted, stock, MAX_PER_BOOK);
    if (final > 0) save([...current.filter(i => i.id !== id), { id, quantity: final }]);
    return { quantity: final, limited: final < wanted };
  },
  set: (id: number, quantity: number) => save(snapshot().map(i => i.id === id ? { id, quantity } : i)),
  keep: (ids: number[]) => save(snapshot().filter(i => ids.includes(i.id))),
  remove: (id: number) => save(snapshot().filter(i => i.id !== id)),
  replace: (next: CartItem[]) => save(next),
  clear: () => save([]),
};
