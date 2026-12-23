import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { books, cartItems, collections, flashItems, flashSales, notifications, posts, starEvents, vouchers } from '@/lib/db/schema';
import type { DB } from '@/lib/db';
import { seedExtras } from '@/lib/db/seed-extras';
import { flashApplies, unitPrice } from '@/lib/pricing';
import * as accounts from '@/lib/services/accounts';
import { mergeCarts, replaceCart, savedCart } from '@/lib/services/cart';
import { cancelByCustomer, changeStatus, placeOrder, quoteCart, runningFlash } from '@/lib/services/orders';
import { awardReview, checkIn, checkinState, redeem, starBalance, vnDay } from '@/lib/services/stars';
import { nextTier, tierOf } from '@/lib/tiers';
import { bookBySlug, freshDb, orderInput } from './helpers';

let pg: Awaited<ReturnType<typeof freshDb>>;
let db: DB;
beforeEach(async () => { pg = await freshDb(); db = pg.db; });
afterEach(async () => { await pg.close(); });

const member = (n = 1) => accounts.register(db, { name: 'Nguyễn Khánh', email: `tv${n}@example.com`, password: 'matkhau123' }, `10.1.0.${n}`);
async function openSale(bookId: number, price: number, quota: number, hours: [number, number] = [-1, 1]) {
  const [sale] = await db.insert(flashSales).values({ name: 'Thử', startsAt: new Date(Date.now() + hours[0] * 3600_000), endsAt: new Date(Date.now() + hours[1] * 3600_000) }).returning();
  const [item] = await db.insert(flashItems).values({ saleId: sale!.id, bookId, price, quota }).returning();
  return item!;
}
const itemOf = async (id: number) => (await db.select().from(flashItems).where(eq(flashItems.id, id)))[0]!;

describe('flash sale', () => {
  it('áp giá cho tối đa 3 cuốn, trừ suất, hủy đơn thì trả suất', async () => {
    const book = await bookBySlug(db, 'khong-gia-dinh');
    const item = await openSale(book.id, 100_000, 5);
    expect((await quoteCart(db, [{ id: book.id, quantity: 3 }], null)).subtotal).toBe(300_000);
    expect((await quoteCart(db, [{ id: book.id, quantity: 4 }], null)).subtotal).toBe(book.price * 4);
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 3 }]));
    expect(order.subtotal).toBe(300_000);
    expect((await itemOf(item.id)).sold).toBe(3);
    // Còn 2 suất nên mua 3 cuốn phải trả giá thường
    expect((await quoteCart(db, [{ id: book.id, quantity: 3 }], null)).subtotal).toBe(book.price * 3);
    await cancelByCustomer(db, order.id);
    expect((await itemOf(item.id)).sold).toBe(0);
  });

  it('bỏ qua đợt chưa mở, đã hết giờ, đang tắt hoặc đã hết suất; lấy giá thấp hơn khi trùng', async () => {
    const book = await bookBySlug(db, 'khong-gia-dinh');
    await openSale(book.id, 10_000, 5, [1, 2]);
    await openSale(book.id, 20_000, 5, [-3, -1]);
    const off = await openSale(book.id, 30_000, 5);
    await db.update(flashSales).set({ active: false }).where(eq(flashSales.id, off.saleId));
    const empty = await openSale(book.id, 40_000, 1);
    await db.update(flashItems).set({ sold: 1 }).where(eq(flashItems.id, empty.id));
    expect((await runningFlash(db, [book.id])).size).toBe(0);
    await openSale(book.id, 90_000, 5);
    await openSale(book.id, 80_000, 5);
    expect((await runningFlash(db, [book.id])).get(book.id)?.price).toBe(80_000);
  });

  it('giỏ hàng và máy chủ tính cùng một giá', () => {
    const flash = { itemId: 1, price: 50, left: 2, quota: 10, sold: 8, endsAt: '' };
    expect([1, 2, 3].map(q => unitPrice({ price: 100, flash }, q))).toEqual([50, 50, 100]);
    expect(flashApplies(null, 1)).toBe(false);
  });
});

it('gói quà: cộng phí, giữ lời nhắn, giá trị giảm không tính vào phí gói', async () => {
  const book = await bookBySlug(db, 'khong-gia-dinh');
  const items = [{ id: book.id, quantity: 1 }];
  const plain = await quoteCart(db, items, null);
  const gift = await quoteCart(db, items, null, { giftWrap: true });
  expect(gift.total - plain.total).toBe(15_000);
  const input = await orderInput(db, items);
  const order = await placeOrder(db, { ...input, giftWrap: true, giftMessage: 'Chúc mừng sinh nhật', expectedTotal: gift.total });
  expect([order.giftFee, order.giftMessage, order.total]).toEqual([15_000, 'Chúc mừng sinh nhật', gift.total]);
});

describe('sao thưởng', () => {
  it('cộng một lần khi giao xong, báo cho khách', async () => {
    const user = await member();
    const book = await bookBySlug(db, 'khong-gia-dinh');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 2 }], { userId: user.id, email: user.email }));
    expect(await starBalance(db, user.id)).toBe(0);
    for (const s of ['confirmed', 'shipping', 'completed'] as const) await changeStatus(db, order.id, s);
    expect(await starBalance(db, user.id)).toBe(270);
    await expect(changeStatus(db, order.id, 'completed')).rejects.toThrow();
    const news = await db.select().from(notifications).where(eq(notifications.userId, user.id));
    expect(news).toHaveLength(3);
    expect(news.at(-1)!.body).toContain('270 sao');
  });

  it('điểm danh mỗi ngày một lần, đứt chuỗi thì tính lại từ đầu', async () => {
    const user = await member();
    const at = (day: number) => new Date(Date.UTC(2026, 11, day, 3));
    expect(await checkIn(db, user.id, at(1))).toBe(5);
    await expect(checkIn(db, user.id, at(1))).rejects.toThrow('đã điểm danh');
    expect(await checkIn(db, user.id, at(2))).toBe(5);
    expect(await checkIn(db, user.id, at(3))).toBe(10);
    expect(await checkinState(db, user.id, at(4))).toMatchObject({ done: false, streak: 3, reward: 10 });
    expect(await checkIn(db, user.id, at(6))).toBe(5);
    expect(vnDay(new Date('2026-12-23T18:00:00Z'))).toBe('2026-12-24');
  });

  it('đổi quà ra mã riêng, người khác không dùng được, không tiêu quá số sao', async () => {
    const [a, b] = [await member(1), await member(2)];
    await db.insert(starEvents).values({ userId: a.id, amount: 200, kind: 'admin', note: 'tặng' });
    await expect(redeem(db, a.id, 'giam-50')).rejects.toThrow('cần 650 sao');
    const code = await redeem(db, a.id, 'giam-10');
    expect(await starBalance(db, a.id)).toBe(50);
    await expect(redeem(db, a.id, 'giam-10')).rejects.toThrow();
    const items = [{ id: (await bookBySlug(db, 'khong-gia-dinh')).id, quantity: 1 }];
    await expect(quoteCart(db, items, code, { userId: b.id })).rejects.toThrow('không tồn tại');
    await expect(quoteCart(db, items, code)).rejects.toThrow('không tồn tại');
    expect((await quoteCart(db, items, code.toLowerCase(), { userId: a.id })).discount).toBe(10_000);
  });

  it('đánh giá cùng một cuốn chỉ được cộng sao một lần; hạng theo tiền sách', async () => {
    const user = await member();
    expect(await awardReview(db, user.id, 1, 'A')).toBe(20);
    expect(await awardReview(db, user.id, 1, 'A')).toBe(0);
    expect([0, 499_999, 500_000, 3_000_000].map(v => tierOf(v).key)).toEqual(['mai', 'mai', 'hom', 'bac-dau']);
    expect(nextTier(3_000_000)).toBeUndefined();
  });
});

it('giỏ hàng lưu theo tài khoản, gộp giỏ khách, đặt hàng xong thì bỏ sách đã mua', async () => {
  const user = await member();
  const [a, b] = [await bookBySlug(db, 'khong-gia-dinh'), await bookBySlug(db, 'naruto-tap-70')];
  expect(mergeCarts([{ id: 1, quantity: 2 }, { id: 2, quantity: 1 }], [{ id: 2, quantity: 5 }, { id: 3, quantity: 1 }])).toEqual([{ id: 1, quantity: 2 }, { id: 2, quantity: 5 }, { id: 3, quantity: 1 }]);
  await replaceCart(db, user.id, [{ id: b.id, quantity: 2 }, { id: a.id, quantity: 1 }, { id: 9999, quantity: 1 }]);
  expect(await savedCart(db, user.id)).toEqual([{ id: b.id, quantity: 2 }, { id: a.id, quantity: 1 }]);
  await placeOrder(db, await orderInput(db, [{ id: a.id, quantity: 1 }], { userId: user.id, email: user.email }));
  expect((await db.select().from(cartItems)).map(i => i.bookId)).toEqual([b.id]);
});

it('nội dung mẫu chỉ thêm một lần và không sửa sách đang có', async () => {
  await db.update(books).set({ price: 1_000 }).where(eq(books.slug, 'naruto-tap-70'));
  expect(await seedExtras(db)).toBe(true);
  const count = async () => [(await db.select().from(collections)).length, (await db.select().from(posts)).length, (await db.select().from(flashSales)).length, (await db.select().from(vouchers)).length];
  const before = await count();
  expect(before).toEqual([4, 3, 1, 6]);
  await db.delete(collections);
  expect(await seedExtras(db)).toBe(false);
  expect((await count())[0]).toBe(0);
  const offers = await db.select({ price: flashItems.price, base: books.price }).from(flashItems).innerJoin(books, eq(books.id, flashItems.bookId));
  expect(offers).toHaveLength(7);
  expect(offers.every(o => o.price < o.base)).toBe(true);
});
