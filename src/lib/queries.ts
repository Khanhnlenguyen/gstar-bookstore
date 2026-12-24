import { and, asc, count, desc, eq, gt, gte, inArray, isNull, like, lt, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { cache } from 'react';
import { getDb } from './db';
import {
  bookViews, books, bundleBooks, bundles, categories, collectionBooks, collections, flashItems, flashSales, notifications, orderItems, orders, posts, previews, questions, reviews, reviewVotes, users, vouchers, wishlists,
} from './db/schema';
import type { Flash } from './pricing';
import { fold, slugify } from './text';
import { bundleHits, isPreorder } from './pricing';
import type { WallBook } from '@/components/book-wall';

const rating = sql<number | null>`(select round(avg(r.rating), 1)::float from reviews r where r.book_id = "books"."id" and not r.hidden)`;
const reviewCount = sql<number>`(select count(*)::int from reviews r where r.book_id = "books"."id" and not r.hidden)`;
/** Suất flash sale rẻ nhất đang chạy, dạng JSON */
const flash = sql<Flash | null>`(select json_build_object('itemId', fi.id, 'price', fi.price, 'left', fi.quota - fi.sold, 'quota', fi.quota, 'sold', fi.sold, 'endsAt', fs.ends_at)
  from flash_items fi join flash_sales fs on fs.id = fi.sale_id
  where fi.book_id = "books"."id" and fs.active and fs.starts_at <= now() and fs.ends_at > now() and fi.sold < fi.quota order by fi.price, fi.id limit 1)`;
const priceNow = sql<number>`least(${books.price}, coalesce((select min(fi.price) from flash_items fi join flash_sales fs on fs.id = fi.sale_id
  where fi.book_id = "books"."id" and fs.active and fs.starts_at <= now() and fs.ends_at > now() and fi.sold < fi.quota), ${books.price}))`;
const discount = sql`(1 - ${priceNow}::float / greatest(${books.oldPrice}, 1))`;

const card = {
  id: books.id, slug: books.slug, title: books.title, author: books.author, image: books.image, price: books.price, oldPrice: books.oldPrice,
  stock: books.stock, sold: books.sold, categoryId: books.categoryId, pages: books.pages, releaseAt: books.releaseAt, rating, reviewCount, flash,
  hasPreview: sql<boolean>`exists (select 1 from previews p where p.book_id = "books"."id")`,
};
export type BookCardData = {
  id: number; slug: string; title: string; author: string; image: string; price: number; oldPrice: number;
  stock: number; sold: number; categoryId: number; pages: number; rating: number | null; reviewCount: number; flash: Flash | null; releaseAt: Date | null; hasPreview: boolean;
};

export const getCategories = cache(async () => {
  const db = await getDb();
  return db.select({ id: categories.id, slug: categories.slug, name: categories.name, position: categories.position, total: count(books.id) })
    .from(categories).leftJoin(books, and(eq(books.categoryId, categories.id), eq(books.active, true)))
    .groupBy(categories.id).orderBy(asc(categories.position), asc(categories.id));
});

export const SORTS = {
  'moi': ['Mới nhất', [desc(books.createdAt), asc(books.id)]],
  'ban-chay': ['Bán chạy', [desc(books.sold), asc(books.id)]],
  'giam-gia': ['Giảm nhiều nhất', [desc(discount), asc(books.id)]],
  'gia-tang': ['Giá thấp đến cao', [asc(priceNow), asc(books.id)]],
  'gia-giam': ['Giá cao đến thấp', [desc(priceNow), asc(books.id)]],
  'ten': ['Tên A đến Z', [asc(books.searchText)]],
} as const satisfies Record<string, readonly [string, readonly SQL[] | readonly unknown[]]>;
export type SortKey = keyof typeof SORTS;

export const PRICES = {
  'duoi-30': ['Dưới 30.000₫', 0, 29_999],
  '30-60': ['30.000₫ đến 60.000₫', 30_000, 60_000],
  '60-100': ['60.000₫ đến 100.000₫', 60_000, 100_000],
  'tren-100': ['Trên 100.000₫', 100_001, 2_000_000_000],
} as const;
export type PriceKey = keyof typeof PRICES;

const matches = (text: string) => fold(text).split(' ').filter(Boolean).slice(0, 10)
  .map(word => like(books.searchText, `%${word.replace(/[\\%_]/g, c => `\\${c}`)}%`));

export type CatalogFilter = { q?: string; category?: string; price?: PriceKey; inStock?: boolean; sort?: SortKey; page?: number; perPage?: number };

export async function findBooks({ q, category, price, inStock, sort = 'moi', page = 1, perPage = 15 }: CatalogFilter) {
  const db = await getDb();
  const where = and(
    eq(books.active, true),
    ...(q ? matches(q) : []),
    category ? eq(books.categoryId, sql`(select id from categories where slug = ${category})`) : undefined,
    price ? and(gte(priceNow, PRICES[price][1]), lte(priceNow, PRICES[price][2])) : undefined,
    inStock ? gt(books.stock, 0) : undefined,
  );
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(books).where(where);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), pages);
  const order = SORTS[sort][1] as readonly SQL[];
  const items: BookCardData[] = await db.select(card).from(books).where(where).orderBy(...order).limit(perPage).offset((current - 1) * perPage);
  return { items, total, pages, page: current };
}

export async function suggestBooks(q: string) {
  const words = matches(q);
  if (!words.length) return [];
  const db = await getDb();
  return db.select({ slug: books.slug, title: books.title, author: books.author, image: books.image, price: priceNow }).from(books)
    .where(and(eq(books.active, true), ...words))
    .orderBy(sql`case when ${books.searchText} like ${`${fold(q).replace(/[\\%_]/g, c => `\\${c}`)}%`} then 0 else 1 end`, asc(books.searchText)).limit(6);
}

export const getBook = cache(async (slug: string) => {
  const db = await getDb();
  const [row] = await db.select({ book: books, category: categories, rating, reviewCount, flash }).from(books)
    .innerJoin(categories, eq(categories.id, books.categoryId)).where(and(eq(books.slug, slug), eq(books.active, true)));
  return row ?? null;
});

export async function relatedBooks(bookId: number, categoryId: number, author: string): Promise<BookCardData[]> {
  const db = await getDb();
  return db.select(card).from(books).where(and(eq(books.active, true), ne(books.id, bookId), eq(books.categoryId, categoryId)))
    .orderBy(sql`case when ${books.author} = ${author} then 0 else 1 end`, desc(books.sold), sql`abs(${books.id} - ${bookId})`).limit(5);
}

export async function booksByIds(ids: number[]): Promise<BookCardData[]> {
  if (!ids.length) return [];
  const db = await getDb();
  return db.select(card).from(books).where(and(eq(books.active, true), inArray(books.id, ids)));
}

export async function wishlistBooks(userId: number): Promise<BookCardData[]> {
  const db = await getDb();
  return db.select(card).from(wishlists).innerJoin(books, eq(books.id, wishlists.bookId))
    .where(and(eq(wishlists.userId, userId), eq(books.active, true))).orderBy(desc(wishlists.createdAt));
}

export async function wishlistIds(userId: number): Promise<number[]> {
  const db = await getDb();
  return (await db.select({ id: wishlists.bookId }).from(wishlists).where(eq(wishlists.userId, userId))).map(r => r.id);
}

export async function bookReviews(bookId: number, viewer?: number) {
  const db = await getDb();
  return db.select({
    id: reviews.id, rating: reviews.rating, content: reviews.content, createdAt: reviews.createdAt, name: users.name, mine: sql<boolean>`${reviews.userId} = ${viewer ?? 0}`,
    votes: sql<number>`(select count(*)::int from review_votes v where v.review_id = "reviews"."id")`,
    voted: sql<boolean>`exists (select 1 from review_votes v where v.review_id = "reviews"."id" and v.user_id = ${viewer ?? 0})`,
    images: sql<string[]>`coalesce((select json_agg(i.image order by i.position) from review_images i where i.review_id = "reviews"."id"), '[]'::json)`,
  }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).where(and(eq(reviews.bookId, bookId), eq(reviews.hidden, false)))
    .orderBy(desc(sql`(select count(*) from review_votes v where v.review_id = "reviews"."id")`), desc(reviews.createdAt)).limit(50);
}
export type BookReview = Awaited<ReturnType<typeof bookReviews>>[number];

export async function toggleVote(reviewId: number, userId: number): Promise<boolean | null> {
  const db = await getDb();
  const [review] = await db.select({ owner: reviews.userId }).from(reviews).where(and(eq(reviews.id, reviewId), eq(reviews.hidden, false)));
  if (!review || review.owner === userId) return null;
  const removed = await db.delete(reviewVotes).where(and(eq(reviewVotes.reviewId, reviewId), eq(reviewVotes.userId, userId))).returning();
  if (removed.length) return false;
  await db.insert(reviewVotes).values({ reviewId, userId }).onConflictDoNothing();
  return true;
}

/** Chỉ người đã nhận sách mới được đánh giá */
export async function canReview(userId: number, bookId: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.select({ id: orders.id }).from(orders).innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.userId, userId), eq(orders.status, 'completed'), eq(orderItems.bookId, bookId))).limit(1);
  return rows.length > 0;
}

export async function activeVouchers() {
  const db = await getDb();
  return db.select({ voucher: vouchers, category: categories.name }).from(vouchers).leftJoin(categories, eq(categories.id, vouchers.categoryId))
    .where(and(eq(vouchers.active, true), isNull(vouchers.userId), or(isNull(vouchers.endsAt), gt(vouchers.endsAt, new Date())))).orderBy(asc(vouchers.minOrder));
}

/** Mã riêng của một thành viên, chưa dùng và còn hạn */
export async function myVouchers(userId: number) {
  const db = await getDb();
  return db.select().from(vouchers).where(and(eq(vouchers.userId, userId), eq(vouchers.active, true), lt(vouchers.used, vouchers.quota), or(isNull(vouchers.endsAt), gt(vouchers.endsAt, new Date())))).orderBy(asc(vouchers.endsAt));
}

/** Đợt flash sale đang chạy, hoặc đợt sắp mở nếu chưa có đợt nào chạy */
export async function currentFlashSale() {
  const db = await getDb();
  const [sale] = await db.select().from(flashSales).where(and(eq(flashSales.active, true), gt(flashSales.endsAt, new Date()))).orderBy(asc(flashSales.startsAt)).limit(1);
  if (!sale) return null;
  const running = sale.startsAt <= new Date();
  const items = await db.select({ book: card, item: flashItems }).from(flashItems).innerJoin(books, eq(books.id, flashItems.bookId))
    .where(and(eq(flashItems.saleId, sale.id), eq(books.active, true))).orderBy(sql`${flashItems.sold} >= ${flashItems.quota}`, asc(flashItems.id)).limit(30);
  return items.length ? { sale, running, items: items as { book: BookCardData; item: typeof flashItems.$inferSelect }[] } : null;
}

/** Sách hay nằm chung đơn với cuốn này. Chưa đủ đơn hàng thì lấy sách cùng thể loại. */
export async function boughtTogether(bookId: number, categoryId: number): Promise<{ books: BookCardData[]; real: boolean }> {
  const db = await getDb();
  const rows = await db.execute(sql`select b.book_id as id, count(*)::int as times from order_items a join order_items b on b.order_id = a.order_id and b.book_id <> a.book_id
    join orders o on o.id = a.order_id and o.status <> 'cancelled' join books k on k.id = b.book_id and k.active and k.stock > 0
    where a.book_id = ${bookId} group by b.book_id order by times desc, b.book_id limit 2`) as unknown as { rows: { id: number }[] };
  const ids = rows.rows.map(r => Number(r.id));
  if (ids.length === 2) return { books: await booksByIds(ids), real: true };
  return { real: false, books: await db.select(card).from(books).where(and(eq(books.active, true), gt(books.stock, 0), ne(books.id, bookId), eq(books.categoryId, categoryId)))
    .orderBy(desc(books.sold), sql`abs(${books.id} - ${bookId})`).limit(2) };
}

const splitAuthors = (text: string) => text.split(',').map(a => a.trim()).filter(Boolean);
export const authorsOf = (text: string) => splitAuthors(text).map(name => ({ name, slug: slugify(name) }));

/** Tác giả lấy từ sách đang bán, xếp theo tên */
export const getAuthors = cache(async () => {
  const db = await getDb();
  const rows = await db.select({ id: books.id, author: books.author, image: books.image, sold: books.sold }).from(books).where(eq(books.active, true)).orderBy(desc(books.sold), asc(books.id));
  const map = new Map<string, { slug: string; name: string; ids: number[]; images: string[] }>();
  for (const row of rows) for (const { name, slug } of authorsOf(row.author)) {
    const entry = map.get(slug) ?? { slug, name, ids: [], images: [] };
    entry.ids.push(row.id);
    entry.images.push(row.image);
    map.set(slug, entry);
  }
  return [...map.values()].sort((a, b) => fold(a.name).localeCompare(fold(b.name)));
});

export const getCollections = cache(async () => {
  const db = await getDb();
  const [groups, items] = await Promise.all([
    db.select().from(collections).where(eq(collections.active, true)).orderBy(asc(collections.position), asc(collections.id)),
    db.select({ collectionId: collectionBooks.collectionId, id: books.id, slug: books.slug, image: books.image, title: books.title }).from(collectionBooks)
      .innerJoin(books, and(eq(books.id, collectionBooks.bookId), eq(books.active, true))).orderBy(asc(collectionBooks.position), asc(books.id)),
  ]);
  return groups.map(g => ({ ...g, books: items.filter(i => i.collectionId === g.id) })).filter(g => g.books.length);
});

export async function collectionBySlug(slug: string) {
  const found = (await getCollections()).find(c => c.slug === slug);
  if (!found) return null;
  const list = await booksByIds(found.books.map(b => b.id));
  return { ...found, books: found.books.flatMap(b => list.find(x => x.id === b.id) ?? []) };
}

export const getPosts = cache(async (limit = 50) => {
  const db = await getDb();
  return db.select().from(posts).where(eq(posts.published, true)).orderBy(desc(posts.createdAt), desc(posts.id)).limit(limit);
});

export const getPost = cache(async (slug: string) => {
  const db = await getDb();
  return (await db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.published, true))))[0] ?? null;
});

export const unreadCount = cache(async (userId: number) => {
  const db = await getDb();
  return (await db.select({ total: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))))[0]?.total ?? 0;
});

export type FinderAnswers = { category?: string; length?: 'ngan' | 'vua' | 'dai'; budget?: number };
/** Chọn sách theo câu trả lời. Bớt dần điều kiện nếu không đủ sách, và nói rõ đã bớt gì. */
export async function findForMe({ category, length, budget }: FinderAnswers): Promise<{ books: BookCardData[]; relaxed: boolean }> {
  const db = await getDb();
  const byCategory = category ? eq(books.categoryId, sql`(select id from categories where slug = ${category})`) : undefined;
  const byLength = length ? { ngan: and(gt(books.pages, 0), lt(books.pages, 160)), vua: and(gte(books.pages, 160), lte(books.pages, 300)), dai: gt(books.pages, 300) }[length] : undefined;
  const byBudget = budget ? lte(priceNow, budget) : undefined;
  const pick = (...where: (SQL | undefined)[]) => db.select(card).from(books).where(and(eq(books.active, true), gt(books.stock, 0), ...where)).orderBy(sql`random()`).limit(3);
  const exact: BookCardData[] = await pick(byCategory, byLength, byBudget);
  if (exact.length === 3) return { books: exact, relaxed: false };
  const more: BookCardData[] = await pick(byCategory, byBudget);
  const all = [...exact, ...more.filter(m => !exact.some(e => e.id === m.id))].slice(0, 3);
  return { books: all, relaxed: all.length > exact.length };
}

/** Sách cho bức tường gáy sách, kèm kích thước thật */
export async function wallBooks(limit = 160): Promise<WallBook[]> {
  const db = await getDb();
  const rows = await db.select({ id: books.id, slug: books.slug, title: books.title, author: books.author, image: books.image, pages: books.pages, dimensions: books.dimensions, category: categories.name, price: priceNow, oldPrice: books.oldPrice, stock: books.stock, releaseAt: books.releaseAt })
    .from(books).innerJoin(categories, eq(categories.id, books.categoryId)).where(eq(books.active, true)).orderBy(asc(categories.position), asc(categories.id), desc(books.sold), asc(books.id)).limit(limit);
  return rows.map(({ releaseAt, ...b }) => ({ ...b, price: Number(b.price), preorder: isPreorder(releaseAt) }));
}

/** Vài ảnh bìa để trang trí */
export async function featuredCovers(limit: number) {
  const rows = await (await getDb()).select({ image: books.image }).from(books).where(eq(books.active, true)).orderBy(desc(books.sold), asc(books.id)).limit(limit);
  return rows.map(r => r.image);
}

export const previewOf = cache(async (bookId: number) => (await getDb()).select().from(previews).where(eq(previews.bookId, bookId)).orderBy(asc(previews.position)).limit(40));

export async function bookQuestions(bookId: number) {
  const db = await getDb();
  return db.select({ id: questions.id, content: questions.content, answer: questions.answer, answeredBy: questions.answeredBy, createdAt: questions.createdAt, answeredAt: questions.answeredAt, name: users.name })
    .from(questions).innerJoin(users, eq(users.id, questions.userId)).where(and(eq(questions.bookId, bookId), eq(questions.hidden, false))).orderBy(sql`${questions.answer} is null`, desc(questions.id)).limit(40);
}

export type BundleView = { id: number; slug: string; name: string; description: string; percent: number; books: BookCardData[]; full: number; price: number; saving: number; ready: boolean };
/** Combo đang bán, kèm giá trọn bộ tính bằng đúng hàm mà giỏ hàng dùng */
export const getBundles = cache(async (): Promise<BundleView[]> => {
  const db = await getDb();
  const [rows, links] = await Promise.all([
    db.select().from(bundles).where(eq(bundles.active, true)).orderBy(asc(bundles.position), asc(bundles.id)),
    db.select().from(bundleBooks).orderBy(asc(bundleBooks.position)),
  ]);
  const list = await booksByIds([...new Set(links.map(l => l.bookId))]);
  return rows.flatMap(({ id, slug, name, description, percent }) => {
    const wanted = links.filter(l => l.bundleId === id).map(l => l.bookId);
    const members = wanted.flatMap(b => list.find(x => x.id === b) ?? []);
    if (members.length < 2 || members.length !== wanted.length) return [];
    const lines = members.map(b => ({ id: b.id, quantity: 1, price: b.flash ? Math.min(b.flash.price, b.price) : b.price, flash: Boolean(b.flash) }));
    const full = lines.reduce((s, l) => s + l.price, 0);
    // Có cuốn đang flash sale thì bộ tạm không giảm thêm, giá hiện ra phải đúng như vậy
    const saving = bundleHits(lines, [{ id, slug, name, percent, bookIds: wanted }])[0]?.amount ?? 0;
    return [{ id, slug, name, description, percent, books: members, full, price: full - saving, saving, ready: members.every(b => b.stock > 0) }];
  });
});

/** Sách sắp phát hành, gần nhất trước */
export async function upcomingBooks(limit = 6): Promise<BookCardData[]> {
  const db = await getDb();
  return db.select(card).from(books).where(and(eq(books.active, true), gt(books.releaseAt, new Date()))).orderBy(asc(books.releaseAt)).limit(limit);
}

/**
 * Gợi ý riêng: chấm điểm từng thể loại, tác giả theo sách đã mua, yêu thích, đã xem,
 * rồi chọn sách chưa mua có điểm cao nhất. Khách chưa đăng nhập thì dùng danh sách vừa xem trên máy họ.
 */
export async function forYou(who: { userId?: number; seen?: number[] }, limit = 5): Promise<{ books: BookCardData[]; because: string | null }> {
  const db = await getDb();
  const [bought, wished, viewed] = who.userId ? await Promise.all([
    db.select({ id: orderItems.bookId }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(and(eq(orders.userId, who.userId), ne(orders.status, 'cancelled'))),
    db.select({ id: wishlists.bookId }).from(wishlists).where(eq(wishlists.userId, who.userId)),
    db.select({ id: bookViews.bookId }).from(bookViews).where(eq(bookViews.userId, who.userId)).orderBy(desc(bookViews.lastAt)).limit(20),
  ]) : [[], [], (who.seen ?? []).slice(0, 20).map(id => ({ id }))];
  const weight = new Map<number, number>();
  for (const [rows, points] of [[bought, 5], [wished, 4], [viewed, 1.5]] as const) for (const { id } of rows) weight.set(id, (weight.get(id) ?? 0) + points);
  if (!weight.size) return { books: [], because: null };
  const known = await booksByIds([...weight.keys()]);
  const taste = new Map<string, number>();
  for (const b of known) {
    const points = weight.get(b.id)!;
    taste.set(`c${b.categoryId}`, (taste.get(`c${b.categoryId}`) ?? 0) + points);
    for (const a of authorsOf(b.author)) taste.set(`a${a.slug}`, (taste.get(`a${a.slug}`) ?? 0) + points * 2);
  }
  const owned = new Set(bought.map(b => b.id));
  const latest = new Set(viewed.slice(0, 3).map(v => v.id));
  const pool: BookCardData[] = await db.select(card).from(books).where(and(eq(books.active, true), gt(books.stock, 0)));
  const ranked = pool.filter(b => !owned.has(b.id) && !latest.has(b.id)).map(book => ({
    book, score: (taste.get(`c${book.categoryId}`) ?? 0) + authorsOf(book.author).reduce((s, a) => s + (taste.get(`a${a.slug}`) ?? 0), 0) + (book.rating ?? 3) * .4 + Math.min(book.sold, 40) * .03 + (book.flash ? .5 : 0),
  })).sort((a, b) => b.score - a.score || a.book.id - b.book.id).slice(0, limit).map(r => r.book);
  const top = known.sort((a, b) => weight.get(b.id)! - weight.get(a.id)!)[0];
  return { books: ranked, because: top?.title ?? null };
}
