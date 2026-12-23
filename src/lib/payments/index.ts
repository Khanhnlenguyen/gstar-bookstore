import { eq } from 'drizzle-orm';
import type { DB } from '../db';
import { orders, payments, type Order } from '../db/schema';
import { bankConfig, momoConfig, siteUrl, vnpayConfig } from '../env';
import { UserError } from '../errors';
import { PAYMENT_METHOD, type PaymentMethod } from '../order-status';
import { addEvent, lockOrder } from '../services/orders';
import { notifyOrder } from '../services/notifications';
import { createMomoPayment, MOMO_MAX, MOMO_MIN } from './momo';
import { vnpayPaymentUrl } from './vnpay';

export function availableMethods(): { id: PaymentMethod; sandbox: boolean }[] {
  const vnpay = vnpayConfig();
  const momo = momoConfig();
  return [
    { id: 'cod' as const, sandbox: false },
    ...(vnpay ? [{ id: 'vnpay' as const, sandbox: vnpay.sandbox }] : []),
    ...(momo ? [{ id: 'momo' as const, sandbox: momo.sandbox }] : []),
    ...(bankConfig() ? [{ id: 'bank' as const, sandbox: false }] : []),
  ];
}

/** Tạo giao dịch ở cổng thanh toán và trả về địa chỉ để chuyển khách sang trang trả tiền */
export async function startPayment(db: DB, orderId: number, ip: string): Promise<string> {
  const now = new Date();
  const { order, payment } = await db.transaction(async tx => {
    const order = await lockOrder(tx, eq(orders.id, orderId));
    if (order.paymentMethod !== 'vnpay' && order.paymentMethod !== 'momo') throw new UserError('Đơn hàng này không thanh toán trực tuyến.');
    if (order.status === 'cancelled') throw new UserError('Đơn hàng đã hủy hoặc quá hạn. Vui lòng đặt đơn mới.');
    if (order.paymentStatus !== 'unpaid') throw new UserError('Đơn hàng đã được thanh toán.');
    if (!order.expiresAt || order.expiresAt.getTime() - now.getTime() < 60_000) {
      throw new UserError('Đơn hàng đã quá hạn thanh toán. Vui lòng đặt lại đơn mới.');
    }
    if (order.paymentMethod === 'momo' && (order.total < MOMO_MIN || order.total > MOMO_MAX)) {
      throw new UserError('MoMo chỉ nhận giao dịch từ 1.000₫ đến 50.000.000₫.');
    }
    const txnRef = `${order.code}T${now.getTime().toString(36).toUpperCase()}`;
    const [payment] = await tx.insert(payments).values({ orderId, provider: order.paymentMethod, txnRef, amount: order.total }).returning();
    return { order, payment: payment! };
  });

  // Hạn ở cổng thanh toán không vượt quá hạn của đơn, để tránh trả tiền cho đơn đã hủy
  const expiresAt = new Date(Math.min(order.expiresAt!.getTime(), now.getTime() + 15 * 60_000));
  const base = siteUrl();
  const orderInfo = `Thanh toan don hang ${order.code}`;
  if (payment.provider === 'vnpay') {
    const config = vnpayConfig();
    if (!config) throw new UserError('Cổng VNPay đang tạm ngưng.');
    return vnpayPaymentUrl(config, { txnRef: payment.txnRef, amount: payment.amount, orderInfo, returnUrl: `${base}/api/vnpay/return`, ip, createdAt: now, expiresAt });
  }
  const config = momoConfig();
  if (!config) throw new UserError('Cổng MoMo đang tạm ngưng.');
  return createMomoPayment(config, {
    txnRef: payment.txnRef, amount: payment.amount, orderInfo, redirectUrl: `${base}/api/momo/return`, ipnUrl: `${base}/api/momo/ipn`,
    expireMinutes: Math.max(1, Math.floor((expiresAt.getTime() - now.getTime()) / 60_000)),
  });
}

export type GatewayResult = { txnRef: string; amount: number; success: boolean; providerTxn: string; raw: Record<string, string> };
export type Settlement =
  | { outcome: 'not_found' | 'wrong_amount'; order: null }
  | { outcome: 'already' | 'failed' | 'paid' | 'late'; order: Order };

/**
 * Ghi nhận kết quả đã qua kiểm tra chữ ký. Gọi bao nhiêu lần cũng chỉ có tác dụng một lần,
 * vì cổng thanh toán gửi kết quả qua cả IPN lẫn trình duyệt của khách.
 */
export const settlePayment = (db: DB, provider: 'vnpay' | 'momo', result: GatewayResult): Promise<Settlement> => db.transaction(async tx => {
  const [payment] = await tx.select().from(payments).where(eq(payments.txnRef, result.txnRef)).for('update');
  if (!payment || payment.provider !== provider) return { outcome: 'not_found', order: null };
  if (payment.amount !== result.amount) return { outcome: 'wrong_amount', order: null };
  const order = await lockOrder(tx, eq(orders.id, payment.orderId));
  if (payment.status !== 'pending') return { outcome: 'already', order };

  await tx.update(payments).set({ status: result.success ? 'success' : 'failed', providerTxn: result.providerTxn, raw: result.raw, updatedAt: new Date() })
    .where(eq(payments.id, payment.id));
  const name = PAYMENT_METHOD[provider];
  if (!result.success) {
    await addEvent(tx, order.id, `Thanh toán qua ${name} không thành công.`);
    return { outcome: 'failed', order };
  }
  // Tiền về sau khi đơn đã hủy, hoặc khách trả hai lần: giữ lại dấu vết để hoàn tiền
  if (order.status === 'cancelled' || order.paymentStatus !== 'unpaid') {
    const [late] = await tx.update(orders).set({ paymentStatus: order.status === 'cancelled' ? 'refund_needed' : order.paymentStatus })
      .where(eq(orders.id, order.id)).returning();
    await addEvent(tx, order.id, `Nhận thêm một khoản thanh toán ${name} (mã ${result.providerTxn}), cần hoàn lại cho khách.`);
    return { outcome: 'late', order: late! };
  }
  const [paid] = await tx.update(orders).set({ paymentStatus: 'paid', expiresAt: null }).where(eq(orders.id, order.id)).returning();
  await addEvent(tx, order.id, `Đã thanh toán qua ${name}, mã giao dịch ${result.providerTxn}.`);
  await notifyOrder(tx, paid!, `Nhà sách đã nhận được tiền qua ${name}.`);
  return { outcome: 'paid', order: paid! };
});
