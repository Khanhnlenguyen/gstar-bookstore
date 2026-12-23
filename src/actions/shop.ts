'use server';

import { randomUUID } from 'node:crypto';
import { and, eq, gt, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { clientIp, getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addresses, books, images, messages, orderItems, orders, questions, reviewImages, reviews, stockAlerts, wishlists } from '@/lib/db/schema';
import { aiConfig, ghnConfig, mailConfig } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { sendOrderMail } from '@/lib/mail';
import { availableMethods, startPayment } from '@/lib/payments';
import { PROVINCES } from '@/lib/provinces';
import { booksByIds, canReview, findForMe, forYou, getBundles, toggleVote, type BookCardData, type BundleView, type FinderAnswers } from '@/lib/queries';
import { hitLimit } from '@/lib/services/rate-limit';
import { mergeCarts, replaceCart, savedCart } from '@/lib/services/cart';
import { awardReview } from '@/lib/services/stars';
import { cancelByCustomer, parseCart, placeOrder, quoteCart, type CartItem, type Quote } from '@/lib/services/orders';
import { findOrder } from '@/lib/find-order';
import { isWard } from '@/lib/wards';
import { carrierFee } from '@/lib/services/shipping';
import { formatDate } from '@/lib/text';
import { answer, type ChatReply, type ChatTurn } from '@/lib/assistant';
import { readPictures } from '@/lib/image-type';
import { RETURN_REASON, type ReturnReason } from '@/lib/order-status';
import { requestReturn, withdrawReturn } from '@/lib/services/returns';
import { staffWith } from '@/lib/staff-notice';

export async function cartBooks(ids: number[]): Promise<BookCardData[]> {
  return booksByIds((Array.isArray(ids) ? ids : []).filter(id => Number.isInteger(id) && id > 0 && id < 2 ** 31).slice(0, 50));
}

/** Sách trong giỏ kèm các combo có ít nhất một cuốn đang nằm trong giỏ */
export async function cartData(ids: number[]): Promise<{ books: BookCardData[]; bundles: BundleView[] }> {
  const [found, all] = await Promise.all([cartBooks(ids), getBundles()]);
  return { books: found, bundles: all.filter(b => b.books.some(x => found.some(f => f.id === x.id))) };
}

export type QuoteState = {
  quote?: Pick<Quote, 'subtotal' | 'shipping' | 'gift' | 'bundles' | 'bundleDiscount' | 'discount' | 'total' | 'voucher'> & {
    preorder: string | null; /** ghn: phí hãng báo theo địa chỉ, uoc: chưa chọn địa chỉ, chung: mức cố định của cửa hàng */ basis: 'ghn' | 'uoc' | 'chung' };
  error?: string; field?: string;
};

const place = z.object({ province: z.enum(PROVINCES), ward: z.string().max(80) }).refine(v => isWard(v.province, v.ward));

export async function quoteAction(items: unknown, voucher: string | null, email?: string, giftWrap?: boolean, to?: { province: string; ward: string }): Promise<QuoteState> {
  let quote: QuoteState['quote'];
  const state = await attempt(async () => {
    const db = await getDb();
    const user = await getUser();
    if (voucher) await hitLimit(db, `voucher:${await clientIp()}`, 60, 600);
    const cart = parseCart(items);
    const address = place.safeParse(to);
    if (address.success && ghnConfig()) await hitLimit(db, `phi:${await clientIp()}`, 120, 600);
    const shippingFee = address.success ? await carrierFee(db, { ...address.data, street: '' }, cart) : null;
    const { subtotal, shipping, gift, bundles, bundleDiscount, discount, total, voucher: code, preorderAt } = await quoteCart(db, cart, voucher?.slice(0, 40) ?? null,
      { userId: user?.id, email: user?.email ?? (email?.trim().toLowerCase().slice(0, 120) || undefined), giftWrap: giftWrap === true, shippingFee });
    quote = { subtotal, shipping, gift, bundles, bundleDiscount, discount, total, voucher: code, preorder: preorderAt && formatDate(preorderAt), basis: shippingFee !== null ? 'ghn' : ghnConfig() && !address.success ? 'uoc' : 'chung' };
  });
  return quote ? { quote } : { error: state.error, field: state.field };
}

const province = z.enum(PROVINCES, { error: 'Vui lòng chọn tỉnh, thành phố.' });
const delivery = z.object({
  receiver: fields.name, phone: fields.phone, email: fields.email,
  street: fields.line('số nhà, tên đường', 150, 5), ward: z.string().min(1, 'Vui lòng chọn phường, xã trong danh sách.').max(80), province,
  note: z.string().default('').transform(v => v.normalize('NFC').trim().slice(0, 500)),
  payment: z.enum(['cod', 'bank', 'vnpay', 'momo'], { error: 'Vui lòng chọn cách thanh toán.' }),
  cart: z.string().max(5000), voucher: z.string().max(40).default(''), total: z.coerce.number().int(), save: z.string().optional(),
  giftWrap: z.string().optional(), giftMessage: z.string().default('').transform(v => v.normalize('NFC').trim()).pipe(z.string().max(300, 'Lời nhắn tối đa 300 ký tự.')),
}).refine(v => isWard(v.province, v.ward), { path: ['ward'], message: 'Vui lòng chọn phường, xã trong danh sách.' });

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
      giftWrap: Boolean(input.giftWrap), giftMessage: input.giftMessage, street: input.street, ward: input.ward, province: input.province,
      shippingFee: await carrierFee(db, { province: input.province, ward: input.ward, street: input.street }, items),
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
    const pictures = await readPictures(form, 'pictures', 4);
    await db.transaction(async tx => {
      const [review] = await tx.insert(reviews).values({ bookId, userId: user.id, rating, content })
        .onConflictDoUpdate({ target: [reviews.bookId, reviews.userId], set: { rating, content, createdAt: new Date() } }).returning();
      if (!pictures.length) return; // sửa nhận xét mà không gửi ảnh mới thì giữ ảnh cũ
      const old = await tx.delete(reviewImages).where(eq(reviewImages.reviewId, review!.id)).returning();
      if (old.length) await tx.delete(images).where(inArray(images.id, old.map(o => o.image.split('/').at(-1)!)));
      const saved = pictures.map(p => ({ ...p, id: randomUUID() }));
      await tx.insert(images).values(saved);
      await tx.insert(reviewImages).values(saved.map((p, position) => ({ reviewId: review!.id, image: `/api/anh/${p.id}`, position })));
    });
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

export async function askQuestionAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await getUser();
    if (!user) throw new UserError('Bạn cần đăng nhập để đặt câu hỏi.');
    const { bookId, content } = read(z.object({ bookId: z.coerce.number().int().positive(), content: fields.paragraph('câu hỏi', 500, 10) }), form);
    const db = await getDb();
    await hitLimit(db, `hoi:${user.id}`, 6, 3600);
    const [book] = await db.select({ title: books.title }).from(books).where(and(eq(books.id, bookId), eq(books.active, true)));
    if (!book) throw new UserError('Không tìm thấy sách.');
    await db.insert(questions).values({ bookId, userId: user.id, content });
    await staffWith(db, 'noi-dung', `Câu hỏi mới về “${book.title}”`, content.slice(0, 140), '/admin/hoi-dap');
    revalidatePath('/sach/[slug]', 'page');
    return 'Đã gửi câu hỏi. Nhà sách trả lời xong bạn sẽ thấy ở biểu tượng chuông.';
  });
}

export async function requestReturnAction(_: ActionState, form: FormData): Promise<OrderState> {
  let result: OrderState = {};
  const state = await attempt(async () => {
    const order = await myOrder(form);
    const db = await getDb();
    await hitLimit(db, `doi-tra:${order.id}`, 8, 3600);
    const input = read(z.object({
      kind: z.enum(['refund', 'exchange'], { error: 'Vui lòng chọn hoàn tiền hoặc đổi sách.' }), reason: z.enum(Object.keys(RETURN_REASON) as [ReturnReason, ...ReturnReason[]], { error: 'Vui lòng chọn lý do.' }),
      detail: fields.paragraph('mô tả', 1000, 10), refundTo: z.string().default('').transform(v => v.normalize('NFC').replace(/\s+/g, ' ').trim()).pipe(z.string().max(200, 'Tối đa 200 ký tự.')),
    }), form);
    const items = [...form.entries()].flatMap(([key, value]) => { const id = Number(key.match(/^sach-(\d+)$/)?.[1]); const quantity = Number(value); return id && Number.isInteger(quantity) && quantity > 0 ? [{ bookId: id, quantity }] : []; });
    const row = await requestReturn(db, order.id, { ...input, items, pictures: await readPictures(form, 'pictures', 4) });
    await staffWith(db, 'don-hang', `Yêu cầu đổi trả ${row.code}`, `Đơn ${order.code}, ${RETURN_REASON[row.reason].toLowerCase()}`, `/admin/doi-tra?ma=${row.code}`);
    const key = String(form.get('key') ?? '');
    result = { redirect: `/don-hang/${order.code}${key ? `?key=${encodeURIComponent(key)}` : ''}#doi-tra` };
    return `Đã gửi yêu cầu ${row.code}.`;
  });
  return { ...state, ...result };
}

export async function withdrawReturnAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const order = await myOrder(form);
    await withdrawReturn(await getDb(), order.id, Number(form.get('id')) || 0);
    revalidatePath(`/don-hang/${order.code}`);
    return 'Đã rút yêu cầu đổi trả.';
  });
}

/** Hỏi Sao Nhỏ. Khi dùng mô hình ngôn ngữ, số lượt trong ngày bị giới hạn để không phát sinh chi phí lớn. */
export async function askAssistant(history: unknown): Promise<{ reply?: ChatReply; error?: string }> {
  let result: ChatReply | undefined;
  const state = await attempt(async () => {
    const turns: ChatTurn[] = z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(1000) })).min(1).max(12).parse(history);
    if (turns.at(-1)!.role !== 'user') throw new UserError('Bạn hãy nhập câu hỏi.');
    const db = await getDb();
    await hitLimit(db, `tro-ly:${await clientIp()}`, 30, 600);
    if (aiConfig()) await hitLimit(db, 'tro-ly-tong', 1500, 86_400);
    result = await answer(turns);
  });
  return result ? { reply: result } : { error: state.error };
}

export async function forYouAction(seen: unknown): Promise<{ books: BookCardData[]; because: string | null }> {
  const ids = z.array(z.number().int().positive().max(2 ** 31 - 1)).max(20).safeParse(seen);
  const user = await getUser();
  return forYou({ userId: user?.id, seen: ids.success ? ids.data : [] });
}
