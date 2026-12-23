import type { Metadata } from 'next';
import { deleteCategoryAction, saveCategoryAction } from '@/actions/admin';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { requireStaff } from '@/lib/auth';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Thể loại' };

export default async function AdminCategories() {
  await requireStaff('kho');
  const categories = await getCategories();
  return (
    <>
      <h1 className="mb-6 text-3xl">Thể loại</h1>
      <ul className="max-w-3xl space-y-3">{categories.map(c => (
        <li key={c.id} className="panel flex flex-wrap items-end gap-3">
          <ActionForm action={saveCategoryAction} className="flex grow flex-wrap items-end gap-3"><input type="hidden" name="id" value={c.id} /><Field name="name" label="Tên" defaultValue={c.name} wrapClass="min-w-48 grow" /><Field name="position" label="Thứ tự" type="number" min={0} defaultValue={c.position} wrapClass="w-24" /><SubmitButton className="btn-line">Lưu</SubmitButton></ActionForm>
          {c.total ? <p className="py-3 text-sm text-ink-soft">{c.total} cuốn</p> : <ActionForm action={deleteCategoryAction} confirm={`Xóa thể loại ${c.name}?`}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn-line">Xóa</SubmitButton></ActionForm>}
        </li>
      ))}</ul>
      <h2 className="mt-10 mb-3 text-xl">Thêm thể loại</h2>
      <ActionForm key={categories.length} action={saveCategoryAction} className="panel flex max-w-3xl flex-wrap items-end gap-3" resetOnSuccess><Field name="name" label="Tên" wrapClass="min-w-48 grow" /><Field name="position" label="Thứ tự" type="number" min={0} defaultValue={categories.length + 1} wrapClass="w-24" /><SubmitButton>Thêm</SubmitButton></ActionForm>
    </>
  );
}
