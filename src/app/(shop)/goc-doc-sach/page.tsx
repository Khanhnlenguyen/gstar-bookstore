import type { Metadata } from 'next';
import { PostCard } from '@/components/home-bits';
import { Empty, PageTitle } from '@/components/ui';
import { booksByIds, getPosts } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Góc đọc sách' };

export default async function PostsPage() {
  const posts = await getPosts();
  const books = await booksByIds([...new Set(posts.flatMap(p => p.bookIds.slice(0, 1)))]);
  return (
    <div className="wrap pt-12">
      <PageTitle note="Chuyện đọc, chuyện giữ sách và vài gợi ý nhỏ từ nhà sách.">Góc đọc sách</PageTitle>
      {posts.length ? <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{posts.map(p => <PostCard key={p.id} post={p} image={books.find(b => b.id === p.bookIds[0])?.image} />)}</ul> : <Empty title="Chưa có bài viết nào" />}
    </div>
  );
}
