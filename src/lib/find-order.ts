import { eq } from 'drizzle-orm';
import { getUser } from './auth';
import { safeEqual } from './crypto';
import { getDb } from './db';
import { can } from './permissions';
import { orders } from './db/schema';

/** Người mở đơn phải là chủ đơn, hoặc có khóa trong liên kết của email */
export async function findOrder(code: string, key?: string) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.code, code.slice(0, 20).toUpperCase()));
  if (!order) return null;
  if (key && safeEqual(key, order.accessKey)) return order;
  const user = await getUser();
  return user && (order.userId === user.id || can(user, 'don-hang')) ? order : null;
}
