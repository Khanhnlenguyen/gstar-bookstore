import type { Metadata } from 'next';
import Link from 'next/link';
import { StockTabs } from '@/components/stock-tabs';
import { Empty, Pager } from '@/components/ui';
import { stockList } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { money } from '@/lib/text';

export const metadata: Metadata = { title: 'Kho hàng' };

export default async function AdminStock({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('kho');
  const query = await searchParams;
  const q = query.q?.slice(0, 80);
  const low = query['sap-het'] === '1';
  const data = await stockList({ q, low, page: Number.parseInt(query.trang ?? '1') || 1 });
  const facts: [string, string][] = [['Sách trong kho', `${data.sums.copies.toLocaleString('vi-VN')} cuốn`], ['Giá trị theo giá vốn', money(data.sums.value)], ['Đầu sách sắp hết', String(data.sums.low)], ['Chưa có giá vốn', `${data.sums.unpriced} đầu sách`]];
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Kho hàng</h1><Link href="/admin/kho/phieu-nhap/moi" className="btn btn-primary">Nhập hàng</Link></div>
      <StockTabs at="ton" />
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line xl:grid-cols-4">{facts.map(([k, v]) => <div key={k} className="bg-card p-4"><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 text-xl font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <form className="mb-5 flex flex-wrap items-center gap-3"><input type="search" name="q" defaultValue={q} placeholder="Tên sách hoặc tác giả" aria-label="Tìm sách trong kho" className="input max-w-sm" /><label className="flex items-center gap-2"><input type="checkbox" name="sap-het" value="1" defaultChecked={low} className="size-5 accent-emerald dark:accent-star" />Chỉ sách sắp hết</label><button className="btn btn-dark">Lọc</button></form>
      {data.items.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin"><thead><tr><th>Sách</th><th>Tồn kho</th><th className="text-right">Giá vốn</th><th className="text-right">Giá bán</th><th className="text-right">Lãi mỗi cuốn</th><th><span className="sr-only">Nhập thêm</span></th></tr></thead>
        <tbody>{data.items.map(b => { const part = Math.min(1, b.stock / Math.max(1, b.lowStock * 4)); return (
          <tr key={b.id} className={b.active ? '' : 'bg-mist [&_img]:opacity-50'}><td><Link href={`/admin/kho/${b.id}`} className="flex min-w-56 items-center gap-3 hover:text-ruby"><img src={b.image} alt="" className="h-12 w-8 rounded-sm object-cover" />{b.title}</Link></td>
            <td className="min-w-36"><b className={`tabular-nums ${b.stock <= b.lowStock ? 'text-ruby' : ''}`}>{b.stock}</b>{b.stock <= b.lowStock && <span className="ml-2 text-ruby">{b.stock ? 'Sắp hết' : 'Hết hàng'}</span>}<span aria-hidden className="mt-1 block h-1.5 w-28 overflow-hidden rounded-full bg-line"><span className={`block h-full rounded-full ${b.stock <= b.lowStock ? 'bg-ruby' : 'bg-leaf'}`} style={{ width: `${part * 100}%` }} /></span></td>
            <td className="text-right whitespace-nowrap tabular-nums">{b.cost ? money(b.cost) : 'Chưa có'}</td><td className="text-right whitespace-nowrap tabular-nums">{money(b.price)}</td><td className="text-right whitespace-nowrap tabular-nums">{b.cost ? money(b.price - b.cost) : ''}</td><td className="text-right"><Link href={`/admin/kho/phieu-nhap/moi?sach=${b.id}`} className="btn btn-line btn-small" aria-label={`Nhập thêm ${b.title}`}>Nhập thêm</Link></td></tr>); })}</tbody></table></div> : <Empty title="Không tìm thấy sách" />}
      <Pager page={data.page} pages={data.pages} href={p => `/admin/kho?${new URLSearchParams({ ...(q ? { q } : {}), ...(low ? { 'sap-het': '1' } : {}), trang: String(p) })}`} />
    </>
  );
}
