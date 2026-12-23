import { desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { readAllAction } from '@/actions/account';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { notifications } from '@/lib/db/schema';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Thông báo' };

export default async function NotificationsPage() {
  const user = await requireUser('/tai-khoan/thong-bao');
  const list = await (await getDb()).select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.id)).limit(60);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Thông báo</h1>{list.some(n => !n.readAt) && <ActionForm action={readAllAction} inlineSuccess><SubmitButton className="btn-line btn-small">Đánh dấu đã đọc</SubmitButton></ActionForm>}</div>
      {list.length ? <ul className="space-y-2">{list.map(n => (
        <li key={n.id}><Link href={n.href} className={`flex gap-4 rounded-2xl p-4 transition-colors hover:bg-mist ${n.readAt ? '' : 'bg-star-soft'}`}><span aria-hidden className={`mt-2 size-2.5 shrink-0 rounded-full ${n.readAt ? 'bg-line' : 'bg-ruby'}`} /><span><b>{n.title}</b>{!n.readAt && <span className="sr-only"> (mới)</span>}<span className="block">{n.body}</span><span className="mt-1 block text-sm text-ink-soft">{formatDateTime(n.createdAt)}</span></span></Link></li>
      ))}</ul> : <Empty title="Chưa có thông báo nào">Tin về đơn hàng, sách có hàng trở lại và sao thưởng sẽ hiện ở đây.</Empty>}
    </>
  );
}
