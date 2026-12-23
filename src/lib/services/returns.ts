import { randomBytes, randomUUID } from 'node:crypto';
import { and, asc, eq, inArray, notInArray, sum } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { orderItems, orders, returnImages, returnItems, returns, starEvents, vouchers, type Order, type ReturnRequest } from '../db/schema';
import { UserError } from '../errors';
import type { Picture } from '../image-type';
import { RETURN_DAYS, RETURN_REASON, type ReturnReason } from '../order-status';
import { money } from '../text';
import { notify } from './notifications';
import { addEvent, lockOrder } from './orders';
import { starBalance } from './stars';
import { moveStock } from './stock';

const DEAD = ['rejected', 'cancelled'] as const;

export const returnDeadline = (order: Order) => new Date((order.completedAt ?? order.createdAt).getTime() + RETURN_DAYS * 86400_000);

/** Phần tiền hàng khách thật sự đã trả, sau khi trừ combo và mã giảm giá tiền sách */
async function paidShare(tx: Tx, order: Order): Promise<{ ratio: number; shipping: number }> {
  const [voucher] = order.voucherCode ? await tx.select({ kind: vouchers.kind }).from(vouchers).where(eq(vouchers.code, order.voucherCode)) : [];
  const onShipping = voucher?.kind === 'ship' ? order.discount : 0;
  const goods = order.subtotal - order.bundleDiscount - (order.discount - onShipping);
  return { ratio: order.subtotal ? Math.max(0, goods) / order.subtotal : 0, shipping: order.shipping - onShipping };
}

/** Sách trong đơn còn trả được, kèm tiền hoàn cho mỗi cuốn */
export async function returnable(tx: Tx, order: Order) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.bookId));
  const used = await tx.select({ bookId: returnItems.bookId, quantity: sum(returnItems.quantity).mapWith(Number) }).from(returnItems).innerJoin(returns, eq(returns.id, returnItems.returnId))
    .where(and(eq(returns.orderId, order.id), notInArray(returns.status, [...DEAD]))).groupBy(returnItems.bookId);
  const { ratio, shipping } = await paidShare(tx, order);
  return { shipping, items: items.map(i => ({ ...i, left: i.quantity - (used.find(u => u.bookId === i.bookId)?.quantity ?? 0), back: Math.floor(i.price * ratio) })) };
}

export type ReturnInput = { kind: 'refund' | 'exchange'; reason: ReturnReason; detail: string; refundTo: string; items: { bookId: number; quantity: number }[]; pictures: Picture[] };

export const requestReturn = (db: DB, orderId: number, input: ReturnInput): Promise<ReturnRequest> => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  if (order.status !== 'completed') throw new UserError('Bạn có thể yêu cầu đổi trả sau khi đã nhận sách.');
  if (returnDeadline(order) < new Date()) throw new UserError(`Đã quá ${RETURN_DAYS} ngày kể từ khi nhận sách.`);
  if (!input.items.length) throw new UserError('Vui lòng chọn ít nhất một cuốn sách.');
  if (input.reason !== 'doi-y' && !input.pictures.length) throw new UserError('Vui lòng gửi ít nhất một ảnh chụp cuốn sách.', 'pictures');
  if (input.kind === 'refund' && !input.refundTo) throw new UserError('Vui lòng nhập tài khoản nhận tiền hoàn.', 'refundTo');
  const { items, shipping } = await returnable(tx, order);
  const lines = input.items.map(({ bookId, quantity }) => {
    const item = items.find(i => i.bookId === bookId);
    if (!item || quantity < 1 || quantity > item.left) throw new UserError(item ? `“${item.title}” chỉ còn ${item.left} cuốn có thể đổi trả.` : 'Sách không nằm trong đơn hàng này.');
    return { bookId, quantity, amount: item.back * quantity };
  });
  // Lỗi của nhà sách và trả cả đơn thì hoàn luôn phí giao hàng
  const everything = items.every(i => (lines.find(l => l.bookId === i.bookId)?.quantity ?? 0) === i.quantity);
  const refundAmount = input.kind === 'exchange' ? 0
    : Math.min(order.total - order.refunded, lines.reduce((s, l) => s + l.amount, 0) + (everything && input.reason !== 'doi-y' ? shipping : 0));
  const [row] = await tx.insert(returns).values({
    code: `DT${randomBytes(4).toString('hex').toUpperCase()}`, orderId, kind: input.kind, reason: input.reason, detail: input.detail, refundAmount, refundTo: input.kind === 'refund' ? input.refundTo : '',
  }).returning();
  await tx.insert(returnItems).values(lines.map(l => ({ ...l, returnId: row!.id })));
  if (input.pictures.length) await tx.insert(returnImages).values(input.pictures.map(p => ({ ...p, id: randomUUID(), returnId: row!.id })));
  await addEvent(tx, orderId, `Khách yêu cầu ${input.kind === 'refund' ? 'trả hàng hoàn tiền' : 'đổi sách'}: ${RETURN_REASON[input.reason].toLowerCase()} (${row!.code}).`);
  return row!;
});

async function lockReturn(tx: Tx, id: number, from: ReturnRequest['status'][]): Promise<{ row: ReturnRequest; order: Order }> {
  const [peek] = await tx.select({ orderId: returns.orderId }).from(returns).where(eq(returns.id, id));
  if (!peek) throw new UserError('Không tìm thấy yêu cầu đổi trả.');
  const order = await lockOrder(tx, eq(orders.id, peek.orderId));
  const [row] = await tx.select().from(returns).where(eq(returns.id, id)).for('update');
  if (!row || !from.includes(row.status)) throw new UserError('Yêu cầu này đã được xử lý. Vui lòng tải lại trang.');
  return { row, order };
}

async function move(tx: Tx, order: Order, row: ReturnRequest, set: Partial<typeof returns.$inferInsert>, news: string): Promise<{ row: ReturnRequest; order: Order; news: string }> {
  const [updated] = await tx.update(returns).set({ ...set, updatedAt: new Date() }).where(eq(returns.id, row.id)).returning();
  await addEvent(tx, order.id, `${row.code}: ${news}`);
  if (order.userId) await notify(tx, order.userId, `Đổi trả ${row.code}`, news, `/don-hang/${order.code}`);
  return { row: updated!, order, news };
}

export const decideReturn = (db: DB, id: number, accept: boolean, reply: string) => db.transaction(async tx => {
  const { row, order } = await lockReturn(tx, id, ['requested']);
  if (!accept && !reply) throw new UserError('Vui lòng cho khách biết lý do từ chối.', 'reply');
  return move(tx, order, row, { status: accept ? 'approved' : 'rejected', reply, ...(accept ? {} : { refundTo: '' }) },
    accept ? `Nhà sách đã đồng ý. ${reply || 'Bạn hãy gửi sách về theo hướng dẫn.'}` : `Nhà sách chưa thể nhận đổi trả. ${reply}`);
});

export const receiveReturn = (db: DB, id: number, restock: boolean, userId: number) => db.transaction(async tx => {
  const { row, order } = await lockReturn(tx, id, ['approved']);
  if (restock) for (const item of await tx.select().from(returnItems).where(eq(returnItems.returnId, id)).orderBy(asc(returnItems.bookId))) {
    await moveStock(tx, { bookId: item.bookId, change: item.quantity, kind: 'return', note: `${row.code}, đơn ${order.code}`, userId });
  }
  return move(tx, order, row, { status: 'received' }, row.kind === 'refund' ? 'Nhà sách đã nhận lại sách và sẽ hoàn tiền cho bạn.' : 'Nhà sách đã nhận lại sách và sẽ gửi cuốn khác cho bạn.');
});

/** Kết thúc: ghi số tiền đã hoàn và trừ lại sao, hoặc xuất kho cuốn sách thay thế */
export const finishReturn = (db: DB, id: number, amount: number, userId: number) => db.transaction(async tx => {
  const { row, order } = await lockReturn(tx, id, ['received']);
  if (row.kind === 'exchange') {
    for (const item of await tx.select().from(returnItems).where(eq(returnItems.returnId, id)).orderBy(asc(returnItems.bookId))) {
      await moveStock(tx, { bookId: item.bookId, change: -item.quantity, kind: 'exchange', note: `${row.code}, đơn ${order.code}`, userId });
    }
    return move(tx, order, row, { status: 'done' }, 'Cuốn sách thay thế đã được gửi đi.');
  }
  const max = order.total - order.refunded;
  if (amount < 0 || amount > max) throw new UserError(`Số tiền hoàn từ 0₫ đến ${money(max)}.`, 'amount');
  const refunded = order.refunded + amount;
  await tx.update(orders).set({ refunded, ...(refunded >= order.total ? { paymentStatus: 'refunded' as const } : {}) }).where(eq(orders.id, order.id));
  if (order.userId) {
    const stars = Math.min(Math.floor(amount / 1000), Math.max(0, await starBalance(tx, order.userId)));
    if (stars) await tx.insert(starEvents).values({ userId: order.userId, amount: -stars, kind: 'order', note: `Trả hàng ${row.code}`, orderId: order.id, onceKey: `tra-${row.id}` }).onConflictDoNothing();
  }
  return move(tx, order, row, { status: 'done', refundAmount: amount, refundTo: '' }, `Nhà sách đã hoàn ${money(amount)}.`);
});

export const withdrawReturn = (db: DB, orderId: number, id: number) => db.transaction(async tx => {
  const { row, order } = await lockReturn(tx, id, ['requested', 'approved']);
  if (order.id !== orderId) throw new UserError('Không tìm thấy yêu cầu đổi trả.');
  return move(tx, order, row, { status: 'cancelled', refundTo: '' }, 'Bạn đã rút yêu cầu đổi trả.');
});

/** Các yêu cầu đổi trả của một đơn, kèm sách và mã ảnh */
export async function returnsOf(tx: Tx, orderIds: number[]) {
  if (!orderIds.length) return [];
  const rows = await tx.select().from(returns).where(inArray(returns.orderId, orderIds)).orderBy(asc(returns.id));
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const [items, pictures] = await Promise.all([
    tx.select({ item: returnItems, title: orderItems.title, image: orderItems.image }).from(returnItems).innerJoin(returns, eq(returns.id, returnItems.returnId))
      .innerJoin(orderItems, and(eq(orderItems.orderId, returns.orderId), eq(orderItems.bookId, returnItems.bookId))).where(inArray(returnItems.returnId, ids)),
    tx.select({ id: returnImages.id, returnId: returnImages.returnId }).from(returnImages).where(inArray(returnImages.returnId, ids)),
  ]);
  return rows.map(r => ({ ...r, items: items.filter(i => i.item.returnId === r.id).map(i => ({ ...i.item, title: i.title, image: i.image })), pictures: pictures.filter(p => p.returnId === r.id).map(p => p.id) }));
}
export type ReturnView = Awaited<ReturnType<typeof returnsOf>>[number];
