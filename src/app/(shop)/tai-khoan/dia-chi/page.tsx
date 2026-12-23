import { desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { deleteAddressAction } from '@/actions/account';
import { AddressForm } from '@/components/address-form';
import { ActionForm, SubmitButton } from '@/components/form';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { addresses } from '@/lib/db/schema';

export const metadata: Metadata = { title: 'Địa chỉ' };

export default async function AddressPage() {
  const user = await requireUser('/tai-khoan/dia-chi');
  const saved = await (await getDb()).select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(desc(addresses.isDefault), addresses.id);
  return (
    <>
      <h1 className="mb-6 text-3xl">Địa chỉ nhận hàng</h1>
      {saved.length > 0 && <ul className="mb-10 space-y-3">{saved.map(a => (
        <li key={a.id} className="border border-line p-4">
          <p><b>{a.receiver}</b>, {a.phone}{a.isDefault && <span className="ml-2 bg-star px-1.5 py-0.5 text-xs font-semibold">Mặc định</span>}</p><p className="mt-1">{a.street}, {a.ward}, {a.province}</p>
          <div className="mt-3 flex flex-wrap items-start gap-2">
            <details className="w-full open:order-last sm:w-auto open:sm:w-full"><summary className="btn btn-line btn-small w-fit list-none">Sửa</summary><AddressForm key={JSON.stringify(a)} address={a} /></details>
            <ActionForm action={deleteAddressAction} confirm="Xóa địa chỉ này?"><input type="hidden" name="id" value={a.id} /><SubmitButton className="btn-line btn-small">Xóa</SubmitButton></ActionForm>
          </div>
        </li>
      ))}</ul>}
      <h2 className="text-xl">Thêm địa chỉ</h2>
      <AddressForm key={saved.length} />
    </>
  );
}
