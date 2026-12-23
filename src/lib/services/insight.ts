import { createHash } from 'node:crypto';
import { and, asc, count, desc, eq, gte, lt, lte, sql, sum } from 'drizzle-orm';
import type { DB } from '../db';
import { auditLogs, bookViews, books, categories, errorLogs, orderItems, orders, pageViews, searchTerms, users, visitors } from '../db/schema';
import { fold } from '../text';
import { vnDay } from './stars';

/** Gộp các đường dẫn có mã riêng để không lưu thứ gì gắn với một người */
export function cleanPath(path: string): string | null {
  const bare = path.split(/[?#]/)[0]!.slice(0, 200);
  if (!/^\/[\w\-/%.]*$/.test(bare) || /^\/(admin|api|cai-dat)/.test(bare)) return null;
  return bare.replace(/^\/don-hang\/.*/, '/don-hang').replace(/^\/tai-khoan\/.*/, '/tai-khoan');
}

/** Đếm lượt xem. Mã băm khách có thêm ngày nên hôm sau cùng một người thành mã khác. */
export async function countView(db: DB, path: string, ip: string, agent: string, now = new Date()): Promise<void> {
  const clean = cleanPath(path);
  if (!clean || /bot|crawl|spider|preview|headless/i.test(agent)) return;
  const day = vnDay(now);
  const hash = createHash('sha256').update(`${day}|${process.env.DATABASE_URL ?? 'gstar'}|${ip}|${agent}`).digest('hex').slice(0, 32);
  await db.insert(pageViews).values({ day, path: clean, views: 1 }).onConflictDoUpdate({ target: [pageViews.day, pageViews.path], set: { views: sql`${pageViews.views} + 1` } });
  await db.insert(visitors).values({ day, hash }).onConflictDoNothing();
}

export async function countSearch(db: DB, q: string, results: number): Promise<void> {
  const term = fold(q).slice(0, 60);
  if (term.length < 2) return;
  await db.insert(searchTerms).values({ day: vnDay(), term, times: 1, results })
    .onConflictDoUpdate({ target: [searchTerms.day, searchTerms.term], set: { times: sql`${searchTerms.times} + 1`, results } });
}

export const rememberView = (db: DB, userId: number, bookId: number) => db.insert(bookViews).values({ userId, bookId })
  .onConflictDoUpdate({ target: [bookViews.userId, bookViews.bookId], set: { times: sql`${bookViews.times} + 1`, lastAt: new Date() } });

/** Gộp lỗi giống nhau thành một dòng có số lần gặp. Hàm này không bao giờ ném lỗi. */
export async function logError(db: DB, side: 'server' | 'browser', error: { message: string; stack?: string; path?: string }): Promise<void> {
  const message = error.message.slice(0, 500) || 'Không có nội dung';
  const stack = (error.stack ?? '').slice(0, 4000);
  const key = createHash('sha256').update(`${side}|${message.replace(/\d+/g, '0')}|${stack.split('\n')[1]?.trim() ?? ''}`).digest('hex').slice(0, 40);
  await db.insert(errorLogs).values({ key, side, message, stack, path: (error.path ?? '').split('?')[0]!.slice(0, 200) })
    .onConflictDoUpdate({ target: errorLogs.key, set: { times: sql`${errorLogs.times} + 1`, lastAt: new Date(), resolved: false } }).catch(cause => console.error('Không ghi được lỗi:', cause));
}

export const audit = (db: DB, me: { id: number; name: string }, action: string, detail: string, ip: string) =>
  db.insert(auditLogs).values({ userId: me.id, userName: me.name, action, detail: detail.slice(0, 400), ip });

/** Dọn dữ liệu theo dõi cũ, chạy mỗi ngày */
export async function forgetOldTracks(db: DB, now = Date.now()): Promise<void> {
  const before = (days: number) => new Date(now - days * 86400_000);
  await db.delete(visitors).where(lt(visitors.day, vnDay(before(400))));
  await db.delete(pageViews).where(lt(pageViews.day, vnDay(before(400))));
  await db.delete(searchTerms).where(lt(searchTerms.day, vnDay(before(180))));
  await db.delete(errorLogs).where(lt(errorLogs.lastAt, before(90)));
  await db.delete(auditLogs).where(lt(auditLogs.createdAt, before(365)));
}

const soldDay = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`;

/** Báo cáo kinh doanh trong N ngày gần nhất. Chỉ tính đơn đã nhận tiền và không bị hủy, đã trừ tiền hoàn. */
export async function salesReport(db: DB, days: number, now = new Date()) {
  const from = new Date(`${vnDay(new Date(now.getTime() - (days - 1) * 86400_000))}T00:00:00+07:00`);
  const previous = new Date(from.getTime() - days * 86400_000);
  const good = (start: Date, end?: Date) => and(sql`${orders.paymentStatus} in ('paid', 'refunded')`, sql`${orders.status} <> 'cancelled'`, gte(orders.createdAt, start), end ? lt(orders.createdAt, end) : undefined);
  const revenue = sql<number>`coalesce(sum(${orders.total} - ${orders.refunded}), 0)`.mapWith(Number);
  const sold = sql<number>`coalesce(sum(${orderItems.quantity} * ${orderItems.cost}), 0)`.mapWith(Number);
  const [byDay, [now_], [before], costs, [costBefore], byCategory, topBooks, methods, [people], traffic, topPages, searches, [statuses]] = await Promise.all([
    db.select({ day: soldDay, revenue, orders: count() }).from(orders).where(good(from)).groupBy(soldDay),
    db.select({ revenue, orders: count(), shipping: sql<number>`coalesce(sum(${orders.shipping}), 0)`.mapWith(Number), refunded: sql<number>`coalesce(sum(${orders.refunded}), 0)`.mapWith(Number), discounts: sql<number>`coalesce(sum(${orders.discount} + ${orders.bundleDiscount}), 0)`.mapWith(Number) }).from(orders).where(good(from)),
    db.select({ revenue, orders: count() }).from(orders).where(good(previous, from)),
    db.select({ day: soldDay, cost: sold, missing: sql<number>`count(*) filter (where ${orderItems.cost} = 0)`.mapWith(Number) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(good(from)).groupBy(soldDay),
    db.select({ cost: sold }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(good(previous, from)),
    db.select({ name: categories.name, revenue: sql<number>`sum(${orderItems.price} * ${orderItems.quantity})`.mapWith(Number), quantity: sum(orderItems.quantity).mapWith(Number) }).from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId)).innerJoin(books, eq(books.id, orderItems.bookId)).innerJoin(categories, eq(categories.id, books.categoryId)).where(good(from)).groupBy(categories.id).orderBy(desc(sql`2`)),
    db.select({ id: books.id, title: books.title, image: books.image, quantity: sum(orderItems.quantity).mapWith(Number), revenue: sql<number>`sum(${orderItems.price} * ${orderItems.quantity})`.mapWith(Number), profit: sql<number>`sum((${orderItems.price} - ${orderItems.cost}) * ${orderItems.quantity}) filter (where ${orderItems.cost} > 0)`.mapWith(Number) }).from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId)).innerJoin(books, eq(books.id, orderItems.bookId)).where(good(from)).groupBy(books.id).orderBy(desc(sql`4`), asc(books.id)).limit(10),
    db.select({ method: orders.paymentMethod, orders: count(), revenue }).from(orders).where(good(from)).groupBy(orders.paymentMethod).orderBy(desc(count())),
    db.select({ total: count() }).from(users).where(and(eq(users.role, 'customer'), gte(users.createdAt, from))),
    db.select({ day: visitors.day, visitors: count() }).from(visitors).where(gte(visitors.day, vnDay(from))).groupBy(visitors.day),
    db.select({ path: pageViews.path, views: sum(pageViews.views).mapWith(Number) }).from(pageViews).where(gte(pageViews.day, vnDay(from))).groupBy(pageViews.path).orderBy(desc(sql`2`)).limit(10),
    db.select({ term: searchTerms.term, times: sum(searchTerms.times).mapWith(Number), results: sql<number>`(array_agg(${searchTerms.results} order by ${searchTerms.day} desc))[1]`.mapWith(Number) }).from(searchTerms).where(gte(searchTerms.day, vnDay(from))).groupBy(searchTerms.term).orderBy(desc(sql`2`), asc(searchTerms.term)).limit(12),
    db.select({ placed: count(), cancelled: sql<number>`count(*) filter (where ${orders.status} = 'cancelled')`.mapWith(Number) }).from(orders).where(and(gte(orders.createdAt, from), lte(orders.createdAt, now))),
  ]);
  const list = Array.from({ length: days }, (_, i) => {
    const day = vnDay(new Date(from.getTime() + i * 86400_000));
    const sales = byDay.find(d => d.day === day);
    const cost = costs.find(d => d.day === day)?.cost ?? 0;
    return { day, revenue: sales?.revenue ?? 0, orders: sales?.orders ?? 0, profit: (sales?.revenue ?? 0) - cost, visitors: traffic.find(t => t.day === day)?.visitors ?? 0 };
  });
  const cost = costs.reduce((s, c) => s + c.cost, 0);
  const total = { revenue: 0, orders: 0, shipping: 0, refunded: 0, discounts: 0, ...now_ };
  const visits = list.reduce((s, d) => s + d.visitors, 0);
  return {
    days: list, total: { ...total, cost, profit: total.revenue - cost, average: total.orders ? Math.round(total.revenue / total.orders) : 0, visits, conversion: visits ? (statuses?.placed ?? 0) / visits : 0 },
    before: { revenue: before?.revenue ?? 0, orders: before?.orders ?? 0, profit: (before?.revenue ?? 0) - (costBefore?.cost ?? 0) },
    missingCost: costs.reduce((s, c) => s + c.missing, 0), byCategory, topBooks, methods, topPages, searches, newCustomers: people?.total ?? 0, placed: statuses?.placed ?? 0, cancelled: statuses?.cancelled ?? 0,
  };
}
export type SalesReport = Awaited<ReturnType<typeof salesReport>>;
