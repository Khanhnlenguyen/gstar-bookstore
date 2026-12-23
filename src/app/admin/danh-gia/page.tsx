import type { Metadata } from 'next';
import Link from 'next/link';
import { reviewVisibilityAction } from '@/actions/admin';
import { Stars } from '@/components/book-card';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { listReviews } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Đánh giá' };

export default async function AdminReviews() {
  await requireAdmin();
  const reviews = await listReviews();
  return (
    <>
      <h1 className="mb-6 text-3xl">Đánh giá</h1>
      {reviews.length ? <ul className="space-y-3">{reviews.map(({ review: r, name, title, slug }) => (
        <li key={r.id} className={`panel ${r.hidden ? 'opacity-60' : ''}`}><p className="flex flex-wrap items-center gap-x-3"><b>{name}</b><Stars value={r.rating} /><Link href={`/sach/${slug}`} className="link">{title}</Link><span className="text-sm text-cocoa-soft">{formatDateTime(r.createdAt)}</span></p>
          <p className="my-3 whitespace-pre-line">{r.content}</p><ActionForm action={reviewVisibilityAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="hidden" value={r.hidden ? '0' : '1'} /><SubmitButton className="btn-line btn-small">{r.hidden ? 'Hiện lại' : 'Ẩn đánh giá'}</SubmitButton></ActionForm></li>
      ))}</ul> : <Empty title="Chưa có đánh giá nào" />}
    </>
  );
}
