import { desc, eq, inArray } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Reorder } from '@/components/order-bits';
import { Badge, Empty } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { orderItems, orders } from '@/lib/db/schema';
import { cancelExpiredOrders } from '@/lib/services/orders';
import { smallCover } from '@/lib/cover';
import { formatDate, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Đơn hàng của tôi' };

export default async function OrdersPage() {
  const user = await requireUser('/tai-khoan');
  const db = await getDb();
  await cancelExpiredOrders(db);
  const mine = await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.id)).limit(100);
  const items = mine.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, mine.map(o => o.id))) : [];
  return (
    <>
      <h1 className="mb-6 text-3xl">Đơn hàng của tôi</h1>
      {mine.length ? <ul className="space-y-4">{mine.map(o => {
        const own = items.filter(i => i.orderId === o.id);
        return (
          <li key={o.id} className="rounded-2xl border border-line bg-card p-4 transition-shadow hover:shadow-lg sm:p-5">
            <div className="flex flex-wrap items-center gap-2"><b>{o.code}</b><span className="text-sm text-ink-soft">{formatDate(o.createdAt)}</span><span className="flex gap-1.5 sm:ml-auto"><Badge status={o.status} /><Badge status={o.paymentStatus} /></span></div>
            <div className="mt-4 flex flex-wrap items-end gap-4">
              <div className="flex gap-2">{own.slice(0, 5).map(i => <img key={i.bookId} src={smallCover(i.image)} alt={i.title} className="h-20 w-[3.4rem] rounded-[2px_4px_4px_2px] object-cover shadow" />)}</div>
              <div className="ml-auto text-right"><p className="text-sm text-ink-soft">{own.reduce((s, i) => s + i.quantity, 0)} cuốn</p><p className="text-lg font-bold text-ruby">{money(o.total)}</p></div>
              <div className="flex gap-2"><Reorder code={o.code} small /><Link href={`/don-hang/${o.code}`} className="btn btn-dark btn-small" aria-label={`Xem đơn ${o.code}`}>Xem đơn</Link></div>
            </div>
          </li>
        );
      })}</ul> : <Empty title="Bạn chưa có đơn hàng nào"><Link href="/sach" className="btn btn-primary mt-2">Chọn sách</Link></Empty>}
    </>
  );
}
