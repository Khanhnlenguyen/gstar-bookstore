import type { Metadata } from 'next';
import { deleteBundleAction } from '@/actions/ops';
import { ActionForm, SubmitButton } from '@/components/form';
import { BundleForm } from '@/components/ops-forms';
import { bookOptions, listBundles } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';

export const metadata: Metadata = { title: 'Combo' };

export default async function AdminBundles() {
  await requireStaff('khuyen-mai');
  const [list, options] = await Promise.all([listBundles(), bookOptions()]);
  return (
    <>
      <h1 className="mb-2 text-3xl">Combo</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Khách có đủ các cuốn trong bộ thì giỏ hàng tự giảm giá. Sách đang có giá flash sale không được giảm thêm.</p>
      <div className="space-y-3">{list.map(b => (
        <details key={b.id} className={`panel ${b.active ? '' : 'bg-mist!'}`}>
          <summary className="flex flex-wrap items-center gap-x-4"><b className="font-display text-xl">{b.name}</b><span className="text-sm text-ink-soft">{b.bookIds.length} cuốn, giảm {b.percent}%{!b.active && ', đang tắt'}</span></summary>
          <div className="mt-5 space-y-5 border-t border-line pt-5"><BundleForm key={JSON.stringify(b)} bundle={b} options={options} /><ActionForm action={deleteBundleAction} confirm={`Xóa combo “${b.name}”?`}><input type="hidden" name="id" value={b.id} /><SubmitButton className="btn-line btn-small">Xóa combo</SubmitButton></ActionForm></div>
        </details>
      ))}</div>
      <h2 className="mt-10 mb-3 text-xl">Tạo combo mới</h2>
      <div className="panel"><BundleForm key={list.length} options={options} /></div>
    </>
  );
}
