import type { Metadata } from 'next';
import { VoucherForm } from '@/components/voucher-form';
import { listVouchers } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { getCategories } from '@/lib/queries';
import { formatDate, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Mã giảm giá' };

export default async function AdminVouchers() {
  await requireStaff('khuyen-mai');
  const [vouchers, categories] = await Promise.all([listVouchers(), getCategories()]);
  return (
    <>
      <h1 className="mb-6 text-3xl">Mã giảm giá</h1>
      <ul className="space-y-2">{vouchers.map(v => (
        <li key={v.code} className={`overflow-hidden rounded-2xl border border-line bg-card ${v.active ? '' : 'bg-mist!'}`}><details>
          <summary className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4"><b>{v.code}</b><span className="grow">{v.label}</span><span className="text-sm text-ink-soft">Từ {money(v.minOrder)}, đã dùng {v.used}/{v.quota}{v.endsAt && `, hạn ${formatDate(v.endsAt)}`}{!v.active && ', đang tắt'}</span></summary>
          <div className="border-t border-line p-4"><VoucherForm key={JSON.stringify(v)} voucher={v} categories={categories} /></div>
        </details></li>
      ))}</ul>
      <h2 className="mt-10 mb-3 text-xl">Tạo mã mới</h2>
      <div className="panel"><VoucherForm key={vouchers.length} categories={categories} /></div>
    </>
  );
}
