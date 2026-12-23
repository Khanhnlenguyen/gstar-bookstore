import type { Metadata } from 'next';
import { resolveErrorAction } from '@/actions/ops';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { listErrors } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Lỗi hệ thống' };

export default async function ErrorsPage() {
  await requireAdmin();
  const list = await listErrors();
  const open = list.filter(e => !e.resolved).length;
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Lỗi hệ thống</h1>{open > 1 && <ActionForm action={resolveErrorAction}><input type="hidden" name="all" value="1" /><SubmitButton className="btn-line btn-small">Đánh dấu tất cả đã xử lý</SubmitButton></ActionForm>}</div>
      <p className="mb-6 max-w-2xl text-ink-soft">Lỗi ở máy chủ và ở trình duyệt của khách. Lỗi giống nhau được gộp thành một dòng, gặp lại thì tự mở lại.</p>
      {list.length ? <ul className="space-y-3">{list.map(e => (
        <li key={e.id} className={`panel ${e.resolved ? 'bg-mist!' : ''}`}><p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><span className={`rounded-full px-3 py-0.5 font-semibold ${e.side === 'server' ? 'bg-ruby-soft text-ruby-deep' : 'bg-star-soft'}`}>{e.side === 'server' ? 'Máy chủ' : 'Trình duyệt'}</span><span>{e.times} lần, gần nhất {formatDateTime(e.lastAt)}{e.resolved && ', đã xử lý'}</span><span className="break-all text-ink-soft">{e.path}</span></p>
          <p className="mt-2 font-semibold break-words">{e.message}</p>
          {e.stack && <details className="mt-2"><summary className="text-sm text-ink-soft">Chi tiết kỹ thuật</summary><pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-page p-3 text-xs" tabIndex={0}>{e.stack}</pre></details>}
          {!e.resolved && <ActionForm action={resolveErrorAction} className="mt-3"><input type="hidden" name="id" value={e.id} /><SubmitButton className="btn-line btn-small">Đã xử lý</SubmitButton></ActionForm>}</li>
      ))}</ul> : <Empty title="Chưa ghi nhận lỗi nào" />}
    </>
  );
}
