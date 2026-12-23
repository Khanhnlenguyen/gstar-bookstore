import type { Metadata } from 'next';
import Link from 'next/link';
import { answerQuestionAction } from '@/actions/ops';
import { ActionForm, SubmitButton, TextField } from '@/components/form';
import { Empty } from '@/components/ui';
import { listQuestions } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Hỏi đáp' };

export default async function AdminQuestions() {
  await requireStaff('noi-dung');
  const list = await listQuestions();
  return (
    <>
      <h1 className="mb-6 text-3xl">Hỏi đáp</h1>
      {list.length ? <ul className="max-w-4xl space-y-4">{list.map(({ question: q, name, title, slug, image }) => (
        <li key={q.id} className={`panel flex gap-4 ${q.hidden ? 'bg-mist!' : ''}`}><img src={image} alt="" className="hidden h-24 w-16 rounded-sm object-cover sm:block" />
          <div className="min-w-0 grow"><p className="flex flex-wrap items-center gap-x-3"><b>{name}</b><Link href={`/sach/${slug}#hoi-dap`} className="link">{title}</Link><span className="text-sm text-ink-soft sm:ml-auto">{formatDateTime(q.createdAt)}</span></p><p className="my-3 break-words whitespace-pre-line">{q.content}</p>
            <ActionForm action={answerQuestionAction} key={q.answeredAt?.getTime() ?? 0}><input type="hidden" name="id" value={q.id} /><TextField name="answer" label={q.answer ? `Đã trả lời ${q.answeredAt && formatDateTime(q.answeredAt)}, ${q.answeredBy}` : 'Trả lời'} rows={2} defaultValue={q.answer ?? ''} maxLength={1500} /><SubmitButton className={`btn-small mt-3 ${q.answer ? 'btn-line' : 'btn-primary'}`}>{q.answer ? 'Sửa câu trả lời' : 'Gửi câu trả lời'}</SubmitButton></ActionForm>
            <ActionForm action={answerQuestionAction} className="mt-2"><input type="hidden" name="id" value={q.id} /><input type="hidden" name="hidden" value={q.hidden ? '0' : '1'} /><SubmitButton className="btn-small px-0! text-ink-soft hover:text-ruby">{q.hidden ? 'Hiện lại câu hỏi' : 'Ẩn câu hỏi'}</SubmitButton></ActionForm></div></li>
      ))}</ul> : <Empty title="Chưa có câu hỏi nào" />}
    </>
  );
}
