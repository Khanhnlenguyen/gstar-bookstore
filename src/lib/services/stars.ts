import { randomBytes } from 'node:crypto';
import { and, desc, eq, gte, sql, sum } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { orders, starEvents, users, vouchers, type Order } from '../db/schema';
import { UserError } from '../errors';
import { CHECKIN, REVIEW_STARS, REWARDS, tierOf } from '../tiers';
import { notify } from './notifications';

export async function starBalance(tx: Tx, userId: number): Promise<number> {
  const [row] = await tx.select({ total: sum(starEvents.amount).mapWith(Number) }).from(starEvents).where(eq(starEvents.userId, userId));
  return row?.total ?? 0;
}

/** Tiền sách đã nhận trong 12 tháng, dùng để xét hạng */
export async function yearlySpend(tx: Tx, userId: number): Promise<number> {
  const [row] = await tx.select({ total: sql<number>`coalesce(sum(${orders.subtotal} - ${orders.bundleDiscount} - ${orders.discount} - ${orders.refunded}), 0)`.mapWith(Number) }).from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, 'completed'), gte(orders.createdAt, new Date(Date.now() - 365 * 86400_000))));
  return Math.max(0, row?.total ?? 0);
}

/** Cộng sao khi đơn giao xong. Khóa chống trùng bảo đảm mỗi đơn chỉ cộng một lần. */
export async function awardOrder(tx: Tx, order: Order): Promise<number> {
  if (!order.userId) return 0;
  // Đơn này đã ở trạng thái “Đã giao”, nên trừ ra để xét hạng trước khi mua
  const paid = Math.max(0, order.subtotal - order.bundleDiscount - order.discount);
  const tier = tierOf(Math.max(0, await yearlySpend(tx, order.userId) - paid));
  const amount = Math.floor(paid / 1000 * tier.rate);
  if (amount < 1) return 0;
  const added = await tx.insert(starEvents)
    .values({ userId: order.userId, amount, kind: 'order', note: `Đơn hàng ${order.code}`, orderId: order.id, onceKey: `don-${order.id}` }).onConflictDoNothing().returning();
  return added.length ? amount : 0;
}

export async function awardReview(tx: Tx, userId: number, bookId: number, title: string): Promise<number> {
  const added = await tx.insert(starEvents)
    .values({ userId, amount: REVIEW_STARS, kind: 'review', note: `Đánh giá “${title}”`, onceKey: `danh-gia-${bookId}` }).onConflictDoNothing().returning();
  return added.length ? REVIEW_STARS : 0;
}

/** Ngày theo giờ Việt Nam, dạng 2026-12-23 */
export const vnDay = (date = new Date()) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Chuỗi ngày điểm danh liên tiếp tính đến hôm nay, hoặc đến hôm qua nếu hôm nay chưa điểm danh */
export async function checkinState(tx: Tx, userId: number, now = new Date()) {
  const rows = await tx.select({ day: starEvents.day }).from(starEvents)
    .where(and(eq(starEvents.userId, userId), eq(starEvents.kind, 'checkin'))).orderBy(desc(starEvents.day)).limit(60);
  const days = new Set(rows.map(r => r.day));
  const back = (n: number) => vnDay(new Date(now.getTime() - n * 86400_000));
  const done = days.has(back(0));
  let streak = 0;
  for (let i = done ? 0 : 1; days.has(back(i)); i++) streak++;
  const position = done ? (streak - 1) % CHECKIN.length : streak % CHECKIN.length;
  return { done, streak, position, reward: CHECKIN[position]! };
}

export async function checkIn(db: DB, userId: number, now = new Date()): Promise<number> {
  return db.transaction(async tx => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    const state = await checkinState(tx, userId, now);
    if (state.done) throw new UserError('Hôm nay bạn đã điểm danh rồi. Mai quay lại nhé.');
    await tx.insert(starEvents).values({ userId, amount: state.reward, kind: 'checkin', note: `Điểm danh ngày thứ ${state.position + 1}`, day: vnDay(now) });
    return state.reward;
  });
}

/** Đổi sao lấy mã giảm giá riêng. Khóa dòng người dùng để hai lần bấm cùng lúc không tiêu quá số sao. */
export async function redeem(db: DB, userId: number, key: string): Promise<string> {
  const reward = REWARDS.find(r => r.key === key);
  if (!reward) throw new UserError('Phần quà này không còn nữa.');
  return db.transaction(async tx => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    const balance = await starBalance(tx, userId);
    if (balance < reward.stars) throw new UserError(`Bạn cần ${reward.stars} sao, hiện có ${balance} sao.`);
    const code = `SAO${randomBytes(5).toString('hex').toUpperCase()}`;
    await tx.insert(vouchers).values({
      code, label: `${reward.label}, đổi từ ${reward.stars} sao`, kind: reward.kind, value: reward.value, minOrder: reward.minOrder, quota: 1, userId,
      endsAt: new Date(Date.now() + 30 * 86400_000),
    });
    await tx.insert(starEvents).values({ userId, amount: -reward.stars, kind: 'redeem', note: `Đổi quà: ${reward.label}` });
    await notify(tx, userId, `Bạn vừa đổi ${reward.stars} sao`, `Mã ${code}: ${reward.label}, dùng trong 30 ngày.`, '/tai-khoan/sao-thuong');
    return code;
  });
}
