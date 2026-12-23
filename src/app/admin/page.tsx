import Link from 'next/link';
import { RevenueChart } from '@/components/revenue-chart';
import { dashboard, pendingWork } from '@/lib/admin-queries';
import { requireTeam } from '@/lib/auth';
import type { User } from '@/lib/db/schema';
import { can } from '@/lib/permissions';
import { bankConfig, ghnConfig, mailConfig, momoConfig, vnpayConfig } from '@/lib/env';
import { getDb } from '@/lib/db';
import { cancelExpiredOrders } from '@/lib/services/orders';
import { money } from '@/lib/text';

export default async function DashboardPage() {
  const me = await requireTeam();
  await cancelExpiredOrders(await getDb());
  if (me.role !== 'admin') return <StaffHome me={me} />;
  const [d, work] = await Promise.all([dashboard(), pendingWork()]);
  const tiles: [string, string, string][] = [
    ['Doanh thu đã nhận', money(d.revenue), '/admin/don-hang'], ['Đơn chờ xác nhận', String(d.status.pending ?? 0), '/admin/don-hang?trang-thai=pending'],
    ['Đơn đang xử lý', String((d.status.confirmed ?? 0) + (d.status.shipping ?? 0)), '/admin/don-hang?trang-thai=confirmed'], ['Khách hàng', String(d.customers), '/admin/khach-hang'],
  ];
  const missing = [!mailConfig() && 'email', !bankConfig() && 'chuyển khoản', !ghnConfig() && 'Giao Hàng Nhanh', !vnpayConfig() && 'VNPay', !momoConfig() && 'MoMo'].filter(Boolean);
  return (
    <>
      <h1 className="mb-6 text-3xl">Tổng quan</h1>
      <div className="space-y-3 empty:hidden">
        {d.refunds > 0 && <p className="rounded-2xl border-l-8 border-ruby bg-card p-4">Có {d.refunds} đơn cần hoàn tiền. <Link href="/admin/don-hang?trang-thai=refund" className="link">Xử lý</Link></p>}
        {work.returning > 0 && <p className="rounded-2xl border-l-8 border-ruby bg-card p-4">Có {work.returning} yêu cầu đổi trả đang xử lý. <Link href="/admin/doi-tra" className="link">Xem</Link></p>}
        {work.faults > 0 && <p className="rounded-2xl border-l-8 border-ruby bg-card p-4">Website ghi nhận {work.faults} lỗi chưa xử lý. <Link href="/admin/loi" className="link">Xem</Link></p>}
        {missing.length > 0 && <p className="rounded-2xl border-l-8 border-star bg-card p-4">Chưa bật {missing.join(', ')}. <Link href="/admin/ket-noi" className="link">Xem cách bật</Link></p>}
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">{tiles.map(([label, value, href]) => <li key={label}><Link href={href} className="panel block h-full transition duration-300 hover:-translate-y-1 hover:shadow-xl"><span className="text-sm text-ink-soft">{label}</span><span className="mt-1 block font-display text-2xl font-bold sm:text-3xl">{value}</span></Link></li>)}</ul>
      <section className="panel mt-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">Doanh thu 30 ngày qua</h2><Link href="/admin/bao-cao" className="link">Báo cáo đầy đủ</Link></div><RevenueChart days={d.days} /></section>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="panel"><h2 className="text-xl">Sách bán chạy</h2><BookList items={d.best.map(b => ({ ...b, note: `${b.sold} cuốn` }))} empty="Chưa bán được cuốn nào." /></section>
        <section className="panel"><h2 className="text-xl">Sắp hết hàng</h2><BookList items={d.low.map(b => ({ ...b, note: b.stock ? `Còn ${b.stock}` : 'Hết hàng' }))} empty="Không có sách nào sắp hết." /></section>
      </div>
    </>
  );
}

/** Nhân viên chỉ thấy những việc thuộc phần mình phụ trách */
async function StaffHome({ me }: { me: User }) {
  const work = await pendingWork();
  const tiles = ([
    ['don-hang', 'Đơn chờ xác nhận', work.pending, '/admin/don-hang?trang-thai=pending'], ['don-hang', 'Đổi trả đang xử lý', work.returning, '/admin/doi-tra'], ['don-hang', 'Chuyển khoản chưa rõ đơn', work.transfers, '/admin/giao-dich'],
    ['kho', 'Đầu sách sắp hết', work.low, '/admin/kho?sap-het=1'], ['noi-dung', 'Câu hỏi chưa trả lời', work.asked, '/admin/hoi-dap'], ['khach-hang', 'Góp ý chưa trả lời', work.unread, '/admin/gop-y'],
  ] as const).filter(([need]) => can(me, need));
  return (
    <>
      <h1 className="mb-6 text-3xl">Chào {me.name.split(' ').at(-1)}</h1>
      {tiles.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{tiles.map(([, label, value, href]) => <li key={label}><Link href={href} className="panel block h-full transition duration-300 hover:-translate-y-1 hover:shadow-xl"><span className="text-ink-soft">{label}</span><span className={`mt-1 block font-display text-4xl font-semibold ${value ? 'text-ruby' : ''}`}>{value}</span></Link></li>)}</ul>
        : <p className="text-ink-soft">Chọn một mục ở menu để bắt đầu.</p>}
    </>
  );
}

const BookList = ({ items, empty }: { items: { id: number; title: string; image: string; note: string }[]; empty: string }) => items.length
  ? <ul className="mt-3 divide-y divide-line">{items.map(b => <li key={b.id}><Link href={`/admin/sach/${b.id}`} className="flex items-center gap-3 py-2 hover:text-ruby"><img src={b.image} alt="" className="h-12 w-8 rounded-sm object-cover" /><span className="grow">{b.title}</span><span className="text-sm whitespace-nowrap text-ink-soft">{b.note}</span></Link></li>)}</ul>
  : <p className="mt-3 text-ink-soft">{empty}</p>;
