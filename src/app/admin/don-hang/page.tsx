import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, Pager } from '@/components/ui';
import { listOrders } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { ORDER_STATUS, PAYMENT_METHOD, type OrderStatus } from '@/lib/order-status';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Đơn hàng' };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('don-hang');
  const query = await searchParams;
  const raw = query['trang-thai'];
  const status = raw === 'refund' || (raw && Object.hasOwn(ORDER_STATUS, raw)) ? raw as OrderStatus | 'refund' : undefined;
  const q = query.q?.slice(0, 80);
  const data = await listOrders({ status, q, page: Number.parseInt(query.trang ?? '1') || 1 });
  const href = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries({ 'trang-thai': status, q, ...changes }).filter((e): e is [string, string] => Boolean(e[1])));
    return `/admin/don-hang${params.size ? `?${params}` : ''}`;
  };
  const tabs: [string | undefined, string][] = [[undefined, 'Tất cả'], ...Object.entries(ORDER_STATUS) as [string, string][], ['refund', 'Cần hoàn tiền']];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Đơn hàng</h1><a href="/api/admin/don-hang" className="btn btn-line btn-small" download>Tải file CSV</a></div>
      <nav aria-label="Trạng thái đơn" className="mb-4 flex gap-1 overflow-x-auto">{tabs.map(([value, label]) => <Link key={label} href={href({ 'trang-thai': value, trang: undefined })} aria-current={status === value ? 'page' : undefined} className={`rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap ${status === value ? 'bg-night text-white' : 'bg-card hover:bg-star-soft'}`}>{label}</Link>)}</nav>
      <form className="mb-5 flex max-w-md gap-2">{status && <input type="hidden" name="trang-thai" value={status} />}<input type="search" name="q" defaultValue={q} placeholder="Mã đơn, email, số điện thoại, người nhận" aria-label="Tìm đơn hàng" className="input" /><button className="btn btn-dark">Tìm</button></form>
      {data.items.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin">
        <thead><tr><th>Mã đơn</th><th>Ngày đặt</th><th>Người nhận</th><th>Thanh toán</th><th>Trạng thái</th><th className="text-right">Tổng tiền</th></tr></thead>
        <tbody>{data.items.map(o => <tr key={o.id} className="hover:bg-star-soft/50">
          <td><Link href={`/admin/don-hang/${o.id}`} className="link">{o.code}</Link></td><td className="whitespace-nowrap">{formatDateTime(o.createdAt)}</td><td>{o.receiver}<span className="block text-ink-soft">{o.phone}</span></td>
          <td><span className="block whitespace-nowrap">{PAYMENT_METHOD[o.paymentMethod]}</span><Badge status={o.paymentStatus} /></td><td><Badge status={o.status} /></td><td className="text-right font-semibold whitespace-nowrap tabular-nums">{money(o.total)}</td></tr>)}</tbody>
      </table></div> : <Empty title="Không có đơn hàng nào">{q || status ? 'Thử bỏ bớt điều kiện lọc.' : 'Đơn hàng mới sẽ hiện ở đây.'}</Empty>}
      <Pager page={data.page} pages={data.pages} href={p => href({ trang: String(p) })} />
    </>
  );
}
