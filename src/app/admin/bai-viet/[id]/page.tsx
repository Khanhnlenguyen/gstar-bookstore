import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostForm } from '@/components/admin-forms';
import { bookOptions } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { posts } from '@/lib/db/schema';

export const metadata: Metadata = { title: 'Soạn bài viết' };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('noi-dung');
  const { id } = await params;
  const number = Number.parseInt(id);
  if (id !== 'moi' && !(number > 0 && number < 2 ** 31)) notFound();
  const post = id === 'moi' ? undefined : (await (await getDb()).select().from(posts).where(eq(posts.id, number)))[0] ?? notFound();
  return <><Link href="/admin/bai-viet" className="link text-sm">Tất cả bài viết</Link><h1 className="mt-2 mb-6 text-3xl">{post ? 'Sửa bài viết' : 'Bài viết mới'}</h1><PostForm post={post} options={await bookOptions()} /></>;
}
