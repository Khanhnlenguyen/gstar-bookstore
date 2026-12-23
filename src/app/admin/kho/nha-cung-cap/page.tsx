import type { Metadata } from 'next';
import { SupplierForm } from '@/components/ops-forms';
import { StockTabs } from '@/components/stock-tabs';
import { listSuppliers } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { money } from '@/lib/text';

export const metadata: Metadata = { title: 'Nhà cung cấp' };

export default async function SuppliersPage() {
  await requireStaff('kho');
  const list = await listSuppliers();
  return (
    <>
      <h1 className="mb-5 text-3xl">Kho hàng</h1>
      <StockTabs at="ncc" />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem]">
        <div className="space-y-3">{list.map(({ supplier: s, receipts, total }) => <details key={s.id} className="panel"><summary className="flex flex-wrap items-center gap-x-4"><b className="text-lg">{s.name}</b><span className="text-sm text-ink-soft">{receipts} phiếu nhập, {money(total)}</span></summary><div className="mt-4 border-t border-line pt-4"><SupplierForm key={JSON.stringify(s)} supplier={s} /></div></details>)}{!list.length && <p className="text-ink-soft">Chưa có nhà cung cấp nào.</p>}</div>
        <section className="panel"><h2 className="mb-4 text-xl">Thêm nhà cung cấp</h2><SupplierForm /></section>
      </div>
    </>
  );
}
