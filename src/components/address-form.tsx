'use client';

import { addressAction } from '@/actions/account';
import type { Address } from '@/lib/db/schema';
import { AddressFields } from './address-fields';
import { ActionForm, Field, SubmitButton } from './form';

export function AddressForm({ address }: { address?: Address }) {
  return (
    <ActionForm action={addressAction} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
      {address && <input type="hidden" name="id" value={address.id} />}
      <Field name="receiver" label="Họ tên người nhận" defaultValue={address?.receiver} autoComplete="name" />
      <Field name="phone" label="Số điện thoại" type="tel" defaultValue={address?.phone} autoComplete="tel" />
      <AddressFields street={address?.street} ward={address?.ward} province={address?.province} />
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="size-4 accent-emerald dark:accent-star" />Dùng làm địa chỉ mặc định</label>
      <div><SubmitButton>Lưu địa chỉ</SubmitButton></div>
    </ActionForm>
  );
}
