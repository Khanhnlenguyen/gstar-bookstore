import type { Metadata } from 'next';
import Link from 'next/link';
import { StockTabs } from '@/components/stock-tabs';
import { Empty, Pager } from '@/components/ui';
import { listReceipts, receiptLines } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Phiếu nhập' };

export default async function ReceiptsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('kho');
  const query = await searchParams;
  const data = await listReceipts(Number.parseInt(query.trang ?? '1') || 1);
  const lines = await receiptLines(data.items.map(i => i.receipt.id));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Kho hàng</h1><Link href="/admin/kho/phieu-nhap/moi" className="btn btn-primary">Nhập hàng</Link></div>
      <StockTabs at="phieu" />
      {query.xong && <p role="status" className="mb-5 rounded-2xl bg-leaf-soft px-4 py-3 text-leaf">Đã nhập kho theo phiếu {query.xong.slice(0, 20)}. Giá vốn được tính lại theo bình quân.</p>}
      {data.items.length ? <div className="space-y-3">{data.items.map(({ receipt: r, supplier, who, copies }) => (
        <details key={r.id} className="panel" open={r.code === query.xong}>
          <summary className="flex flex-wrap items-center gap-x-5 gap-y-1"><b className="font-display text-lg">{r.code}</b><span className="text-sm text-ink-soft">{formatDateTime(r.createdAt)}, {supplier ?? 'không ghi nhà cung cấp'}, {who ?? 'tạo tự động'}</span><span className="ml-auto tabular-nums">{copies} cuốn, <b>{money(r.total)}</b></span></summary>
          <div className="mt-4 border-t border-line pt-3">{r.note && <p className="mb-3 text-sm">{r.note}</p>}<ul className="grid gap-x-8 gap-y-2 lg:grid-cols-2">{lines.filter(l => l.line.receiptId === r.id).map(l => <li key={l.line.bookId} className="flex items-center gap-3 text-sm"><img src={l.image} alt="" className="h-10 w-7 rounded-sm object-cover" /><Link href={`/admin/kho/${l.line.bookId}`} className="grow hover:text-ruby">{l.title}</Link><span className="whitespace-nowrap tabular-nums">{l.line.quantity} x {money(l.line.cost)}</span></li>)}</ul></div>
        </details>
      ))}</div> : <Empty title="Chưa có phiếu nhập nào"><Link href="/admin/kho/phieu-nhap/moi" className="btn btn-primary mt-3">Tạo phiếu đầu tiên</Link></Empty>}
      <Pager page={data.page} pages={data.pages} href={p => `/admin/kho/phieu-nhap?trang=${p}`} />
    </>
  );
}
