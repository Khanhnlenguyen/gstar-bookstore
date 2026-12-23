'use client';

import { addressAction } from '@/actions/account';
import type { Address } from '@/lib/db/schema';
import { PROVINCES } from '@/lib/provinces';
import { ActionForm, Field, SelectField, SubmitButton } from './form';

export function AddressForm({ address }: { address?: Address }) {
  return (
    <ActionForm action={addressAction} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
      {address && <input type="hidden" name="id" value={address.id} />}
      <Field name="receiver" label="Họ tên người nhận" defaultValue={address?.receiver} autoComplete="name" />
      <Field name="phone" label="Số điện thoại" type="tel" defaultValue={address?.phone} autoComplete="tel" />
      <Field name="street" label="Số nhà, tên đường" defaultValue={address?.street} autoComplete="address-line1" wrapClass="sm:col-span-2" />
      <Field name="ward" label="Phường, xã" defaultValue={address?.ward} />
      <SelectField name="province" label="Tỉnh, thành phố" defaultValue={address?.province ?? ''}><option value="" disabled>Chọn tỉnh, thành phố</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</SelectField>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="size-4 accent-emerald dark:accent-star" />Dùng làm địa chỉ mặc định</label>
      <div><SubmitButton>Lưu địa chỉ</SubmitButton></div>
    </ActionForm>
  );
}
