import { createHmac } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { connectPglite, type DB } from '@/lib/db';
import { books } from '@/lib/db/schema';
import { seed } from '@/lib/db/seed';
import { quoteCart, type CartItem, type OrderInput } from '@/lib/services/orders';

export async function freshDb() {
  const pg = await connectPglite();
  await pg.migrate();
  await seed(pg.db);
  return pg;
}

export const bookBySlug = async (db: DB, slug: string) => (await db.select().from(books).where(eq(books.slug, slug)))[0]!;

/** Mô phỏng khách bấm Đặt hàng: lấy báo giá rồi gửi đơn */
export async function orderInput(db: DB, items: CartItem[], extra: Partial<OrderInput> = {}): Promise<OrderInput> {
  const input = {
    items, voucher: null, userId: null, email: 'khach@example.com', receiver: 'Nguyễn Khánh', phone: '0912345678',
    address: '12 Nguyễn Văn Bảo, Phường Hạnh Thông, TP. Hồ Chí Minh', note: '', paymentMethod: 'cod' as const, ...extra,
  };
  const expectedTotal = extra.expectedTotal ?? (await quoteCart(db, items, input.voucher, input).catch(() => ({ total: 0 }))).total;
  return { ...input, expectedTotal };
}

export const hmac = (algorithm: string, secret: string, text: string) => createHmac(algorithm, secret).update(text).digest('hex');
