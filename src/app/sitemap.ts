import { eq } from 'drizzle-orm';
import type { MetadataRoute } from 'next';
import { getDb } from '@/lib/db';
import { books, categories } from '@/lib/db/schema';
import { siteUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDb();
  const [items, groups] = await Promise.all([db.select({ slug: books.slug }).from(books).where(eq(books.active, true)), db.select({ slug: categories.slug }).from(categories)]);
  const base = siteUrl();
  return ['', '/sach', '/khuyen-mai', '/gioi-thieu', '/lien-he', ...groups.map(c => `/sach?the-loai=${c.slug}`), ...items.map(b => `/sach/${b.slug}`)].map(path => ({ url: `${base}${path}` }));
}
