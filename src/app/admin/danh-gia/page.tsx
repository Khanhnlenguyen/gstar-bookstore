import type { Metadata } from 'next';
import Link from 'next/link';
import { reviewVisibilityAction } from '@/actions/admin';
import { Stars } from '@/components/book-card';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { listReviews } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Đánh giá' };

export default async function AdminReviews() {
  await requireStaff('noi-dung');
  const reviews = await listReviews();
  return (
    <>
      <h1 className="mb-6 text-3xl">Đánh giá</h1>
      {reviews.length ? <ul className="space-y-3">{reviews.map(({ review: r, name, title, slug, images }) => (
        <li key={r.id} className={`panel ${r.hidden ? 'bg-mist!' : ''}`}><p className="flex flex-wrap items-center gap-x-3"><b>{name}</b><Stars value={r.rating} /><Link href={`/sach/${slug}`} className="link">{title}</Link><span className="text-sm text-ink-soft">{formatDateTime(r.createdAt)}</span></p>
          <p className="my-3 whitespace-pre-line">{r.content}</p>{images.length > 0 && <p className="mb-3 flex flex-wrap gap-2">{images.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Ảnh ${i + 1} của ${name}`} loading="lazy" className="size-20 rounded-xl object-cover" /></a>)}</p>}<ActionForm action={reviewVisibilityAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="hidden" value={r.hidden ? '0' : '1'} /><SubmitButton className="btn-line btn-small">{r.hidden ? 'Hiện lại' : 'Ẩn đánh giá'}</SubmitButton></ActionForm></li>
      ))}</ul> : <Empty title="Chưa có đánh giá nào" />}
    </>
  );
}
