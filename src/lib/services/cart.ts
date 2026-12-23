import { asc, eq, inArray, and } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { books, cartItems, users } from '../db/schema';
import type { CartItem } from './orders';

const MAX = 20;

export async function savedCart(tx: Tx, userId: number): Promise<CartItem[]> {
  return tx.select({ id: cartItems.bookId, quantity: cartItems.quantity }).from(cartItems).where(eq(cartItems.userId, userId)).orderBy(asc(cartItems.position), asc(cartItems.bookId));
}

/** Thay toàn bộ giỏ đã lưu. Bỏ qua sách không còn bán. */
export async function replaceCart(db: DB, userId: number, items: CartItem[]): Promise<void> {
  await db.transaction(async tx => {
    const valid = items.length ? new Set((await tx.select({ id: books.id }).from(books).where(and(inArray(books.id, items.map(i => i.id)), eq(books.active, true)))).map(b => b.id)) : new Set<number>();
    await tx.delete(cartItems).where(eq(cartItems.userId, userId));
    const rows = items.filter(i => valid.has(i.id)).map((i, position) => ({ userId, bookId: i.id, quantity: i.quantity, position }));
    if (rows.length) await tx.insert(cartItems).values(rows).onConflictDoNothing();
    await tx.update(users).set({ cartTouchedAt: rows.length ? new Date() : null }).where(eq(users.id, userId));
  });
}

/** Gộp giỏ của khách vãng lai vào giỏ đã lưu khi vừa đăng nhập: sách trùng thì lấy số lượng lớn hơn */
export function mergeCarts(saved: CartItem[], guest: CartItem[]): CartItem[] {
  const merged = new Map(saved.map(i => [i.id, i.quantity]));
  for (const { id, quantity } of guest) merged.set(id, Math.min(MAX, Math.max(quantity, merged.get(id) ?? 0)));
  return [...merged].slice(-50).map(([id, quantity]) => ({ id, quantity }));
}
