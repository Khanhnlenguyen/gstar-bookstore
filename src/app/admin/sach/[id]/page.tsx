import { asc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { saveBookAction } from '@/actions/admin';
import { ActionForm, Field, SelectField, SubmitButton, TextField } from '@/components/form';
import { ImageField } from '@/components/image-field';
import { PreviewForm } from '@/components/ops-forms';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { books, categories, previews } from '@/lib/db/schema';
import { vnDay } from '@/lib/services/stars';

export const metadata: Metadata = { title: 'Sửa sách' };

export default async function AdminBook({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('kho');
  const { id } = await params;
  const db = await getDb();
  const groups = await db.select().from(categories).orderBy(asc(categories.position));
  const number = Number.parseInt(id);
  const [book] = id === 'moi' ? [] : number > 0 && number < 2 ** 31 ? await db.select().from(books).where(eq(books.id, number)) : [];
  if (id !== 'moi' && !book) notFound();
  const pages = book ? await db.select().from(previews).where(eq(previews.bookId, book.id)).orderBy(asc(previews.position)) : [];
  return (
    <>
      <Link href="/admin/sach" className="link text-sm">Tất cả sách</Link>
      <h1 className="mt-2 mb-6 text-3xl">{book ? 'Sửa sách' : 'Thêm sách'}</h1>
      <ActionForm action={saveBookAction} className="panel grid max-w-4xl gap-5 sm:grid-cols-6">
        {book && <input type="hidden" name="id" value={book.id} />}
        <Field name="title" label="Tên sách" defaultValue={book?.title} maxLength={200} wrapClass="sm:col-span-6" />
        <Field name="author" label="Tác giả" defaultValue={book?.author} maxLength={200} wrapClass="sm:col-span-3" />
        <SelectField name="categoryId" label="Thể loại" defaultValue={book?.categoryId ?? ''} wrapClass="sm:col-span-3"><option value="" disabled>Chọn thể loại</option>{groups.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
        <Field name="price" label="Giá bán (₫)" type="number" min={0} defaultValue={book?.price} wrapClass="sm:col-span-2" />
        <Field name="oldPrice" label="Giá bìa (₫)" type="number" min={1} defaultValue={book?.oldPrice} wrapClass="sm:col-span-2" />
        <Field name="stock" label="Tồn kho" type="number" min={0} defaultValue={book?.stock ?? 0} wrapClass="sm:col-span-2" />
        {book && <input type="hidden" name="stockBefore" value={book.stock} />}
        <Field name="cost" label="Giá vốn (₫)" type="number" min={0} defaultValue={book?.cost ?? 0} hint="Tự cập nhật khi nhập hàng" wrapClass="sm:col-span-2" />
        <Field name="lowStock" label="Báo sắp hết khi còn" type="number" min={0} defaultValue={book?.lowStock ?? 5} wrapClass="sm:col-span-2" />
        <Field name="releaseAt" label="Ngày phát hành" type="date" defaultValue={book?.releaseAt ? vnDay(book.releaseAt) : ''} hint="Chọn ngày sau hôm nay để bán đặt trước" wrapClass="sm:col-span-2" />
        <Field name="isbn" label="ISBN" defaultValue={book?.isbn} maxLength={40} wrapClass="sm:col-span-3" />
        <Field name="dimensions" label="Kích thước (cm)" defaultValue={book?.dimensions} maxLength={40} wrapClass="sm:col-span-3" />
        <Field name="pages" label="Số trang" type="number" min={0} defaultValue={book?.pages ?? 0} wrapClass="sm:col-span-2" />
        <Field name="weight" label="Trọng lượng (g)" type="number" min={0} defaultValue={book?.weight ?? 0} wrapClass="sm:col-span-2" />
        <Field name="cover" label="Loại bìa" defaultValue={book?.cover} maxLength={40} wrapClass="sm:col-span-2" />
        <TextField name="description" label="Giới thiệu sách" rows={9} defaultValue={book?.description} maxLength={10000} wrapClass="sm:col-span-6" />
        <ImageField current={book?.image} />
        <label className="flex items-center gap-2 sm:col-span-6"><input type="checkbox" name="active" defaultChecked={book?.active ?? true} className="size-5 accent-emerald dark:accent-star" />Bán trên cửa hàng</label>
        <div className="flex flex-wrap gap-3 sm:col-span-6"><SubmitButton>Lưu sách</SubmitButton>{book?.active && <Link href={`/sach/${book.slug}`} className="btn btn-line">Xem trên cửa hàng</Link>}{book && <Link href={`/admin/kho/${book.id}`} className="btn btn-line">Thẻ kho</Link>}</div>
      </ActionForm>
      {book && <details className="panel mt-6 max-w-4xl"><summary className="font-display text-xl font-semibold">Đọc thử ({pages.length} trang)</summary><div className="mt-5 border-t border-line pt-5"><PreviewForm key={pages.map(p => p.id).join()} bookId={book.id} text={pages.filter(p => p.text).map(p => p.text).join('\n---\n')} images={pages.filter(p => p.image).map(p => p.image)} /></div></details>}
    </>
  );
}
