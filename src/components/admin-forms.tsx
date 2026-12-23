'use client';

import { useState } from 'react';
import { giveStarsAction, saveCollectionAction, saveFlashItemAction, saveFlashSaleAction, savePostAction } from '@/actions/admin';
import type { BookOption } from '@/lib/admin-queries';
import type { Collection, FlashSale, Post } from '@/lib/db/schema';
import { money } from '@/lib/text';
import { BookPicker } from './book-picker';
import { ActionForm, Field, SelectField, SubmitButton, TextField } from './form';
import { Prose } from './prose';

/** Giờ Việt Nam cho ô datetime-local, không phụ thuộc múi giờ của máy */
const local = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 16);
const Active = ({ on = true }: { on?: boolean }) => <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={on} className="size-5 accent-emerald dark:accent-star" />Đang bật</label>;

export function FlashSaleForm({ sale, defaults }: { sale?: FlashSale; defaults?: { startsAt: Date; endsAt: Date } }) {
  return (
    <ActionForm action={saveFlashSaleAction} className="grid items-end gap-4 sm:grid-cols-2 2xl:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
      {sale && <input type="hidden" name="id" value={sale.id} />}
      <Field name="name" label="Tên đợt" defaultValue={sale?.name} maxLength={80} />
      <Field name="startsAt" label="Bắt đầu" type="datetime-local" defaultValue={local(sale?.startsAt ?? defaults!.startsAt)} />
      <Field name="endsAt" label="Kết thúc" type="datetime-local" defaultValue={local(sale?.endsAt ?? defaults!.endsAt)} />
      <div className="pb-2.5"><Active on={sale?.active} /></div>
      <SubmitButton>{sale ? 'Lưu đợt' : 'Tạo đợt'}</SubmitButton>
    </ActionForm>
  );
}

export function FlashItemForm({ saleId, options }: { saleId: number; options: BookOption[] }) {
  const [id, setId] = useState('');
  const book = options.find(o => String(o.id) === id);
  return (
    <ActionForm action={saveFlashItemAction} className="grid items-start gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]" resetOnSuccess onSuccess={() => setId('')}>
      <input type="hidden" name="saleId" value={saleId} />
      <SelectField name="bookId" label="Thêm sách" value={id} onChange={e => setId(e.target.value)}><option value="">Chọn sách</option>{options.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</SelectField>
      <Field key={id} name="price" label="Giá flash (₫)" type="number" min={1} defaultValue={book ? Math.floor(book.price * 0.7 / 1000) * 1000 : ''} hint={book && `Giá bán ${money(book.price)}`} />
      <Field name="quota" label="Số suất" type="number" min={1} defaultValue={20} />
      <SubmitButton className="btn-dark sm:mt-7">Thêm</SubmitButton>
    </ActionForm>
  );
}

export function CollectionForm({ collection: c, options }: { collection?: Collection & { bookIds: number[] }; options: BookOption[] }) {
  return (
    <ActionForm action={saveCollectionAction} className="grid gap-5">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]"><Field name="name" label="Tên bộ sưu tập" defaultValue={c?.name} maxLength={80} /><Field name="position" label="Thứ tự" type="number" min={0} defaultValue={c?.position ?? 0} /></div>
      <TextField name="description" label="Mô tả" rows={2} defaultValue={c?.description} maxLength={500} />
      <BookPicker options={options} defaultValue={c?.bookIds} label="Sách trong bộ" />
      <div className="flex flex-wrap items-center gap-5"><SubmitButton>{c ? 'Lưu bộ sưu tập' : 'Tạo bộ sưu tập'}</SubmitButton><Active on={c?.active} /></div>
    </ActionForm>
  );
}

export function PostForm({ post, options }: { post?: Post; options: BookOption[] }) {
  const [body, setBody] = useState(post?.body ?? '');
  return (
    <ActionForm action={savePostAction} className="grid items-start gap-6 xl:grid-cols-2">
      <div className="panel grid gap-5">
        {post && <input type="hidden" name="id" value={post.id} />}
        <Field name="title" label="Tiêu đề" defaultValue={post?.title} maxLength={150} />
        <TextField name="excerpt" label="Tóm tắt" rows={2} defaultValue={post?.excerpt} maxLength={300} />
        <TextField name="body" label="Nội dung" rows={18} value={body} onChange={e => setBody(e.target.value)} maxLength={30_000} hint="Dòng trống để sang đoạn. “## ” đầu dòng là tiêu đề, “- ” là gạch đầu dòng." />
        <BookPicker options={options} defaultValue={post?.bookIds} label="Sách trong bài, cuốn đầu làm ảnh bìa" />
        <div className="flex flex-wrap items-center gap-5"><SubmitButton>Lưu bài viết</SubmitButton><Active on={post?.published} /></div>
      </div>
      <section className="panel xl:sticky xl:top-8"><h2 className="mb-4 text-xl">Xem trước</h2>{body.trim() ? <Prose text={body} /> : <p className="text-ink-soft">Nội dung sẽ hiện ở đây khi bạn gõ.</p>}</section>
    </ActionForm>
  );
}

export function StarForm({ id, name }: { id: number; name: string }) {
  return (
    <ActionForm action={giveStarsAction} className="flex flex-wrap items-start gap-3" resetOnSuccess>
      <input type="hidden" name="id" value={id} />
      <Field name="amount" label="Số sao" type="number" hint="Số âm để trừ" wrapClass="w-32" aria-label={`Số sao cho ${name}`} />
      <Field name="note" label="Lý do" maxLength={120} wrapClass="grow" hint="Khách thấy lý do này trong thông báo" />
      <SubmitButton className="btn-dark sm:mt-7">Cập nhật sao</SubmitButton>
    </ActionForm>
  );
}
