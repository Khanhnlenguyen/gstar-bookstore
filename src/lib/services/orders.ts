import { and, asc, eq, gt, inArray, lt, lte, ne, or, sql } from 'drizzle-orm';
import { newOrderCode, newToken } from '../crypto';
import type { DB, Tx } from '../db';
import { books, bundleBooks, bundles, cartItems, flashItems, flashSales, orderEvents, orderItems, orders, vouchers, type Book, type Order } from '../db/schema';
import { UserError } from '../errors';
import { NEXT_STATUS, ORDER_STATUS, type OrderStatus, type PaymentMethod } from '../order-status';
import { bundleHits, flashApplies, isPreorder, unitPrice, type BundleHit, type BundleRule, type Flash } from '../pricing';
import { readSettings } from '../settings';
import { fold, formatDate, money } from '../text';
import { notifyOrder } from './notifications';
import { awardOrder } from './stars';
import { moveStock } from './stock';

export const MAX_QUANTITY = 20;
const ONLINE_MINUTES = 30;
const BANK_MINUTES = 48 * 60;
/** Chờ thêm vài phút trước khi tự hủy, phòng khi cổng thanh toán báo kết quả chậm */
const GRACE_MINUTES = 5;

export type CartItem = { id: number; quantity: number };
export type Quote = {
  /** price là đơn giá đã tính flash sale */
  lines: { book: Book; quantity: number; price: number; flash: Flash | null }[];
  subtotal: number; shipping: number; gift: number; bundles: BundleHit[]; bundleDiscount: number; discount: number; total: number; voucher: string | null;
  preorderAt: Date | null;
};
export type Customer = {
  userId?: number | null; email?: string; giftWrap?: boolean;
  /** Phí hãng vận chuyển báo cho địa chỉ này. Bỏ trống thì dùng mức cố định của cửa hàng. */
  shippingFee?: number | null;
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

/** Suất flash sale đang chạy của các sách. Một sách nằm trong hai đợt thì lấy giá thấp hơn. */
export async function runningFlash(tx: Tx, bookIds: number[], lock = false, now = new Date()): Promise<Map<number, Flash>> {
  if (!bookIds.length) return new Map();
  const query = tx.select({ item: flashItems, endsAt: flashSales.endsAt }).from(flashItems).innerJoin(flashSales, eq(flashSales.id, flashItems.saleId))
    .where(and(inArray(flashItems.bookId, bookIds), eq(flashSales.active, true), lte(flashSales.startsAt, now), gt(flashSales.endsAt, now), lt(flashItems.sold, flashItems.quota)))
    .orderBy(asc(flashItems.id));
  const result = new Map<number, Flash>();
  for (const { item, endsAt } of lock ? await query.for('update', { of: flashItems }) : await query) {
    const old = result.get(item.bookId);
    if (!old || item.price < old.price) result.set(item.bookId, { itemId: item.id, price: item.price, left: item.quota - item.sold, quota: item.quota, sold: item.sold, endsAt: endsAt.toISOString() });
  }
  return result;
}

/** Các bộ sách đang giảm giá mà mọi cuốn trong bộ đều nằm trong giỏ */
export async function bundleRules(tx: Tx, bookIds: number[]): Promise<BundleRule[]> {
  if (bookIds.length < 2) return [];
  const touched = tx.select({ id: bundleBooks.bundleId }).from(bundleBooks).where(inArray(bundleBooks.bookId, bookIds));
  const rows = await tx.select({ bundle: bundles, bookId: bundleBooks.bookId }).from(bundles).innerJoin(bundleBooks, eq(bundleBooks.bundleId, bundles.id))
    .where(and(eq(bundles.active, true), inArray(bundles.id, touched))).orderBy(asc(bundles.id), asc(bundleBooks.position));
  const rules = new Map<number, BundleRule>();
  for (const { bundle, bookId } of rows) {
    const rule = rules.get(bundle.id) ?? { id: bundle.id, slug: bundle.slug, name: bundle.name, percent: bundle.percent, bookIds: [] };
    rule.bookIds.push(bookId);
    rules.set(bundle.id, rule);
  }
  return [...rules.values()].filter(rule => rule.bookIds.every(id => bookIds.includes(id)));
}

async function voucherDiscount(
  tx: Tx, code: string, lines: Quote['lines'], subtotal: number, shipping: number, customer: Customer, lock: boolean,
): Promise<number> {
  const fail = (message: string): never => { throw new UserError(message, 'voucher'); };
  const query = tx.select().from(vouchers).where(eq(vouchers.code, code));
  const [voucher] = lock ? await query.for('update') : await query;
  if (!voucher || !voucher.active || (voucher.userId && voucher.userId !== customer.userId)) return fail('Mã giảm giá không tồn tại.');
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
    : Math.min(subtotal, lines.filter(l => l.book.categoryId === voucher.categoryId).reduce((sum, l) => sum + l.price * l.quantity, 0));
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
  tx: Tx, items: CartItem[], voucherCode: string | null, customer: Customer = {}, lock = false,
): Promise<Quote> {
  const query = tx.select().from(books)
    .where(and(inArray(books.id, items.map(i => i.id)), eq(books.active, true))).orderBy(asc(books.id));
  const found = new Map((lock ? await query.for('update') : await query).map(b => [b.id, b]));
  const flash = await runningFlash(tx, [...found.keys()], lock);
  const lines = items.map(({ id, quantity }) => {
    const book = found.get(id);
    if (!book) throw new UserError('Có sách trong giỏ không còn được bán. Vui lòng xem lại giỏ hàng.');
    if (book.stock < quantity) {
      throw new UserError(book.stock ? `“${book.title}” chỉ còn ${book.stock} cuốn.` : `“${book.title}” đã hết hàng.`);
    }
    const offer = flash.get(id) ?? null;
    return { book, quantity, price: unitPrice({ price: book.price, flash: offer }, quantity), flash: flashApplies(offer, quantity) ? offer : null };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const { shippingFee, freeShippingFrom, giftFee } = await readSettings(tx as DB);
  const hits = bundleHits(lines.map(l => ({ id: l.book.id, quantity: l.quantity, price: l.price, flash: Boolean(l.flash) })), await bundleRules(tx, items.map(i => i.id)));
  const bundleDiscount = hits.reduce((sum, h) => sum + h.amount, 0);
  const goods = subtotal - bundleDiscount;
  const shipping = freeShippingFrom > 0 && goods >= freeShippingFrom ? 0 : customer.shippingFee ?? shippingFee;
  const voucher = voucherCode?.trim().toUpperCase() || null;
  const discount = voucher ? await voucherDiscount(tx, voucher, lines, goods, shipping, customer, lock) : 0;
  const gift = customer.giftWrap ? giftFee : 0;
  const waits = lines.flatMap(l => isPreorder(l.book.releaseAt) ? [l.book.releaseAt!.getTime()] : []);
  return { lines, subtotal, shipping, gift, bundles: hits, bundleDiscount, discount, total: goods + shipping + gift - discount, voucher, preorderAt: waits.length ? new Date(Math.max(...waits)) : null };
}

export type OrderInput = {
  items: CartItem[]; voucher: string | null; expectedTotal: number;
  userId: number | null; email: string; receiver: string; phone: string; address: string; note: string;
  paymentMethod: PaymentMethod; giftWrap?: boolean; giftMessage?: string;
  street?: string; ward?: string; province?: string; shippingFee?: number | null;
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
      street: input.street ?? '', ward: input.ward ?? '', province: input.province ?? '', preorderAt: quote.preorderAt,
      bundleDiscount: quote.bundleDiscount, bundleNote: quote.bundles.map(b => b.sets > 1 ? `${b.name} x${b.sets}` : b.name).join(', '),
      subtotal: quote.subtotal, shipping: quote.shipping, discount: quote.discount, total: quote.total, voucherCode: quote.voucher,
      giftWrap: Boolean(input.giftWrap), giftFee: quote.gift, giftMessage: input.giftWrap ? input.giftMessage ?? '' : '',
      expiresAt: minutes === null ? null : new Date(Date.now() + minutes * 60_000),
    }).returning();
    if (!order) throw new Error('Không tạo được đơn hàng');
    await tx.insert(orderItems).values(quote.lines.map(({ book, quantity, price, flash }) => ({
      orderId: order.id, bookId: book.id, title: book.title, slug: book.slug, image: book.image, price, quantity, cost: book.cost, flashItemId: flash?.itemId ?? null,
    })));
    for (const { book, quantity, flash } of [...quote.lines].sort((a, b) => a.book.id - b.book.id)) {
      if (flash) await tx.update(flashItems).set({ sold: sql`${flashItems.sold} + ${quantity}` }).where(eq(flashItems.id, flash.itemId));
      await moveStock(tx, { bookId: book.id, change: -quantity, kind: 'order', note: `Đơn ${order.code}` });
      await tx.update(books).set({ sold: sql`${books.sold} + ${quantity}` }).where(eq(books.id, book.id));
    }
    if (quote.voucher) await tx.update(vouchers).set({ used: sql`${vouchers.used} + 1` }).where(eq(vouchers.code, quote.voucher));
    if (input.userId) await tx.delete(cartItems).where(and(eq(cartItems.userId, input.userId), inArray(cartItems.bookId, quote.lines.map(l => l.book.id))));
    await addEvent(tx, order.id, quote.preorderAt ? `Đơn đặt trước được tạo. Sách phát hành ngày ${formatDate(quote.preorderAt)}.` : 'Đơn hàng được tạo.');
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
export async function cancelLocked(tx: Tx, order: Order, reason: string): Promise<Order> {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.bookId));
  for (const item of items) {
    await moveStock(tx, { bookId: item.bookId, change: item.quantity, kind: 'cancel', note: `Đơn ${order.code}` });
    await tx.update(books).set({ sold: sql`greatest(0, ${books.sold} - ${item.quantity})` }).where(eq(books.id, item.bookId));
    if (item.flashItemId) await tx.update(flashItems).set({ sold: sql`greatest(0, ${flashItems.sold} - ${item.quantity})` }).where(eq(flashItems.id, item.flashItemId));
  }
  if (order.voucherCode) {
    await tx.update(vouchers).set({ used: sql`greatest(0, ${vouchers.used} - 1)` }).where(eq(vouchers.code, order.voucherCode));
  }
  const [updated] = await tx.update(orders)
    .set({ status: 'cancelled', paymentStatus: order.paymentStatus === 'paid' ? 'refund_needed' : order.paymentStatus, expiresAt: null })
    .where(eq(orders.id, order.id)).returning();
  await addEvent(tx, order.id, reason);
  await notifyOrder(tx, updated!, reason);
  return updated!;
}

export const cancelByCustomer = (db: DB, orderId: number) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  if (order.status !== 'pending') throw new UserError('Đơn hàng đã được xác nhận nên không thể tự hủy. Vui lòng liên hệ nhà sách.');
  return cancelLocked(tx, order, 'Khách hàng hủy đơn.');
});

export const changeStatus = (db: DB, orderId: number, next: OrderStatus) => db.transaction(async tx => advance(tx, await lockOrder(tx, eq(orders.id, orderId)), next));

/** Chuyển trạng thái một đơn đang được khóa. Trang quản trị và tin báo của hãng vận chuyển cùng đi qua đây. */
export async function advance(tx: Tx, order: Order, next: OrderStatus): Promise<Order> {
  const orderId = order.id;
  if (!NEXT_STATUS[order.status].includes(next)) {
    throw new UserError(`Đơn đang ở trạng thái “${ORDER_STATUS[order.status]}”, không thể chuyển sang “${ORDER_STATUS[next]}”.`);
  }
  if (next === 'cancelled') return cancelLocked(tx, order, order.status === 'shipping' ? 'Giao hàng không thành công, sách đã về lại kho.' : 'Nhà sách hủy đơn.');
  if (order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid') {
    throw new UserError('Đơn trả trước cần được thanh toán trước khi xử lý.');
  }
  if (next === 'shipping') {
    const [early] = await tx.select({ title: books.title, releaseAt: books.releaseAt }).from(orderItems).innerJoin(books, eq(books.id, orderItems.bookId))
      .where(and(eq(orderItems.orderId, orderId), gt(books.releaseAt, new Date()))).limit(1);
    if (early) throw new UserError(`“${early.title}” phát hành ngày ${formatDate(early.releaseAt!)}. Nếu đã có hàng, hãy đổi ngày phát hành ở trang sửa sách.`);
  }
  const [updated] = await tx.update(orders)
    .set({ status: next, paymentStatus: next === 'completed' ? 'paid' : order.paymentStatus, completedAt: next === 'completed' ? new Date() : null }).where(eq(orders.id, orderId)).returning();
  await addEvent(tx, orderId, `Trạng thái: ${ORDER_STATUS[next]}.`);
  const stars = next === 'completed' ? await awardOrder(tx, updated!) : 0;
  await notifyOrder(tx, updated!, stars ? `Bạn được cộng ${stars} sao. Hãy đánh giá sách để nhận thêm.` : next === 'shipping' ? 'Sách đang trên đường đến bạn.' : next === 'completed' ? 'Chúc bạn đọc sách vui.' : 'Nhà sách đang chuẩn bị sách cho bạn.');
  return updated!;
}

/** Quản trị viên xác nhận đã nhận chuyển khoản, hoặc đã hoàn tiền */
export const confirmMoney = (db: DB, orderId: number) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  const paidByBank = order.paymentMethod === 'bank' && order.paymentStatus === 'unpaid' && order.status !== 'cancelled';
  if (!paidByBank && order.paymentStatus !== 'refund_needed') throw new UserError('Đơn hàng này không cần xác nhận tiền.');
  const [updated] = await tx.update(orders).set({ paymentStatus: paidByBank ? 'paid' : 'refunded', expiresAt: null })
    .where(eq(orders.id, orderId)).returning();
  const news = paidByBank ? 'Đã nhận được chuyển khoản.' : 'Đã hoàn tiền cho khách.';
  await addEvent(tx, orderId, news);
  await notifyOrder(tx, updated!, news);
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
