import { and, asc, eq, inArray, lt, ne, or, sql } from 'drizzle-orm';
import { newOrderCode, newToken } from '../crypto';
import type { DB, Tx } from '../db';
import { books, orderEvents, orderItems, orders, vouchers, type Book, type Order } from '../db/schema';
import { UserError } from '../errors';
import { NEXT_STATUS, ORDER_STATUS, type OrderStatus, type PaymentMethod } from '../order-status';
import { readSettings } from '../settings';
import { fold, money } from '../text';

export const MAX_QUANTITY = 20;
const ONLINE_MINUTES = 30;
const BANK_MINUTES = 48 * 60;
/** Chờ thêm vài phút trước khi tự hủy, phòng khi cổng thanh toán báo kết quả chậm */
const GRACE_MINUTES = 5;

export type CartItem = { id: number; quantity: number };
export type Quote = {
  lines: { book: Book; quantity: number }[];
  subtotal: number; shipping: number; discount: number; total: number; voucher: string | null;
};

export function parseCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) throw new UserError('Giỏ hàng không hợp lệ.');
  if (value.length === 0) throw new UserError('Giỏ hàng đang trống.');
  if (value.length > 50) throw new UserError('Mỗi đơn hàng có tối đa 50 đầu sách.');
  const seen = new Set<number>();
  return value.map(item => {
    const { id, quantity } = (item ?? {}) as CartItem;
    const valid = Number.isInteger(id) && id > 0 && id < 2 ** 31 && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
    if (!valid || seen.has(id)) throw new UserError(`Giỏ hàng không hợp lệ. Mỗi đầu sách mua được từ 1 đến ${MAX_QUANTITY} cuốn.`);
    seen.add(id);
    return { id, quantity };
  });
}

async function voucherDiscount(
  tx: Tx, code: string, lines: Quote['lines'], subtotal: number, shipping: number,
  customer: { userId?: number | null; email?: string }, lock: boolean,
): Promise<number> {
  const fail = (message: string): never => { throw new UserError(message, 'voucher'); };
  const query = tx.select().from(vouchers).where(eq(vouchers.code, code));
  const [voucher] = lock ? await query.for('update') : await query;
  if (!voucher || !voucher.active) return fail('Mã giảm giá không tồn tại.');
  if (voucher.endsAt && voucher.endsAt < new Date()) return fail('Mã giảm giá đã hết hạn.');
  if (voucher.used >= voucher.quota) return fail('Mã giảm giá đã hết lượt sử dụng.');

  const same = [
    customer.userId ? eq(orders.userId, customer.userId) : undefined,
    customer.email ? eq(orders.email, customer.email) : undefined,
  ].filter(c => c !== undefined);
  if (same.length) {
    const used = await tx.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.voucherCode, code), ne(orders.status, 'cancelled'), or(...same))).limit(1);
    if (used.length) return fail('Bạn đã dùng mã giảm giá này rồi.');
  }

  const base = voucher.categoryId === null ? subtotal
    : lines.filter(l => l.book.categoryId === voucher.categoryId).reduce((sum, l) => sum + l.book.price * l.quantity, 0);
  if (base < voucher.minOrder) {
    return fail(`Mã này cần ${voucher.categoryId === null ? 'đơn hàng' : 'tiền sách đúng thể loại'} từ ${money(voucher.minOrder)}. Bạn đang có ${money(base)}.`);
  }
  if (voucher.kind === 'ship' && shipping === 0) return fail('Đơn hàng đã được miễn phí giao hàng.');
  const cap = voucher.kind === 'ship' ? shipping : base;
  const amount = voucher.kind === 'fixed' ? voucher.value : Math.floor(cap * voucher.value / 100);
  return Math.min(amount, cap, voucher.maxDiscount ?? amount);
}

/** Tính tiền hoàn toàn ở máy chủ. Trình duyệt chỉ gửi mã sách và số lượng. */
export async function quoteCart(
  tx: Tx, items: CartItem[], voucherCode: string | null, customer: { userId?: number | null; email?: string } = {}, lock = false,
): Promise<Quote> {
  const query = tx.select().from(books)
    .where(and(inArray(books.id, items.map(i => i.id)), eq(books.active, true))).orderBy(asc(books.id));
  const found = new Map((lock ? await query.for('update') : await query).map(b => [b.id, b]));
  const lines = items.map(({ id, quantity }) => {
    const book = found.get(id);
    if (!book) throw new UserError('Có sách trong giỏ không còn được bán. Vui lòng xem lại giỏ hàng.');
    if (book.stock < quantity) {
      throw new UserError(book.stock ? `“${book.title}” chỉ còn ${book.stock} cuốn.` : `“${book.title}” đã hết hàng.`);
    }
    return { book, quantity };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.quantity, 0);
  const { shippingFee, freeShippingFrom } = await readSettings(tx as DB);
  const shipping = freeShippingFrom > 0 && subtotal >= freeShippingFrom ? 0 : shippingFee;
  const voucher = voucherCode?.trim().toUpperCase() || null;
  const discount = voucher ? await voucherDiscount(tx, voucher, lines, subtotal, shipping, customer, lock) : 0;
  return { lines, subtotal, shipping, discount, total: subtotal + shipping - discount, voucher };
}

export type OrderInput = {
  items: CartItem[]; voucher: string | null; expectedTotal: number;
  userId: number | null; email: string; receiver: string; phone: string; address: string; note: string;
  paymentMethod: PaymentMethod;
};

export async function placeOrder(db: DB, input: OrderInput): Promise<Order> {
  await cancelExpiredOrders(db);
  return db.transaction(async tx => {
    // Khóa các dòng sách và mã giảm giá: hai người không thể cùng mua cuốn cuối cùng
    const quote = await quoteCart(tx, input.items, input.voucher, input, true);
    if (quote.total !== input.expectedTotal) {
      throw new UserError('Giá sách hoặc phí giao hàng vừa thay đổi. Vui lòng kiểm tra lại tổng tiền rồi đặt hàng.', 'total');
    }
    const minutes = { cod: null, bank: BANK_MINUTES, vnpay: ONLINE_MINUTES, momo: ONLINE_MINUTES }[input.paymentMethod];
    const [order] = await tx.insert(orders).values({
      code: newOrderCode(), accessKey: newToken().slice(0, 24), userId: input.userId, email: input.email,
      receiver: input.receiver, phone: input.phone, address: input.address, note: input.note, paymentMethod: input.paymentMethod,
      subtotal: quote.subtotal, shipping: quote.shipping, discount: quote.discount, total: quote.total, voucherCode: quote.voucher,
      expiresAt: minutes === null ? null : new Date(Date.now() + minutes * 60_000),
    }).returning();
    if (!order) throw new Error('Không tạo được đơn hàng');
    await tx.insert(orderItems).values(quote.lines.map(({ book, quantity }) => ({
      orderId: order.id, bookId: book.id, title: book.title, slug: book.slug, image: book.image, price: book.price, quantity,
    })));
    for (const { book, quantity } of quote.lines) {
      await tx.update(books).set({ stock: sql`${books.stock} - ${quantity}`, sold: sql`${books.sold} + ${quantity}` }).where(eq(books.id, book.id));
    }
    if (quote.voucher) await tx.update(vouchers).set({ used: sql`${vouchers.used} + 1` }).where(eq(vouchers.code, quote.voucher));
    await addEvent(tx, order.id, 'Đơn hàng được tạo.');
    return order;
  });
}

export const addEvent = (tx: Tx, orderId: number, message: string) => tx.insert(orderEvents).values({ orderId, message });

export async function lockOrder(tx: Tx, where: ReturnType<typeof eq>): Promise<Order> {
  const [order] = await tx.select().from(orders).where(where).for('update');
  if (!order) throw new UserError('Không tìm thấy đơn hàng.');
  return order;
}

/** Trả sách về kho, trả lượt dùng mã, đánh dấu cần hoàn tiền nếu khách đã trả. Đơn phải đang được khóa. */
async function cancelLocked(tx: Tx, order: Order, reason: string): Promise<Order> {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.bookId));
  for (const item of items) {
    await tx.update(books).set({ stock: sql`${books.stock} + ${item.quantity}`, sold: sql`greatest(0, ${books.sold} - ${item.quantity})` })
      .where(eq(books.id, item.bookId));
  }
  if (order.voucherCode) {
    await tx.update(vouchers).set({ used: sql`greatest(0, ${vouchers.used} - 1)` }).where(eq(vouchers.code, order.voucherCode));
  }
  const [updated] = await tx.update(orders)
    .set({ status: 'cancelled', paymentStatus: order.paymentStatus === 'paid' ? 'refund_needed' : order.paymentStatus, expiresAt: null })
    .where(eq(orders.id, order.id)).returning();
  await addEvent(tx, order.id, reason);
  return updated!;
}

export const cancelByCustomer = (db: DB, orderId: number) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  if (order.status !== 'pending') throw new UserError('Đơn hàng đã được xác nhận nên không thể tự hủy. Vui lòng liên hệ nhà sách.');
  return cancelLocked(tx, order, 'Khách hàng hủy đơn.');
});

export const changeStatus = (db: DB, orderId: number, next: OrderStatus) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  if (!NEXT_STATUS[order.status].includes(next)) {
    throw new UserError(`Đơn đang ở trạng thái “${ORDER_STATUS[order.status]}”, không thể chuyển sang “${ORDER_STATUS[next]}”.`);
  }
  if (next === 'cancelled') return cancelLocked(tx, order, 'Nhà sách hủy đơn.');
  if (order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid') {
    throw new UserError('Đơn trả trước cần được thanh toán trước khi xử lý.');
  }
  const [updated] = await tx.update(orders)
    .set({ status: next, paymentStatus: next === 'completed' ? 'paid' : order.paymentStatus }).where(eq(orders.id, orderId)).returning();
  await addEvent(tx, orderId, `Trạng thái: ${ORDER_STATUS[next]}.`);
  return updated!;
});

/** Quản trị viên xác nhận đã nhận chuyển khoản, hoặc đã hoàn tiền */
export const confirmMoney = (db: DB, orderId: number) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  const paidByBank = order.paymentMethod === 'bank' && order.paymentStatus === 'unpaid' && order.status !== 'cancelled';
  if (!paidByBank && order.paymentStatus !== 'refund_needed') throw new UserError('Đơn hàng này không cần xác nhận tiền.');
  const [updated] = await tx.update(orders).set({ paymentStatus: paidByBank ? 'paid' : 'refunded', expiresAt: null })
    .where(eq(orders.id, orderId)).returning();
  await addEvent(tx, orderId, paidByBank ? 'Đã nhận được chuyển khoản.' : 'Đã hoàn tiền cho khách.');
  return updated!;
});

/** Hủy các đơn trả trước đã quá hạn. Được gọi khi có người đặt hàng, xem đơn, và mỗi ngày qua cron. */
export async function cancelExpiredOrders(db: DB): Promise<Order[]> {
  const limit = new Date(Date.now() - GRACE_MINUTES * 60_000);
  const expired = and(eq(orders.status, 'pending'), eq(orders.paymentStatus, 'unpaid'), lt(orders.expiresAt, limit));
  const ids = await db.select({ id: orders.id }).from(orders).where(expired).limit(50);
  const cancelled: Order[] = [];
  for (const { id } of ids) {
    await db.transaction(async tx => {
      const [order] = await tx.select().from(orders).where(and(eq(orders.id, id), expired)).for('update', { skipLocked: true });
      if (order) cancelled.push(await cancelLocked(tx, order, 'Tự động hủy vì quá hạn thanh toán.'));
    });
  }
  return cancelled;
}

export const searchKey = (title: string, author: string) => fold(`${title} ${author}`);
