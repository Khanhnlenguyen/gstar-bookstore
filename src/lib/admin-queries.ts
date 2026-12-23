import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql, sum } from 'drizzle-orm';
import { getDb } from './db';
import { books, categories, collectionBooks, collections, emails, flashItems, flashSales, messages, orderItems, orders, posts, reviews, starEvents, users, vouchers } from './db/schema';
import type { OrderStatus } from './order-status';
import { fold } from './text';

const PER_PAGE = 20;
const escapeLike = (value: string) => value.replace(/[\\%_]/g, c => `\\${c}`);

/** Các đơn được tính doanh thu: đã trả tiền và không bị hủy */
const earned = and(eq(orders.paymentStatus, 'paid'), inArray(orders.status, ['pending', 'confirmed', 'shipping', 'completed']));

export async function dashboard() {
  const db = await getDb();
  const day = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`;
  const since = new Date(Date.now() - 29 * 86400_000);
  const [byDay, byStatus, [totals], [customers], [unread], [refunds], best, low] = await Promise.all([
    db.select({ day, revenue: sum(orders.total).mapWith(Number), orders: count() }).from(orders).where(and(earned, gte(orders.createdAt, since))).groupBy(day),
    db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status),
    db.select({ revenue: sum(orders.total).mapWith(Number), orders: count() }).from(orders).where(earned),
    db.select({ total: count() }).from(users).where(eq(users.role, 'customer')),
    db.select({ total: count() }).from(messages).where(sql`${messages.repliedAt} is null`),
    db.select({ total: count() }).from(orders).where(eq(orders.paymentStatus, 'refund_needed')),
    db.select({ id: books.id, title: books.title, sold: books.sold, image: books.image }).from(books).where(sql`${books.sold} > 0`).orderBy(desc(books.sold)).limit(6),
    db.select({ id: books.id, title: books.title, stock: books.stock, image: books.image }).from(books).where(and(eq(books.active, true), lte(books.stock, 5))).orderBy(asc(books.stock)).limit(6),
  ]);
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(Date.now() - (29 - i) * 86400_000 + 7 * 3600_000).toISOString().slice(0, 10);
    return { date, revenue: byDay.find(d => d.day === date)?.revenue ?? 0 };
  });
  const status = Object.fromEntries(byStatus.map(s => [s.status, s.total])) as Partial<Record<OrderStatus, number>>;
  return {
    days, status, best, low, revenue: totals?.revenue ?? 0, paidOrders: totals?.orders ?? 0, customers: customers?.total ?? 0,
    unread: unread?.total ?? 0, refunds: refunds?.total ?? 0,
  };
}

export async function listOrders(filter: { status?: OrderStatus | 'refund'; q?: string; page?: number; limit?: number }) {
  const db = await getDb();
  const q = filter.q?.trim();
  const where = and(
    filter.status === 'refund' ? eq(orders.paymentStatus, 'refund_needed') : filter.status ? eq(orders.status, filter.status) : undefined,
    q ? or(...[orders.code, orders.email, orders.phone, orders.receiver].map(c => ilike(c, `%${escapeLike(q)}%`))) : undefined,
  );
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(orders).where(where);
  const limit = filter.limit ?? PER_PAGE;
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, filter.page ?? 1), pages);
  const items = await db.select().from(orders).where(where).orderBy(desc(orders.id)).limit(limit).offset((page - 1) * limit);
  return { items, total, page, pages };
}

export async function listBooks(filter: { q?: string; page?: number }) {
  const db = await getDb();
  const q = fold(filter.q ?? '');
  const where = q ? sql`${books.searchText} like ${`%${escapeLike(q)}%`}` : undefined;
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(books).where(where);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, filter.page ?? 1), pages);
  const items = await db.select({ book: books, category: categories.name }).from(books).innerJoin(categories, eq(categories.id, books.categoryId))
    .where(where).orderBy(desc(books.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE);
  return { items, total, page, pages };
}

export async function listUsers(filter: { q?: string; page?: number }) {
  const db = await getDb();
  const q = filter.q?.trim();
  const where = q ? or(...[users.name, users.email, users.phone].map(c => ilike(c, `%${escapeLike(q)}%`))) : undefined;
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(users).where(where);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, filter.page ?? 1), pages);
  const items = await db.select({
    id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role, locked: users.locked, verified: sql<boolean>`${users.emailVerifiedAt} is not null`,
    createdAt: users.createdAt, orders: count(orders.id), spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'completed'), 0)`.mapWith(Number),
  }).from(users).leftJoin(orders, eq(orders.userId, users.id)).where(where).groupBy(users.id).orderBy(desc(users.id)).limit(PER_PAGE).offset((page - 1) * PER_PAGE);
  return { items, total, page, pages };
}

export const listVouchers = async () => (await getDb()).select().from(vouchers).where(sql`${vouchers.userId} is null`).orderBy(desc(vouchers.active), asc(vouchers.code));
export const listMessages = async () => (await getDb()).select().from(messages).orderBy(sql`${messages.repliedAt} is not null`, desc(messages.id)).limit(200);
export const listEmails = async () => (await getDb()).select().from(emails).orderBy(desc(emails.id)).limit(100);
export const listReviews = async () => (await getDb())
  .select({ review: reviews, name: users.name, title: books.title, slug: books.slug }).from(reviews)
  .innerJoin(users, eq(users.id, reviews.userId)).innerJoin(books, eq(books.id, reviews.bookId)).orderBy(desc(reviews.id)).limit(200);
export const itemsOf = async (orderId: number) => (await getDb()).select().from(orderItems).where(eq(orderItems.orderId, orderId));

/** Số việc cần xử lý, hiện trên menu */
export async function pendingWork() {
  const db = await getDb();
  const [[pending], [unread]] = await Promise.all([
    db.select({ total: count() }).from(orders).where(eq(orders.status, 'pending')),
    db.select({ total: count() }).from(messages).where(sql`${messages.repliedAt} is null`),
  ]);
  return { pending: pending?.total ?? 0, unread: unread?.total ?? 0 };
}

export async function listFlashSales() {
  const db = await getDb();
  const [sales, items] = await Promise.all([
    db.select().from(flashSales).orderBy(desc(flashSales.endsAt)).limit(50),
    db.select({ item: flashItems, title: books.title, image: books.image, price: books.price, stock: books.stock }).from(flashItems).innerJoin(books, eq(books.id, flashItems.bookId)).orderBy(asc(flashItems.id)),
  ]);
  return sales.map(sale => ({ sale, items: items.filter(i => i.item.saleId === sale.id) }));
}

export async function listCollections() {
  const db = await getDb();
  const [list, links] = await Promise.all([db.select().from(collections).orderBy(asc(collections.position), asc(collections.id)), db.select().from(collectionBooks).orderBy(asc(collectionBooks.position))]);
  return list.map(c => ({ ...c, bookIds: links.filter(l => l.collectionId === c.id).map(l => l.bookId) }));
}

export const listPosts = async () => (await getDb()).select().from(posts).orderBy(desc(posts.id));

/** Danh sách sách rút gọn cho các ô chọn sách */
export type BookOption = { id: number; title: string; image: string; price: number };
export const bookOptions = async (): Promise<BookOption[]> => (await getDb()).select({ id: books.id, title: books.title, image: books.image, price: books.price }).from(books).where(eq(books.active, true)).orderBy(asc(books.title));

export async function starBalances(ids: number[]) {
  if (!ids.length) return new Map<number, number>();
  const rows = await (await getDb()).select({ id: starEvents.userId, total: sum(starEvents.amount).mapWith(Number) }).from(starEvents).where(inArray(starEvents.userId, ids)).groupBy(starEvents.userId);
  return new Map(rows.map(r => [r.id, r.total]));
}
