import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BookGrid } from '@/components/book-card';
import { PageTitle } from '@/components/ui';
import { getUser } from '@/lib/auth';
import { booksByIds, getAuthors, wishlistIds } from '@/lib/queries';

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (props: Props) => { const { slug } = await props.params; return (await getAuthors()).find(a => a.slug === slug) ?? notFound(); });

export async function generateMetadata(props: Props): Promise<Metadata> {
  const author = await load(props);
  return { title: `Sách của ${author.name}` };
}

export default async function AuthorPage(props: Props) {
  const author = await load(props);
  const user = await getUser();
  const [books, saved] = await Promise.all([booksByIds(author.ids), user ? wishlistIds(user.id) : [] as number[]]);
  return (
    <div className="wrap pt-10">
      <nav aria-label="Đường dẫn" className="mb-4 text-sm text-ink-soft"><Link href="/tac-gia" className="hover:underline">Tác giả</Link></nav>
      <PageTitle note={`${books.length} cuốn đang có tại G-STAR.`}>{author.name}</PageTitle>
      <BookGrid books={books} saved={saved} />
    </div>
  );
}
