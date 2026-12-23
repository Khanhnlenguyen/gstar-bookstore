import type { Metadata } from 'next';
import { deleteCollectionAction } from '@/actions/admin';
import { CollectionForm } from '@/components/admin-forms';
import { ActionForm, SubmitButton } from '@/components/form';
import { bookOptions, listCollections } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';

export const metadata: Metadata = { title: 'Bộ sưu tập' };

export default async function AdminCollections() {
  await requireStaff('noi-dung');
  const [list, options] = await Promise.all([listCollections(), bookOptions()]);
  return (
    <>
      <h1 className="mb-6 text-3xl">Bộ sưu tập</h1>
      <div className="space-y-3">{list.map(c => (
        <details key={c.id} className={`panel ${c.active ? '' : 'bg-mist!'}`}>
          <summary className="flex flex-wrap items-center gap-x-4"><b className="font-display text-xl">{c.name}</b><span className="text-sm text-ink-soft">{c.bookIds.length} cuốn{!c.active && ', đang tắt'}</span></summary>
          <div className="mt-5 space-y-5 border-t border-line pt-5"><CollectionForm key={JSON.stringify(c)} collection={c} options={options} /><ActionForm action={deleteCollectionAction} confirm={`Xóa bộ sưu tập “${c.name}”?`}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn-line btn-small">Xóa bộ sưu tập</SubmitButton></ActionForm></div>
        </details>
      ))}</div>
      <h2 className="mt-10 mb-3 text-xl">Tạo bộ mới</h2>
      <div className="panel"><CollectionForm key={list.length} options={options} /></div>
    </>
  );
}
