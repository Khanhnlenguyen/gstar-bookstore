import { after } from 'next/server';
import { getDb } from '../db';
import { siteUrl } from '../env';
import { sendOrderMail } from '../mail';
import { settlePayment, type GatewayResult, type Settlement } from './index';

/** Ghi nhận kết quả và gửi email đúng một lần, dù kết quả đến từ IPN hay từ trình duyệt */
export async function finishPayment(provider: 'vnpay' | 'momo', result: GatewayResult): Promise<Settlement> {
  const db = await getDb();
  const settlement = await settlePayment(db, provider, result);
  if (settlement.outcome === 'paid' || settlement.outcome === 'late') {
    const { order, outcome } = settlement;
    after(() => sendOrderMail(db, order, outcome));
  }
  return settlement;
}

/** Đưa khách về trang đơn hàng sau khi rời cổng thanh toán */
export function backToOrder(settlement: Settlement | null): Response {
  const order = settlement?.order;
  const path = order ? `/don-hang/${order.code}?key=${order.accessKey}&ket-qua=${order.paymentStatus === 'unpaid' ? 'that-bai' : 'xong'}` : '/tra-cuu';
  return Response.redirect(`${siteUrl()}${path}`, 303);
}
