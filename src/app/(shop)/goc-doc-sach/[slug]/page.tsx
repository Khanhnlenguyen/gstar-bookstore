import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BookGrid } from '@/components/book-card';
import { PostCard } from '@/components/home-bits';
import { Prose } from '@/components/prose';
import { booksByIds, getPost, getPosts } from '@/lib/queries';
import { formatDate } from '@/lib/text';

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (props: Props) => (await getPost(decodeURIComponent((await props.params).slug))) ?? notFound());

export async function generateMetadata(props: Props): Promise<Metadata> {
  const post = await load(props);
  return { title: post.title, description: post.excerpt };
}

export default async function PostPage(props: Props) {
  const post = await load(props);
  const others = (await getPosts(4)).filter(p => p.id !== post.id).slice(0, 3);
  const pool = await booksByIds([...new Set([...post.bookIds, ...others.flatMap(o => o.bookIds.slice(0, 1))])]);
  const books = post.bookIds.flatMap(id => pool.find(b => b.id === id) ?? []);
  const minutes = Math.max(1, Math.round(post.body.split(/\s+/).length / 220));
  return (
    <div className="wrap pt-10">
      <article className="mx-auto max-w-[44rem]">
        <nav aria-label="Đường dẫn" className="text-sm text-ink-soft"><Link href="/goc-doc-sach" className="hover:underline">Góc đọc sách</Link></nav>
        <h1 className="mt-4 text-4xl leading-[1.12] sm:text-[3.3rem]">{post.title}</h1>
        <p className="mt-4 text-ink-soft">{formatDate(post.createdAt)}, đọc trong {minutes} phút</p>
        <p className="mt-6 border-l-4 border-star pl-5 font-display text-xl leading-relaxed">{post.excerpt}</p>
        <div className="mt-8"><Prose text={post.body} /></div>
      </article>
      {books.length > 0 && <section className="mt-20"><h2 className="mb-8 text-3xl sm:text-4xl">Sách trong bài</h2><BookGrid books={books} /></section>}
      {others.length > 0 && <section className="mt-20"><h2 className="mb-8 text-3xl sm:text-4xl">Đọc tiếp</h2><ul className="grid gap-8 md:grid-cols-3">{others.map(p => <PostCard key={p.id} post={p} image={pool.find(b => b.id === p.bookIds[0])?.image} />)}</ul></section>}
    </div>
  );
}
