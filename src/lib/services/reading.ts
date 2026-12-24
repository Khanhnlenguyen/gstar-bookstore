import { and, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { books, categories, readings, reviews, starEvents, users, type Reading } from '../db/schema';
import { UserError } from '../errors';
import { vnDay } from './stars';

const rowsOf = <T>(result: unknown): T[] => (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];

export type ShelfBook = {
  id: number; slug: string; title: string; author: string; image: string; pages: number; dimensions: string; category: string;
  status: Reading['status']; page: number; startedAt: Date | null; finishedAt: Date | null; bought: boolean;
};

/** Sách đã nhận và chưa trả lại để lấy tiền */
export async function ownedBooks(db: Tx, userId: number): Promise<number[]> {
  const rows = rowsOf<{ id: number }>(await db.execute(sql`
    select i.book_id as id from order_items i join orders o on o.id = i.order_id
      left join (select r.order_id, ri.book_id, sum(ri.quantity) as back from returns r join return_items ri on ri.return_id = r.id where r.status = 'done' and r.kind = 'refund' group by 1, 2) b on b.order_id = o.id and b.book_id = i.book_id
    where o.user_id = ${userId} and o.status = 'completed' group by i.book_id having sum(i.quantity - coalesce(b.back, 0)) > 0`));
  return rows.map(r => Number(r.id));
}

export async function shelfOf(db: DB, userId: number): Promise<ShelfBook[]> {
  const [owned, marks] = await Promise.all([ownedBooks(db, userId), db.select().from(readings).where(eq(readings.userId, userId))]);
  const ids = [...new Set([...owned, ...marks.map(m => m.bookId)])];
  if (!ids.length) return [];
  const list = await db.select({ id: books.id, slug: books.slug, title: books.title, author: books.author, image: books.image, pages: books.pages, dimensions: books.dimensions, category: categories.name })
    .from(books).innerJoin(categories, eq(categories.id, books.categoryId)).where(inArray(books.id, ids));
  return list.map(b => {
    const mark = marks.find(m => m.bookId === b.id);
    return { ...b, status: mark?.status ?? 'cho', page: mark?.page ?? 0, startedAt: mark?.startedAt ?? null, finishedAt: mark?.finishedAt ?? null, bought: owned.includes(b.id) };
  }).sort((a, b) => (b.finishedAt?.getTime() ?? 0) - (a.finishedAt?.getTime() ?? 0) || a.id - b.id);
}

/** Đọc đến trang cuối thì tự chuyển sang đã đọc xong */
export async function markReading(db: DB, userId: number, bookId: number, change: { status: Reading['status'] | 'bo'; page?: number }, now = new Date()): Promise<Reading['status'] | 'bo'> {
  const [book] = await db.select({ pages: books.pages }).from(books).where(eq(books.id, bookId));
  if (!book) throw new UserError('Không tìm thấy cuốn sách này.');
  if (change.status === 'bo') {
    await db.delete(readings).where(and(eq(readings.userId, userId), eq(readings.bookId, bookId)));
    return 'bo';
  }
  const [old] = await db.select().from(readings).where(and(eq(readings.userId, userId), eq(readings.bookId, bookId)));
  const top = book.pages || 5000;
  let page = Math.max(0, Math.min(top, Math.floor(change.page ?? old?.page ?? 0)));
  let status = change.status;
  if (status === 'dang-doc' && old?.status === 'xong') page = change.page ?? 0;
  if (status === 'dang-doc' && book.pages && page >= book.pages) status = 'xong';
  if (status === 'xong') page = book.pages;
  if (status === 'cho') page = 0;
  const value = {
    status, page, updatedAt: now,
    startedAt: status === 'cho' ? null : status === 'dang-doc' && old?.status === 'xong' ? now : old?.startedAt ?? now,
    finishedAt: status === 'xong' ? (old?.status === 'xong' ? old.finishedAt : now) : null,
  };
  await db.insert(readings).values({ userId, bookId, ...value }).onConflictDoUpdate({ target: [readings.userId, readings.bookId], set: value });
  return status;
}

export async function setGoal(db: DB, userId: number, goal: number): Promise<void> {
  if (!Number.isInteger(goal) || goal < 0 || goal > 365) throw new UserError('Mục tiêu từ 1 đến 365 cuốn.', 'goal');
  await db.update(users).set({ readingGoal: goal }).where(eq(users.id, userId));
}

const yearRange = (year: number) => [new Date(`${year}-01-01T00:00:00+07:00`), new Date(`${year + 1}-01-01T00:00:00+07:00`)] as const;
export const thisYear = (now = new Date()) => Number(vnDay(now).slice(0, 4));

export type YearRecap = {
  year: number; name: string; orders: number; copies: number; titles: number; pages: number; saved: number;
  finished: number; goal: number; reviews: number; stars: number; checkins: number; wins: number;
  topCategory: { name: string; share: number } | null; topAuthor: { name: string; titles: number } | null;
  busyMonth: number | null; hour: number | null; longest: { title: string; pages: number } | null; covers: string[]; persona: { name: string; note: string };
};

/** Tổng kết một năm: gom từ đơn đã giao, tiến độ đọc, sao thưởng và trò chơi */
export async function yearInBooks(db: DB, user: { id: number; name: string; readingGoal: number }, year: number): Promise<YearRecap> {
  const [from, to] = yearRange(year);
  const [lines, finished, [review], events] = await Promise.all([
    db.execute(sql`select o.id as "order", extract(month from o.created_at at time zone 'Asia/Ho_Chi_Minh')::int as month, extract(hour from o.created_at at time zone 'Asia/Ho_Chi_Minh')::int as hour,
      (o.discount + o.bundle_discount)::int as off, b.id, b.title, b.author, b.image, b.pages, c.name as category, i.price, b.old_price as "oldPrice",
      (i.quantity - coalesce((select sum(ri.quantity) from returns r join return_items ri on ri.return_id = r.id where r.order_id = o.id and ri.book_id = i.book_id and r.status = 'done' and r.kind = 'refund'), 0))::int as quantity
      from orders o join order_items i on i.order_id = o.id join books b on b.id = i.book_id join categories c on c.id = b.category_id
      where o.user_id = ${user.id} and o.status = 'completed' and o.created_at >= ${from.toISOString()}::timestamptz and o.created_at < ${to.toISOString()}::timestamptz order by o.id, b.id`)
      .then(r => rowsOf<{ order: number; month: number; hour: number; off: number; id: number; title: string; author: string; image: string; pages: number; category: string; price: number; oldPrice: number; quantity: number }>(r).filter(l => l.quantity > 0)),
    db.select({ id: readings.bookId }).from(readings).where(and(eq(readings.userId, user.id), eq(readings.status, 'xong'), gte(readings.finishedAt, from), lt(readings.finishedAt, to))),
    db.select({ total: sql<number>`count(*)`.mapWith(Number) }).from(reviews).where(and(eq(reviews.userId, user.id), gte(reviews.createdAt, from), lt(reviews.createdAt, to))),
    db.select({ kind: starEvents.kind, total: sql<number>`count(*)`.mapWith(Number), stars: sql<number>`sum(${starEvents.amount})`.mapWith(Number) }).from(starEvents)
      .where(and(eq(starEvents.userId, user.id), gte(starEvents.createdAt, from), lt(starEvents.createdAt, to), sql`${starEvents.amount} > 0`)).groupBy(starEvents.kind),
  ]);
  const titles = [...new Map(lines.map(l => [l.id, l])).values()];
  const copies = lines.reduce((s, l) => s + l.quantity, 0);
  const most = <K extends string | number>(pairs: [K, number][]) => {
    const sums = new Map<K, number>();
    for (const [key, n] of pairs) sums.set(key, (sums.get(key) ?? 0) + n);
    return [...sums].sort((a, b) => b[1] - a[1])[0] ?? null;
  };
  const byOrder = [...new Map(lines.map(l => [l.order, l])).values()];
  const category = most(lines.map(l => [l.category, l.quantity]));
  const author = most(titles.flatMap(t => t.author.split(',').map((a): [string, number] => [a.trim(), 1])));
  const hour = most(byOrder.map(o => [o.hour, 1]))?.[0] ?? null;
  const longest = titles.reduce<(typeof titles)[number] | null>((best, t) => !best || t.pages > best.pages ? t : best, null);
  const kind = (k: string) => events.find(e => e.kind === k)?.total ?? 0;
  const recap = {
    year, name: user.name, orders: byOrder.length, copies, titles: titles.length, pages: lines.reduce((s, l) => s + l.pages * l.quantity, 0),
    saved: byOrder.reduce((s, o) => s + o.off, 0) + lines.reduce((s, l) => s + Math.max(0, l.oldPrice - l.price) * l.quantity, 0),
    finished: finished.length, goal: user.readingGoal, reviews: review?.total ?? 0, stars: events.reduce((s, e) => s + e.stars, 0), checkins: kind('checkin'), wins: kind('game'),
    topCategory: category && copies ? { name: category[0], share: Math.round(category[1] / copies * 100) } : null,
    topAuthor: author ? { name: author[0], titles: author[1] } : null,
    busyMonth: most(byOrder.map(o => [o.month, 1]))?.[0] ?? null, hour, longest: longest?.pages ? { title: longest.title, pages: longest.pages } : null,
    covers: titles.map(t => t.image).slice(0, 12),
  };
  return { ...recap, persona: personaOf(recap) };
}

/** Đặt tên cho kiểu đọc sách theo điều nổi bật nhất trong năm */
export function personaOf(r: Pick<YearRecap, 'copies' | 'titles' | 'pages' | 'finished' | 'reviews' | 'checkins' | 'wins' | 'hour' | 'topCategory'>): YearRecap['persona'] {
  const average = r.titles ? r.pages / Math.max(1, r.copies) : 0;
  if (!r.copies && !r.finished) return { name: 'Người gác cửa thư viện', note: 'Bạn đã đứng trước kệ sách. Năm tới, hãy bước vào.' };
  if (r.finished >= 12) return { name: 'Mọt sách chính hiệu', note: `${r.finished} cuốn đã đọc xong, trung bình mỗi tháng hơn một cuốn.` };
  if (r.wins >= 10) return { name: 'Thám tử bìa sách', note: `${r.wins} lần nhận ra cuốn sách chỉ từ vài ô màu.` };
  if (r.hour !== null && (r.hour >= 22 || r.hour < 4)) return { name: 'Cú đêm bên kệ sách', note: 'Khi mọi người đi ngủ, bạn mới chọn cuốn tiếp theo.' };
  if (/manga|comic/i.test(r.topCategory?.name ?? '') && r.topCategory!.share >= 60) return { name: 'Nhà sưu tầm manga', note: 'Kệ của bạn đầy những trận đấu và những khung tranh.' };
  if (average >= 350) return { name: 'Người leo núi dài hơi', note: `Mỗi cuốn bạn chọn dày trung bình ${Math.round(average)} trang.` };
  if (r.reviews >= 3) return { name: 'Nhà phê bình tận tâm', note: `${r.reviews} đánh giá của bạn đã giúp người khác chọn sách.` };
  if (r.titles >= 8) return { name: 'Nhà thám hiểm kệ sách', note: `${r.titles} đầu sách khác nhau trong một năm.` };
  return { name: 'Người đọc thong thả', note: 'Ít mà kỹ. Mỗi cuốn sách đều có đủ thời gian của nó.' };
}
