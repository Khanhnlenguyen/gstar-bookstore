'use server';

import { and, eq, gt } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { clientIp, getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addresses, books, messages, orderItems, orders, reviews, stockAlerts, wishlists } from '@/lib/db/schema';
import { mailConfig } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { sendOrderMail } from '@/lib/mail';
import { availableMethods, startPayment } from '@/lib/payments';
import { PROVINCES } from '@/lib/provinces';
import { booksByIds, canReview, findForMe, toggleVote, type BookCardData, type FinderAnswers } from '@/lib/queries';
import { hitLimit } from '@/lib/services/rate-limit';
import { mergeCarts, replaceCart, savedCart } from '@/lib/services/cart';
import { awardReview } from '@/lib/services/stars';
import { cancelByCustomer, parseCart, placeOrder, quoteCart, type CartItem } from '@/lib/services/orders';
import { findOrder } from '@/lib/find-order';

export async function cartBooks(ids: number[]): Promise<BookCardData[]> {
  return booksByIds((Array.isArray(ids) ? ids : []).filter(id => Number.isInteger(id) && id > 0 && id < 2 ** 31).slice(0, 50));
}

export type QuoteState = { quote?: { subtotal: number; shipping: number; gift: number; discount: number; total: number; voucher: string | null }; error?: string; field?: string };

export async function quoteAction(items: unknown, voucher: string | null, email?: string, giftWrap?: boolean): Promise<QuoteState> {
  let quote: QuoteState['quote'];
  const state = await attempt(async () => {
    const db = await getDb();
    const user = await getUser();
    if (voucher) await hitLimit(db, `voucher:${await clientIp()}`, 60, 600);
    const { subtotal, shipping, gift, discount, total, voucher: code } = await quoteCart(db, parseCart(items), voucher?.slice(0, 40) ?? null,
      { userId: user?.id, email: user?.email ?? (email?.trim().toLowerCase().slice(0, 120) || undefined), giftWrap: giftWrap === true });
    quote = { subtotal, shipping, gift, discount, total, voucher: code };
  });
  return quote ? { quote } : { error: state.error, field: state.field };
}

const province = z.enum(PROVINCES, { error: 'Vui lòng chọn tỉnh, thành phố.' });
const delivery = z.object({
  receiver: fields.name, phone: fields.phone, email: fields.email,
  street: fields.line('số nhà, tên đường', 150, 5), ward: fields.line('phường, xã', 80, 2), province,
  note: z.string().default('').transform(v => v.normalize('NFC').trim().slice(0, 500)),
  payment: z.enum(['cod', 'bank', 'vnpay', 'momo'], { error: 'Vui lòng chọn cách thanh toán.' }),
  cart: z.string().max(5000), voucher: z.string().max(40).default(''), total: z.coerce.number().int(), save: z.string().optional(),
  giftWrap: z.string().optional(), giftMessage: z.string().default('').transform(v => v.normalize('NFC').trim()).pipe(z.string().max(300, 'Lời nhắn tối đa 300 ký tự.')),
});

export type OrderState = ActionState & { redirect?: string; placed?: boolean };

export async function placeOrderAction(_: ActionState, form: FormData): Promise<OrderState> {
  let result: OrderState = {};
  const state = await attempt(async () => {
    const user = await getUser();
    if (user) form.set('email', user.email);
    const input = read(delivery, form);
    if (!availableMethods().some(m => m.id === input.payment)) throw new UserError('Cách thanh toán này đang tạm ngưng.');
    let cart: unknown;
    try { cart = JSON.parse(input.cart); } catch { cart = null; }
    const items = parseCart(cart);
    const db = await getDb();
    const ip = await clientIp();
    await hitLimit(db, `order:${ip}`, 20, 3600);
    const order = await placeOrder(db, {
      items, voucher: input.voucher || null, expectedTotal: input.total, userId: user?.id ?? null, email: input.email, receiver: input.receiver,
      phone: input.phone, address: `${input.street}, ${input.ward}, ${input.province}`, note: input.note, paymentMethod: input.payment,
      giftWrap: Boolean(input.giftWrap), giftMessage: input.giftMessage,
    });
    if (user && input.save) await saveAddress(user.id, input);
    after(() => sendOrderMail(db, order, 'placed'));

    const page = `/don-hang/${order.code}?key=${order.accessKey}`;
    result = { placed: true, redirect: `${page}&moi=1` };
    if (order.paymentMethod === 'vnpay' || order.paymentMethod === 'momo') {
      // Cổng thanh toán lỗi thì đơn vẫn còn, khách bấm trả tiền lại ở trang đơn hàng
      const payment = await attempt(async () => { result.redirect = await startPayment(db, order.id, ip); });
      if (payment.error) result.redirect = `${page}&loi=1`;
    }
  });
  return { ...state, ...result };
}

async function saveAddress(userId: number, input: { receiver: string; phone: string; street: string; ward: string; province: string }) {
  const db = await getDb();
  const saved = await db.select().from(addresses).where(eq(addresses.userId, userId));
  const { receiver, phone, street, ward, province } = input;
  if (saved.length >= 10 || saved.some(a => a.street === street && a.ward === ward && a.province === province && a.phone === phone)) return;
  await db.insert(addresses).values({ userId, receiver, phone, street, ward, province, isDefault: saved.length === 0 });
}

async function myOrder(form: FormData) {
  const order = await findOrder(String(form.get('code') ?? ''), String(form.get('key') ?? ''));
  if (!order) throw new UserError('Không tìm thấy đơn hàng.');
  return order;
}

export async function payAgainAction(_: ActionState, form: FormData): Promise<OrderState> {
  let url: string | undefined;
  const state = await attempt(async () => {
    const order = await myOrder(form);
    const db = await getDb();
    await hitLimit(db, `pay:${order.id}`, 10, 1800);
    url = await startPayment(db, order.id, await clientIp());
  });
  return { ...state, redirect: url };
}

export async function cancelOrderAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const order = await myOrder(form);
    const db = await getDb();
    const cancelled = await cancelByCustomer(db, order.id);
    after(() => sendOrderMail(db, cancelled, 'status'));
    revalidatePath(`/don-hang/${order.code}`);
    return 'Đã hủy đơn hàng.';
  });
}

export async function lookupAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const { code, email } = read(z.object({ code: fields.line('mã đơn hàng', 20), email: fields.email }), form);
    const db = await getDb();
    await hitLimit(db, `lookup:${await clientIp()}`, 10, 600);
    const [order] = await db.select().from(orders).where(and(eq(orders.code, code.toUpperCase()), eq(orders.email, email)));
    if (!order) throw new UserError('Không có đơn hàng nào khớp với mã và email này.');
    redirect(`/don-hang/${order.code}?key=${order.accessKey}`);
  });
}

export async function toggleWishAction(bookId: number): Promise<{ saved?: boolean; login?: boolean }> {
  const user = await getUser();
  if (!user) return { login: true };
  if (!Number.isInteger(bookId)) return {};
  const db = await getDb();
  const where = and(eq(wishlists.userId, user.id), eq(wishlists.bookId, bookId));
  const removed = await db.delete(wishlists).where(where).returning();
  const [book] = removed.length ? [] : await db.select({ id: books.id }).from(books).where(eq(books.id, bookId));
  if (book) await db.insert(wishlists).values({ userId: user.id, bookId }).onConflictDoNothing();
  revalidatePath('/tai-khoan/yeu-thich');
  return { saved: Boolean(book) };
}

export async function reviewAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await getUser();
    if (!user) throw new UserError('Bạn cần đăng nhập để đánh giá.');
    const input = read(z.object({
      bookId: z.coerce.number().int(), rating: z.coerce.number({ error: 'Vui lòng chọn số sao.' }).int().min(1, 'Vui lòng chọn số sao.').max(5),
      content: fields.paragraph('nhận xét', 2000, 10),
    }), form);
    if (!await canReview(user.id, input.bookId)) throw new UserError('Bạn có thể đánh giá sau khi đã nhận cuốn sách này.');
    const db = await getDb();
    const { bookId, rating, content } = input;
    await db.insert(reviews).values({ bookId, userId: user.id, rating, content })
      .onConflictDoUpdate({ target: [reviews.bookId, reviews.userId], set: { rating, content, createdAt: new Date() } });
    const [book] = await db.select({ title: books.title }).from(books).where(eq(books.id, bookId));
    const stars = await awardReview(db, user.id, bookId, book?.title ?? '');
    revalidatePath('/sach/[slug]', 'page');
    return stars ? `Cảm ơn bạn đã đánh giá. Bạn được cộng ${stars} sao.` : 'Đã cập nhật đánh giá của bạn.';
  });
}

export async function contactAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const input = read(z.object({
      name: fields.name, email: fields.email, phone: z.union([z.literal(''), fields.phone]).default(''), content: fields.paragraph('nội dung', 3000, 20),
    }), form);
    if (form.get('website')) return 'Đã gửi.'; // ô ẩn, chỉ máy gửi thư rác mới điền
    const db = await getDb();
    await hitLimit(db, `contact:${await clientIp()}`, 5, 3600);
    await db.insert(messages).values(input);
    return 'Đã gửi. Nhà sách sẽ trả lời qua email của bạn.';
  });
}

export async function voteAction(reviewId: number): Promise<{ voted?: boolean; login?: boolean; own?: boolean }> {
  const user = await getUser();
  if (!user) return { login: true };
  if (!Number.isInteger(reviewId)) return {};
  const voted = await toggleVote(reviewId, user.id);
  return voted === null ? { own: true } : { voted };
}

/** Giỏ trên máy của khách gộp vào giỏ đã lưu, rồi trả về giỏ chung */
export async function openCart(guest: unknown): Promise<{ owner: number; items: CartItem[] } | null> {
  const user = await getUser();
  if (!user) return null;
  const db = await getDb();
  let extra: CartItem[] = [];
  try { extra = parseCart(guest); } catch { /* giỏ trống hoặc hỏng thì bỏ qua */ }
  const saved = await savedCart(db, user.id);
  if (!extra.length) return { owner: user.id, items: saved };
  const items = mergeCarts(saved, extra);
  await replaceCart(db, user.id, items);
  return { owner: user.id, items };
}

export async function storeCart(items: unknown): Promise<void> {
  const user = await getUser();
  if (!user) return;
  let list: CartItem[] = [];
  try { list = parseCart(items); } catch { if (!Array.isArray(items) || items.length) return; }
  await replaceCart(await getDb(), user.id, list);
}

export async function stockAlertAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await getUser();
    if (user) form.set('email', user.email);
    else if (!mailConfig()) throw new UserError('Bạn cần đăng nhập để nhận thông báo khi có hàng.');
    const { bookId, email } = read(z.object({ bookId: z.coerce.number().int().positive(), email: fields.email }), form);
    const db = await getDb();
    await hitLimit(db, `alert:${await clientIp()}`, 20, 3600);
    const [book] = await db.select({ stock: books.stock }).from(books).where(eq(books.id, bookId));
    if (!book) throw new UserError('Không tìm thấy sách.');
    if (book.stock > 0) throw new UserError('Sách vừa có hàng trở lại. Bạn hãy tải lại trang để mua.');
    await db.insert(stockAlerts).values({ bookId, email, userId: user?.id ?? null }).onConflictDoNothing();
    return user ? 'Khi có hàng, bạn sẽ thấy thông báo ở biểu tượng chuông.' : 'Khi có hàng, nhà sách sẽ gửi email cho bạn.';
  });
}

/** Sách của một đơn cũ, để bỏ lại vào giỏ */
export async function reorderItems(code: string, key?: string): Promise<{ id: number; quantity: number; stock: number }[]> {
  const order = await findOrder(String(code), typeof key === 'string' ? key : undefined);
  if (!order) return [];
  const db = await getDb();
  return db.select({ id: books.id, quantity: orderItems.quantity, stock: books.stock }).from(orderItems).innerJoin(books, eq(books.id, orderItems.bookId))
    .where(and(eq(orderItems.orderId, order.id), eq(books.active, true), gt(books.stock, 0)));
}

export async function finderAction(answers: FinderAnswers): Promise<{ books: BookCardData[]; relaxed: boolean }> {
  const input = z.object({ category: z.string().max(100).optional(), length: z.enum(['ngan', 'vua', 'dai']).optional(), budget: z.number().int().positive().max(100_000_000).optional() }).safeParse(answers);
  return findForMe(input.success ? input.data : {});
}
