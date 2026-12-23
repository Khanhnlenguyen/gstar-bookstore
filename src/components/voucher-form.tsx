'use client';

import { saveVoucherAction } from '@/actions/admin';
import type { Voucher } from '@/lib/db/schema';
import { ActionForm, Field, SelectField, SubmitButton } from './form';

export function VoucherForm({ voucher: v, categories }: { voucher?: Voucher; categories: { id: number; name: string }[] }) {
  return (
    <ActionForm action={saveVoucherAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {v && <input type="hidden" name="editing" value="1" />}
      <Field name="code" label="Mã" defaultValue={v?.code} readOnly={Boolean(v)} maxLength={20} className="uppercase read-only:bg-mist" />
      <Field name="label" label="Mô tả" defaultValue={v?.label} maxLength={120} wrapClass="lg:col-span-3" />
      <SelectField name="kind" label="Kiểu giảm" defaultValue={v?.kind ?? 'fixed'}><option value="fixed">Số tiền cố định (₫)</option><option value="percent">Phần trăm tiền sách (%)</option><option value="ship">Phần trăm phí giao hàng (%)</option></SelectField>
      <Field name="value" label="Giá trị" type="number" min={1} defaultValue={v?.value} />
      <Field name="maxDiscount" label="Giảm tối đa (₫)" type="number" min={0} defaultValue={v?.maxDiscount ?? ''} hint="Bỏ trống nếu không giới hạn" />
      <Field name="minOrder" label="Đơn tối thiểu (₫)" type="number" min={0} defaultValue={v?.minOrder ?? 0} />
      <SelectField name="categoryId" label="Áp dụng cho" defaultValue={v?.categoryId ?? ''}><option value="">Mọi sách</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
      <Field name="quota" label="Tổng số lượt" type="number" min={1} defaultValue={v?.quota ?? 100} />
      <Field name="endsAt" label="Hết hạn sau ngày" type="date" defaultValue={v?.endsAt ? new Date(v.endsAt.getTime() + 7 * 3600_000).toISOString().slice(0, 10) : ''} hint="Bỏ trống nếu không có hạn" />
      <label className="flex items-center gap-2 pt-7"><input type="checkbox" name="active" defaultChecked={v?.active ?? true} className="size-5 accent-emerald dark:accent-star" />Đang bật</label>
      <div className="sm:col-span-2 lg:col-span-4"><SubmitButton>{v ? 'Lưu mã' : 'Tạo mã'}</SubmitButton></div>
    </ActionForm>
  );
}
