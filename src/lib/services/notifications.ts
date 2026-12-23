import type { Tx } from '../db';
import { notifications, type Order } from '../db/schema';
import { ORDER_STATUS } from '../order-status';

export const notify = (tx: Tx, userId: number, title: string, body: string, href: string) => tx.insert(notifications).values({ userId, title, body, href });

/** Báo cho thành viên khi đơn hàng thay đổi. Khách vãng lai chỉ nhận email. */
export async function notifyOrder(tx: Tx, order: Order, body: string) {
  if (order.userId) await notify(tx, order.userId, `Đơn ${order.code}: ${ORDER_STATUS[order.status].toLowerCase()}`, body, `/don-hang/${order.code}`);
}
