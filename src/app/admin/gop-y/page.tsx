import type { Metadata } from 'next';
import { replyAction } from '@/actions/admin';
import { ActionForm, SubmitButton, TextField } from '@/components/form';
import { Empty } from '@/components/ui';
import { listMessages } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Góp ý' };

export default async function AdminMessages() {
  await requireStaff('khach-hang');
  const messages = await listMessages();
  return (
    <>
      <h1 className="mb-6 text-3xl">Góp ý</h1>
      {messages.length ? <ul className="max-w-4xl space-y-4">{messages.map(m => (
        <li key={m.id} className="panel"><p className="flex flex-wrap gap-x-3"><b>{m.name}</b><a href={`mailto:${m.email}`} className="link">{m.email}</a>{m.phone}<span className="text-sm text-ink-soft sm:ml-auto">{formatDateTime(m.createdAt)}</span></p><p className="my-3 leading-relaxed whitespace-pre-line">{m.content}</p>
          {m.reply ? <div className="border-l-4 border-star pl-4"><p className="text-sm text-ink-soft">Đã trả lời {m.repliedAt && formatDateTime(m.repliedAt)}</p><p className="mt-1 whitespace-pre-line">{m.reply}</p></div>
            : <ActionForm action={replyAction}><input type="hidden" name="id" value={m.id} /><TextField name="reply" label="Trả lời qua email" rows={3} /><SubmitButton className="btn-primary btn-small mt-3">Gửi câu trả lời</SubmitButton></ActionForm>}</li>
      ))}</ul> : <Empty title="Chưa có góp ý nào" />}
    </>
  );
}
