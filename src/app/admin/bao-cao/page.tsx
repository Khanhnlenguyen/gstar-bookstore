import { TrendingDown, TrendingUp } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { TrendChart } from '@/components/trend-chart';
import { requireAdmin } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { PAYMENT_METHOD } from '@/lib/order-status';
import { salesReport } from '@/lib/services/insight';
import { money } from '@/lib/text';

export const metadata: Metadata = { title: 'Báo cáo' };
const RANGES = [7, 30, 90] as const;

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return <span className="text-sm text-ink-soft">Kỳ trước chưa có số liệu</span>;
  const part = (now - before) / Math.abs(before);
  const Icon = part < 0 ? TrendingDown : TrendingUp;
  return <span className={`flex items-center gap-1.5 text-sm ${part < 0 ? 'text-ruby' : 'text-leaf'}`}><Icon size={16} aria-hidden />{part < 0 ? 'Giảm' : 'Tăng'} {Math.abs(part * 100).toLocaleString('vi-VN', { maximumFractionDigits: 0 })}% so với kỳ trước</span>;
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const wanted = Number((await searchParams).ngay);
  const days = RANGES.find(r => r === wanted) ?? 30;
  const r = await salesReport(await getDb(), days);
  const margin = r.total.revenue ? r.total.profit / r.total.revenue * 100 : 0;
  const small: [string, string][] = [
    ['Trung bình mỗi đơn', money(r.total.average)], ['Giá vốn', money(r.total.cost)], ['Phí giao đã thu', money(r.total.shipping)], ['Đã giảm giá', money(r.total.discounts)], ['Đã hoàn', money(r.total.refunded)],
    ['Khách mới', String(r.newCustomers)], ['Lượt khách ghé', r.total.visits.toLocaleString('vi-VN')], ['Đơn hủy', `${r.cancelled} trên ${r.placed}`],
  ];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Báo cáo kinh doanh</h1><a href={`/api/admin/bao-cao?ngay=${days}`} download className="btn btn-line btn-small">Tải file CSV</a></div>
      <nav aria-label="Khoảng thời gian" className="mb-6 flex gap-1">{RANGES.map(n => <Link key={n} href={`/admin/bao-cao?ngay=${n}`} aria-current={n === days ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${n === days ? 'bg-night text-white dark:bg-star dark:text-night' : 'bg-card hover:bg-star-soft'}`}>{n} ngày qua</Link>)}</nav>
      {r.missingCost > 0 && <p className="mb-6 rounded-2xl border-l-8 border-star bg-card p-4">{r.missingCost} dòng sách đã bán chưa có giá vốn, nên lãi đang cao hơn thực tế. <Link href="/admin/kho" className="link">Nhập giá vốn ở trang Kho hàng</Link></p>}
      <ul className="grid gap-4 md:grid-cols-3">
        <li className="panel"><p className="text-ink-soft">Doanh thu</p><p className="my-1 font-display text-3xl font-semibold tabular-nums">{money(r.total.revenue)}</p><Change now={r.total.revenue} before={r.before.revenue} /></li>
        <li className="panel"><p className="text-ink-soft">Lãi gộp, {margin.toLocaleString('vi-VN', { maximumFractionDigits: 0 })}% doanh thu</p><p className="my-1 font-display text-3xl font-semibold tabular-nums">{money(r.total.profit)}</p><Change now={r.total.profit} before={r.before.profit} /></li>
        <li className="panel"><p className="text-ink-soft">Đơn đã thu tiền</p><p className="my-1 font-display text-3xl font-semibold tabular-nums">{r.total.orders}</p><Change now={r.total.orders} before={r.before.orders} /></li>
      </ul>
      <p className="mt-3 text-sm text-ink-soft">Lãi gộp là doanh thu trừ giá vốn của sách, chưa trừ phí trả cho hãng vận chuyển và chi phí khác. Tiền đã hoàn cho khách không được tính vào doanh thu.</p>
      <section className="panel mt-6"><h2 className="mb-4 text-xl">Doanh thu và lãi gộp theo ngày</h2><TrendChart title="Doanh thu và lãi gộp" unit="tien" days={r.days.map(d => d.day)} series={[{ name: 'Doanh thu', tone: 'green', values: r.days.map(d => d.revenue) }, { name: 'Lãi gộp', tone: 'orange', values: r.days.map(d => d.profit) }]} /></section>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">{small.map(([k, v]) => <div key={k} className="bg-card p-4"><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="panel min-w-0"><h2 className="mb-4 text-xl">Doanh thu theo thể loại</h2><Bars rows={r.byCategory.map(c => ({ label: c.name, value: c.revenue, text: money(c.revenue), note: `${c.quantity} cuốn` }))} /></section>
        <section className="panel min-w-0"><h2 className="mb-4 text-xl">Cách khách trả tiền</h2><Bars rows={r.methods.map(m => ({ label: PAYMENT_METHOD[m.method], value: m.revenue, text: money(m.revenue), note: `${m.orders} đơn` }))} /></section>
        <section className="panel min-w-0 xl:col-span-2"><h2 className="mb-3 text-xl">Mười cuốn mang về nhiều tiền nhất</h2>
          {r.topBooks.length ? <div className="relative overflow-x-auto"><table className="table-admin"><thead><tr><th>Sách</th><th className="text-right">Đã bán</th><th className="text-right">Doanh thu</th><th className="text-right">Lãi gộp</th></tr></thead><tbody>{r.topBooks.map(b => <tr key={b.id}><td><Link href={`/admin/kho/${b.id}`} className="flex min-w-52 items-center gap-3 hover:text-ruby"><img src={b.image} alt="" className="h-12 w-8 rounded-sm object-cover" />{b.title}</Link></td><td className="text-right tabular-nums">{b.quantity}</td><td className="text-right whitespace-nowrap tabular-nums">{money(b.revenue)}</td><td className="text-right whitespace-nowrap tabular-nums">{b.profit ? money(b.profit) : 'Chưa có giá vốn'}</td></tr>)}</tbody></table></div> : <Nothing />}</section>
        <section className="panel min-w-0 xl:col-span-2"><h2 className="mb-4 text-xl">Lượt khách ghé mỗi ngày</h2><TrendChart title="Lượt khách ghé" unit="nguoi" days={r.days.map(d => d.day)} series={[{ name: 'Khách', tone: 'green', values: r.days.map(d => d.visitors) }]} /></section>
        <section className="panel min-w-0"><h2 className="mb-3 text-xl">Khách tìm gì</h2>
          {r.searches.length ? <table className="table-admin"><thead><tr><th>Từ khóa</th><th className="text-right">Số lần</th><th className="text-right">Kết quả</th></tr></thead><tbody>{r.searches.map(s => <tr key={s.term}><td className="break-all">{s.term}</td><td className="text-right tabular-nums">{s.times}</td><td className={`text-right tabular-nums ${s.results ? '' : 'font-semibold text-ruby'}`}>{s.results || 'Không có sách'}</td></tr>)}</tbody></table> : <Nothing />}</section>
        <section className="panel min-w-0"><h2 className="mb-3 text-xl">Trang được xem nhiều</h2>
          {r.topPages.length ? <table className="table-admin"><thead><tr><th>Trang</th><th className="text-right">Lượt xem</th></tr></thead><tbody>{r.topPages.map(p => <tr key={p.path}><td className="break-all"><Link href={p.path} className="hover:text-ruby hover:underline">{p.path === '/' ? 'Trang chủ' : p.path}</Link></td><td className="text-right tabular-nums">{p.views.toLocaleString('vi-VN')}</td></tr>)}</tbody></table> : <Nothing />}</section>
      </div>
    </>
  );
}

const Nothing = () => <p className="py-6 text-ink-soft">Chưa có số liệu trong khoảng này.</p>;
function Bars({ rows }: { rows: { label: string; value: number; text: string; note: string }[] }) {
  if (!rows.length) return <Nothing />;
  const top = Math.max(...rows.map(r => r.value), 1);
  return <ul className="space-y-3.5">{rows.map(r => <li key={r.label}><p className="flex justify-between gap-3 text-sm"><span>{r.label} <span className="text-ink-soft">{r.note}</span></span><b className="tabular-nums">{r.text}</b></p><div aria-hidden className="mt-1.5 h-3"><div className="h-full rounded-r bg-[#0b7a55] dark:bg-[#1c9c76]" style={{ width: `${Math.max(1, r.value / top * 100)}%` }} /></div></li>)}</ul>;
}
