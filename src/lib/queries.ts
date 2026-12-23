import { and, asc, count, desc, eq, gt, gte, inArray, isNull, like, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { cache } from 'react';
import { getDb } from './db';
import { books, categories, orderItems, orders, reviews, users, vouchers, wishlists } from './db/schema';
import { fold } from './text';

const rating = sql<number | null>`(select round(avg(r.rating), 1)::float from reviews r where r.book_id = "books"."id" and not r.hidden)`;
const reviewCount = sql<number>`(select count(*)::int from reviews r where r.book_id = "books"."id" and not r.hidden)`;
const discount = sql`(1 - ${books.price}::float / greatest(${books.oldPrice}, 1))`;

const card = {
  id: books.id, slug: books.slug, title: books.title, author: books.author, image: books.image, price: books.price, oldPrice: books.oldPrice,
  stock: books.stock, sold: books.sold, categoryId: books.categoryId, rating, reviewCount,
};
export type BookCardData = {
  id: number; slug: string; title: string; author: string; image: string; price: number; oldPrice: number;
  stock: number; sold: number; categoryId: number; rating: number | null; reviewCount: number;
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
  'gia-tang': ['Giá thấp đến cao', [asc(books.price), asc(books.id)]],
  'gia-giam': ['Giá cao đến thấp', [desc(books.price), asc(books.id)]],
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
    price ? and(gte(books.price, PRICES[price][1]), lte(books.price, PRICES[price][2])) : undefined,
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
  return db.select({ slug: books.slug, title: books.title, author: books.author, image: books.image, price: books.price }).from(books)
    .where(and(eq(books.active, true), ...words))
    .orderBy(sql`case when ${books.searchText} like ${`${fold(q).replace(/[\\%_]/g, c => `\\${c}`)}%`} then 0 else 1 end`, asc(books.searchText)).limit(6);
}

export const getBook = cache(async (slug: string) => {
  const db = await getDb();
  const [row] = await db.select({ book: books, category: categories, rating, reviewCount }).from(books)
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

export async function bookReviews(bookId: number) {
  const db = await getDb();
  return db.select({ id: reviews.id, rating: reviews.rating, content: reviews.content, createdAt: reviews.createdAt, name: users.name })
    .from(reviews).innerJoin(users, eq(users.id, reviews.userId)).where(and(eq(reviews.bookId, bookId), eq(reviews.hidden, false)))
    .orderBy(desc(reviews.createdAt)).limit(50);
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
    .where(and(eq(vouchers.active, true), or(isNull(vouchers.endsAt), gt(vouchers.endsAt, new Date())))).orderBy(asc(vouchers.minOrder));
}
