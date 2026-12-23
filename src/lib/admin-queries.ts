import { and, asc, count, desc, eq, gte, ilike, inArray, or, sql, sum } from 'drizzle-orm';
import { getDb } from './db';
import {
  auditLogs, bankTransactions, books, bundleBooks, bundles, categories, collectionBooks, collections, emails, errorLogs, flashItems, flashSales, messages, orderItems, orders, posts, questions, receiptItems, receipts, returns, reviewImages, reviews,
  starEvents, stockMoves, suppliers, users, vouchers,
} from './db/schema';
import { returnsOf } from './services/returns';
import type { OrderStatus } from './order-status';
import { fold } from './text';

const PER_PAGE = 20;
const escapeLike = (value: string) => value.replace(/[\\%_]/g, c => `\\${c}`);

/** Các đơn được tính doanh thu: đã trả tiền và không bị hủy */
const earned = and(inArray(orders.paymentStatus, ['paid', 'refunded']), inArray(orders.status, ['pending', 'confirmed', 'shipping', 'completed']));

export async function dashboard() {
  const db = await getDb();
  const day = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`;
  const since = new Date(Date.now() - 29 * 86400_000);
  const [byDay, byStatus, [totals], [customers], [unread], [refunds], best, low] = await Promise.all([
    db.select({ day, revenue: sql<number>`sum(${orders.total} - ${orders.refunded})`.mapWith(Number), orders: count() }).from(orders).where(and(earned, gte(orders.createdAt, since))).groupBy(day),
    db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status),
    db.select({ revenue: sql<number>`sum(${orders.total} - ${orders.refunded})`.mapWith(Number), orders: count() }).from(orders).where(earned),
    db.select({ total: count() }).from(users).where(eq(users.role, 'customer')),
    db.select({ total: count() }).from(messages).where(sql`${messages.repliedAt} is null`),
    db.select({ total: count() }).from(orders).where(eq(orders.paymentStatus, 'refund_needed')),
    db.select({ id: books.id, title: books.title, sold: books.sold, image: books.image }).from(books).where(sql`${books.sold} > 0`).orderBy(desc(books.sold)).limit(6),
    db.select({ id: books.id, title: books.title, stock: books.stock, image: books.image }).from(books).where(and(eq(books.active, true), sql`${books.stock} <= ${books.lowStock}`)).orderBy(asc(books.stock)).limit(6),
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
  .select({ review: reviews, name: users.name, title: books.title, slug: books.slug, images: sql<string[]>`coalesce((select json_agg(i.image order by i.position) from ${reviewImages} i where i.review_id = "reviews"."id"), '[]'::json)` }).from(reviews)
  .innerJoin(users, eq(users.id, reviews.userId)).innerJoin(books, eq(books.id, reviews.bookId)).orderBy(desc(reviews.id)).limit(200);
export const itemsOf = async (orderId: number) => (await getDb()).select().from(orderItems).where(eq(orderItems.orderId, orderId));

/** Số việc cần xử lý, hiện trên menu và trang tổng quan của nhân viên */
export async function pendingWork() {
  const db = await getDb();
  const n = (query: Promise<{ total: number }[]>) => query.then(rows => rows[0]?.total ?? 0);
  const [pending, unread, returning, asked, transfers, low, faults] = await Promise.all([
    n(db.select({ total: count() }).from(orders).where(eq(orders.status, 'pending'))),
    n(db.select({ total: count() }).from(messages).where(sql`${messages.repliedAt} is null`)),
    n(db.select({ total: count() }).from(returns).where(inArray(returns.status, ['requested', 'approved', 'received']))),
    n(db.select({ total: count() }).from(questions).where(and(sql`${questions.answer} is null`, eq(questions.hidden, false)))),
    n(db.select({ total: count() }).from(bankTransactions).where(eq(bankTransactions.outcome, 'unknown'))),
    n(db.select({ total: count() }).from(books).where(and(eq(books.active, true), sql`${books.stock} <= ${books.lowStock}`))),
    n(db.select({ total: count() }).from(errorLogs).where(eq(errorLogs.resolved, false))),
  ]);
  return { pending, unread, returning, asked, transfers, low, faults };
}
export type PendingWork = Awaited<ReturnType<typeof pendingWork>>;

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

async function paged<T>(total: number, page: number | undefined, size: number, load: (limit: number, offset: number) => Promise<T[]>) {
  const pages = Math.max(1, Math.ceil(total / size));
  const at = Math.min(Math.max(1, page ?? 1), pages);
  return { items: await load(size, (at - 1) * size), total, page: at, pages };
}

export async function listReturns(filter: { open?: boolean; code?: string }) {
  const db = await getDb();
  const where = filter.code ? eq(returns.code, filter.code) : filter.open ? inArray(returns.status, ['requested', 'approved', 'received']) : undefined;
  const rows = await db.select({ id: returns.id, order: orders }).from(returns).innerJoin(orders, eq(orders.id, returns.orderId)).where(where).orderBy(desc(returns.id)).limit(100);
  const views = await returnsOf(db, [...new Set(rows.map(r => r.order.id))]);
  return rows.flatMap(r => { const view = views.find(v => v.id === r.id); return view ? [{ ...view, order: r.order }] : []; });
}

export const listTransfers = async () => (await getDb()).select({ row: bankTransactions, code: orders.code }).from(bankTransactions).leftJoin(orders, eq(orders.id, bankTransactions.orderId))
  .orderBy(sql`${bankTransactions.outcome} <> 'unknown'`, desc(bankTransactions.id)).limit(200);

export async function stockList(filter: { q?: string; low?: boolean; page?: number }) {
  const db = await getDb();
  const q = fold(filter.q ?? '');
  const where = and(q ? sql`${books.searchText} like ${`%${escapeLike(q)}%`}` : undefined, filter.low ? sql`${books.stock} <= ${books.lowStock}` : undefined);
  const [[row], [sums]] = await Promise.all([
    db.select({ total: count() }).from(books).where(where),
    db.select({ copies: sum(books.stock).mapWith(Number), value: sql<number>`coalesce(sum(${books.stock} * ${books.cost}), 0)`.mapWith(Number), low: sql<number>`count(*) filter (where ${books.active} and ${books.stock} <= ${books.lowStock})`.mapWith(Number), unpriced: sql<number>`count(*) filter (where ${books.cost} = 0)`.mapWith(Number) }).from(books),
  ]);
  const data = await paged(row?.total ?? 0, filter.page, 25, (limit, offset) => db.select({ id: books.id, title: books.title, image: books.image, stock: books.stock, lowStock: books.lowStock, cost: books.cost, price: books.price, active: books.active }).from(books).where(where)
    .orderBy(asc(books.stock), asc(books.title)).limit(limit).offset(offset));
  return { ...data, sums: { copies: sums?.copies ?? 0, value: sums?.value ?? 0, low: sums?.low ?? 0, unpriced: sums?.unpriced ?? 0 } };
}

export async function stockCard(bookId: number) {
  const db = await getDb();
  return db.select({ move: stockMoves, who: users.name }).from(stockMoves).leftJoin(users, eq(users.id, stockMoves.userId)).where(eq(stockMoves.bookId, bookId)).orderBy(desc(stockMoves.id)).limit(200);
}

export async function listReceipts(page?: number) {
  const db = await getDb();
  const [row] = await db.select({ total: count() }).from(receipts);
  return paged(row?.total ?? 0, page, 20, (limit, offset) => db.select({ receipt: receipts, supplier: suppliers.name, who: users.name, copies: sql<number>`(select coalesce(sum(i.quantity), 0) from receipt_items i where i.receipt_id = "receipts"."id")`.mapWith(Number) })
    .from(receipts).leftJoin(suppliers, eq(suppliers.id, receipts.supplierId)).leftJoin(users, eq(users.id, receipts.userId)).orderBy(desc(receipts.id)).limit(limit).offset(offset));
}
export const receiptLines = async (ids: number[]) => ids.length ? (await getDb()).select({ line: receiptItems, title: books.title, image: books.image }).from(receiptItems).innerJoin(books, eq(books.id, receiptItems.bookId)).where(inArray(receiptItems.receiptId, ids)).orderBy(asc(books.title)) : [];

export const listSuppliers = async () => (await getDb()).select({ supplier: suppliers, receipts: count(receipts.id), total: sql<number>`coalesce(sum(${receipts.total}), 0)`.mapWith(Number) }).from(suppliers).leftJoin(receipts, eq(receipts.supplierId, suppliers.id)).groupBy(suppliers.id).orderBy(asc(suppliers.name));

/** Mọi đầu sách, kể cả sách đang ẩn, cho phiếu nhập hàng */
export const stockOptions = async () => (await getDb()).select({ id: books.id, title: books.title, image: books.image, stock: books.stock, cost: books.cost, price: books.price }).from(books).orderBy(asc(books.title));
export type StockOption = Awaited<ReturnType<typeof stockOptions>>[number];

export const listStaff = async () => (await getDb()).select().from(users).where(inArray(users.role, ['admin', 'staff'])).orderBy(asc(users.role), asc(users.id));

export async function listAudit(filter: { who?: number; page?: number }) {
  const db = await getDb();
  const where = filter.who ? eq(auditLogs.userId, filter.who) : undefined;
  const [row] = await db.select({ total: count() }).from(auditLogs).where(where);
  return paged(row?.total ?? 0, filter.page, 50, (limit, offset) => db.select().from(auditLogs).where(where).orderBy(desc(auditLogs.id)).limit(limit).offset(offset));
}

export const listErrors = async () => (await getDb()).select().from(errorLogs).orderBy(asc(errorLogs.resolved), desc(errorLogs.lastAt)).limit(100);

export async function listBundles() {
  const db = await getDb();
  const [list, links] = await Promise.all([db.select().from(bundles).orderBy(asc(bundles.position), asc(bundles.id)), db.select().from(bundleBooks).orderBy(asc(bundleBooks.position))]);
  return list.map(b => ({ ...b, bookIds: links.filter(l => l.bundleId === b.id).map(l => l.bookId) }));
}

export const listQuestions = async () => (await getDb()).select({ question: questions, name: users.name, title: books.title, slug: books.slug, image: books.image }).from(questions)
  .innerJoin(users, eq(users.id, questions.userId)).innerJoin(books, eq(books.id, questions.bookId)).orderBy(sql`${questions.answer} is not null`, desc(questions.id)).limit(200);
