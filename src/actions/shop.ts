'use server';

import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { clientIp, getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addresses, books, messages, orders, reviews, wishlists } from '@/lib/db/schema';
import { UserError } from '@/lib/errors';
import { sendOrderMail } from '@/lib/mail';
import { availableMethods, startPayment } from '@/lib/payments';
import { PROVINCES } from '@/lib/provinces';
import { booksByIds, canReview, type BookCardData } from '@/lib/queries';
import { hitLimit } from '@/lib/services/rate-limit';
import { cancelByCustomer, parseCart, placeOrder, quoteCart } from '@/lib/services/orders';
import { findOrder } from '@/lib/find-order';

export async function cartBooks(ids: number[]): Promise<BookCardData[]> {
  return booksByIds((Array.isArray(ids) ? ids : []).filter(id => Number.isInteger(id) && id > 0 && id < 2 ** 31).slice(0, 50));
}

export type QuoteState = { quote?: { subtotal: number; shipping: number; discount: number; total: number; voucher: string | null }; error?: string; field?: string };

export async function quoteAction(items: unknown, voucher: string | null, email?: string): Promise<QuoteState> {
  let quote: QuoteState['quote'];
  const state = await attempt(async () => {
    const db = await getDb();
    const user = await getUser();
    if (voucher) await hitLimit(db, `voucher:${await clientIp()}`, 60, 600);
    const { subtotal, shipping, discount, total, voucher: code } = await quoteCart(db, parseCart(items), voucher?.slice(0, 40) ?? null,
      { userId: user?.id, email: user?.email ?? (email?.trim().toLowerCase().slice(0, 120) || undefined) });
    quote = { subtotal, shipping, discount, total, voucher: code };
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
    revalidatePath('/sach/[slug]', 'page');
    return 'Cảm ơn bạn đã đánh giá.';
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
