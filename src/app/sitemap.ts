import { eq } from 'drizzle-orm';
import type { MetadataRoute } from 'next';
import { getDb } from '@/lib/db';
import { books, categories, collections, posts } from '@/lib/db/schema';
import { siteUrl } from '@/lib/env';
import { getAuthors } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDb();
  const [items, groups, sets, articles, authors] = await Promise.all([db.select({ slug: books.slug }).from(books).where(eq(books.active, true)), db.select({ slug: categories.slug }).from(categories),
    db.select({ slug: collections.slug }).from(collections).where(eq(collections.active, true)), db.select({ slug: posts.slug }).from(posts).where(eq(posts.published, true)), getAuthors()]);
  const base = siteUrl();
  return ['', '/sach', '/flash-sale', '/combo', '/tuong-sach', '/doan-sach', '/bo-suu-tap', '/tac-gia', '/goc-doc-sach', '/tim-sach-hop-ban', '/khuyen-mai', '/gioi-thieu', '/lien-he', ...groups.map(c => `/sach?the-loai=${c.slug}`), ...items.map(b => `/sach/${b.slug}`),
    ...sets.map(c => `/bo-suu-tap/${c.slug}`), ...articles.map(p => `/goc-doc-sach/${p.slug}`), ...authors.map(a => `/tac-gia/${a.slug}`)].map(path => ({ url: `${base}${path}` }));
}
