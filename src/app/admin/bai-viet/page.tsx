import type { Metadata } from 'next';
import Link from 'next/link';
import { deletePostAction } from '@/actions/admin';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { listPosts } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDate } from '@/lib/text';

export const metadata: Metadata = { title: 'Bài viết' };

export default async function AdminPosts({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('noi-dung');
  const [list, query] = await Promise.all([listPosts(), searchParams]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Bài viết</h1><Link href="/admin/bai-viet/moi" className="btn btn-primary">Viết bài mới</Link></div>
      {query['da-luu'] && <p role="status" className="mb-4 rounded-xl bg-leaf-soft px-4 py-3 text-leaf">Đã lưu bài viết.</p>}
      {list.length ? <ul className="panel divide-y divide-line py-1!">{list.map(p => (
        <li key={p.id} className="flex flex-wrap items-center gap-4 py-4"><span className="min-w-56 grow"><Link href={`/admin/bai-viet/${p.id}`} className="font-semibold hover:text-ruby">{p.title}</Link><span className="block text-sm text-ink-soft">{formatDate(p.createdAt)}{!p.published && ', đang ẩn'}</span></span>
          {p.published && <Link href={`/goc-doc-sach/${p.slug}`} className="link text-sm">Xem</Link>}<ActionForm action={deletePostAction} confirm={`Xóa bài “${p.title}”?`}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn-line btn-small">Xóa</SubmitButton></ActionForm></li>
      ))}</ul> : <Empty title="Chưa có bài viết nào" />}
    </>
  );
}
