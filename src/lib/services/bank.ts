import { and, eq, inArray, sum } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { bankTransactions, orders, type BankTransaction, type Order } from '../db/schema';
import { UserError } from '../errors';
import { money } from '../text';
import { notifyOrder } from './notifications';
import { addEvent, lockOrder } from './orders';

export type Transfer = { providerId: string; bank: string; amount: number; content: string; reference: string; paidAt: Date };
export const OUTCOME: Record<BankTransaction['outcome'], string> = {
  paid: 'Khớp đơn', partial: 'Chuyển thiếu', extra: 'Chuyển thừa', late: 'Đơn đã hủy, cần hoàn', unknown: 'Chưa rõ đơn nào', ignored: 'Đã bỏ qua',
};

/** Ngân hàng hay bỏ dấu cách hoặc thêm chữ vào nội dung, nên tìm mã đơn ở bất kỳ đâu trong chuỗi */
export const codesIn = (content: string): string[] =>
  [...new Set([...content.toUpperCase().replace(/[^A-Z0-9]/g, '').matchAll(/GS\d{6}[2-9A-HJ-NP-Z]{4}/g)].map(m => m[0]))];

/** Đối chiếu số tiền đã nhận với đơn. Chuyển thiếu rồi chuyển bù vẫn được cộng dồn. */
async function match(tx: Tx, order: Order, transfer: { amount: number }): Promise<{ outcome: BankTransaction['outcome']; order: Order }> {
  if (order.status === 'cancelled') {
    const [late] = await tx.update(orders).set({ paymentStatus: 'refund_needed' }).where(eq(orders.id, order.id)).returning();
    await addEvent(tx, order.id, `Nhận ${money(transfer.amount)} chuyển khoản sau khi đơn đã hủy, cần hoàn lại cho khách.`);
    return { outcome: 'late', order: late! };
  }
  if (order.paymentStatus !== 'unpaid') {
    await addEvent(tx, order.id, `Nhận thêm ${money(transfer.amount)} chuyển khoản, cần hoàn lại cho khách.`);
    return { outcome: 'extra', order };
  }
  const [before] = await tx.select({ total: sum(bankTransactions.amount).mapWith(Number) }).from(bankTransactions).where(and(eq(bankTransactions.orderId, order.id), inArray(bankTransactions.outcome, ['partial'])));
  const received = (before?.total ?? 0) + transfer.amount;
  if (received < order.total) {
    await addEvent(tx, order.id, `Đã nhận ${money(received)} chuyển khoản, còn thiếu ${money(order.total - received)}.`);
    await notifyOrder(tx, order, `Nhà sách đã nhận ${money(received)}, còn thiếu ${money(order.total - received)}.`);
    return { outcome: 'partial', order };
  }
  const [paid] = await tx.update(orders).set({ paymentStatus: 'paid', expiresAt: null }).where(eq(orders.id, order.id)).returning();
  const over = received - order.total;
  await addEvent(tx, order.id, over ? `Đã nhận đủ tiền chuyển khoản, dư ${money(over)} cần hoàn lại cho khách.` : 'Đã nhận đủ tiền chuyển khoản.');
  await notifyOrder(tx, paid!, 'Nhà sách đã nhận được tiền chuyển khoản của bạn.');
  return { outcome: over ? 'extra' : 'paid', order: paid! };
}

/** Ghi nhận một khoản tiền vào. Dịch vụ đối soát có thể báo lại nhiều lần, mỗi giao dịch chỉ xử lý một lần. */
export const receiveTransfer = (db: DB, transfer: Transfer): Promise<{ outcome: BankTransaction['outcome'] | 'repeat'; order: Order | null; justPaid: boolean }> => db.transaction(async tx => {
  const [row] = await tx.insert(bankTransactions).values({ ...transfer, outcome: 'unknown' }).onConflictDoNothing({ target: bankTransactions.providerId }).returning();
  if (!row) return { outcome: 'repeat', order: null, justPaid: false };
  const codes = codesIn(transfer.content);
  if (codes.length !== 1) return { outcome: 'unknown', order: null, justPaid: false };
  const [found] = await tx.select().from(orders).where(eq(orders.code, codes[0]!)).for('update');
  if (!found) return { outcome: 'unknown', order: null, justPaid: false };
  const { outcome, order } = await match(tx, found, transfer);
  await tx.update(bankTransactions).set({ outcome, orderId: order.id }).where(eq(bankTransactions.id, row.id));
  return { outcome, order, justPaid: found.paymentStatus === 'unpaid' && order.paymentStatus === 'paid' };
});

/** Quản trị viên gắn khoản tiền ghi sai nội dung vào đúng đơn */
export const assignTransfer = (db: DB, id: number, code: string): Promise<{ order: Order; justPaid: boolean }> => db.transaction(async tx => {
  const [row] = await tx.select().from(bankTransactions).where(eq(bankTransactions.id, id)).for('update');
  if (!row || row.outcome !== 'unknown') throw new UserError('Giao dịch này đã được xử lý.');
  const [target] = await tx.select({ id: orders.id }).from(orders).where(eq(orders.code, code.trim().toUpperCase()));
  if (!target) throw new UserError('Không có đơn hàng nào mang mã này.', 'code');
  const found = await lockOrder(tx, eq(orders.id, target.id));
  const { outcome, order } = await match(tx, found, row);
  await tx.update(bankTransactions).set({ outcome, orderId: order.id }).where(eq(bankTransactions.id, id));
  return { order, justPaid: found.paymentStatus === 'unpaid' && order.paymentStatus === 'paid' };
});

export async function ignoreTransfer(db: DB, id: number): Promise<void> {
  const rows = await db.update(bankTransactions).set({ outcome: 'ignored' }).where(and(eq(bankTransactions.id, id), eq(bankTransactions.outcome, 'unknown'))).returning();
  if (!rows.length) throw new UserError('Giao dịch này đã được xử lý.');
}
