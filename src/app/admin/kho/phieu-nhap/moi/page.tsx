import type { Metadata } from 'next';
import Link from 'next/link';
import { ReceiptForm } from '@/components/ops-forms';
import { listSuppliers, stockOptions } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';

export const metadata: Metadata = { title: 'Nhập hàng' };

export default async function NewReceipt({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('kho');
  const [options, suppliers, query] = await Promise.all([stockOptions(), listSuppliers(), searchParams]);
  return (
    <>
      <Link href="/admin/kho/phieu-nhap" className="link text-sm">Phiếu nhập</Link>
      <h1 className="mt-2 mb-6 text-3xl">Nhập hàng</h1>
      <ReceiptForm options={options} suppliers={suppliers.map(s => ({ id: s.supplier.id, name: s.supplier.name }))} start={Number(query.sach) || undefined} />
    </>
  );
}
