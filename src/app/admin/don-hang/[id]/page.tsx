import { asc, desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { orderMoneyAction, orderStatusAction } from '@/actions/admin';
import { ActionForm, SubmitButton } from '@/components/form';
import { Badge } from '@/components/ui';
import { requireAdmin } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { orderEvents, orderItems, orders, payments } from '@/lib/db/schema';
import { NEXT_STATUS, ORDER_STATUS, PAYMENT_METHOD } from '@/lib/order-status';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Chi tiết đơn hàng' };
const ACTIONS = { confirmed: 'Xác nhận đơn', shipping: 'Bắt đầu giao', completed: 'Đã giao xong', cancelled: 'Hủy đơn', pending: '' } as const;

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number.parseInt((await params).id);
  if (!(id > 0 && id < 2 ** 31)) notFound();
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const [items, events, pays] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.id)),
    db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.id)),
  ]);
  const unpaid = order.paymentMethod !== 'cod' && order.paymentStatus === 'unpaid';
  const bankWaiting = order.paymentMethod === 'bank' && unpaid && order.status !== 'cancelled';
  return (
    <>
      <Link href="/admin/don-hang" className="link text-sm">Tất cả đơn hàng</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{order.code}</h1><Badge status={order.status} /><Badge status={order.paymentStatus} /></div>
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="panel">
            <h2 className="mb-3 text-xl">Xử lý đơn</h2>
            {unpaid && order.status === 'pending' && <p className="mb-3 text-sm text-ink-soft">Đơn trả trước chỉ xác nhận được sau khi đã nhận tiền.{order.expiresAt && ` Hạn thanh toán: ${formatDateTime(order.expiresAt)}.`}</p>}
            <div className="flex flex-wrap gap-3">
              {(bankWaiting || order.paymentStatus === 'refund_needed') && <ActionForm action={orderMoneyAction} confirm={bankWaiting ? `Đã nhận đủ ${money(order.total)}?` : `Đã hoàn ${money(order.total)} cho khách?`}><input type="hidden" name="id" value={id} /><SubmitButton className="btn-dark">{bankWaiting ? 'Đã nhận chuyển khoản' : 'Đã hoàn tiền'}</SubmitButton></ActionForm>}
              {NEXT_STATUS[order.status].map(next => <ActionForm key={next} action={orderStatusAction} confirm={next === 'cancelled' ? 'Hủy đơn hàng này? Sách sẽ được trả về kho.' : undefined}>
                <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={next} /><SubmitButton className={next === 'cancelled' ? 'btn-line' : 'btn-primary'} disabled={next !== 'cancelled' && unpaid}>{ACTIONS[next]}</SubmitButton></ActionForm>)}
              {!NEXT_STATUS[order.status].length && order.paymentStatus !== 'refund_needed' && <p>Đơn ở trạng thái “{ORDER_STATUS[order.status]}”, không cần xử lý thêm.</p>}
            </div>
          </section>
          <section className="panel">
            <h2 className="text-xl">Sách</h2>
            <ul className="mt-2 divide-y divide-line">{items.map(i => <li key={i.bookId} className="flex items-center gap-3 py-3"><img src={i.image} alt="" className="h-14 w-[2.4rem] rounded-sm object-cover" /><span className="grow">{i.title}<span className="block text-sm text-ink-soft">{i.quantity} x {money(i.price)}{i.flashItemId && ', giá flash sale'}</span></span><span className="tabular-nums">{money(i.price * i.quantity)}</span></li>)}</ul>
            <p className="mt-3 text-right text-sm text-ink-soft">Tạm tính {money(order.subtotal)}, phí giao {money(order.shipping)}{order.giftWrap && `, gói quà ${money(order.giftFee)}`}{order.discount > 0 && `, mã ${order.voucherCode} giảm ${money(order.discount)}`}</p><p className="text-right text-xl font-bold text-ruby">{money(order.total)}</p>
          </section>
          {pays.length > 0 && <section className="panel overflow-x-auto"><h2 className="mb-2 text-xl">Giao dịch trực tuyến</h2><table className="table-admin"><thead><tr><th>Mã gửi cổng</th><th>Mã của cổng</th><th>Thời gian</th><th>Kết quả</th></tr></thead><tbody>{pays.map(p => <tr key={p.id}><td>{p.txnRef}</td><td>{p.providerTxn || ''}</td><td className="whitespace-nowrap">{formatDateTime(p.createdAt)}</td><td>{{ pending: 'Chưa có kết quả', success: 'Thành công', failed: 'Không thành công' }[p.status]}</td></tr>)}</tbody></table></section>}
        </div>
        <div className="space-y-6">
          <section className="panel"><h2 className="text-xl">Khách hàng</h2><p className="mt-2 leading-relaxed"><b>{order.receiver}</b><br />{order.phone}<br /><a href={`mailto:${order.email}`} className="link break-all">{order.email}</a><br />{order.address}</p>{order.note && <p className="mt-3 rounded-xl bg-star-soft p-3 text-sm">{order.note}</p>}<p className="mt-2 text-sm text-ink-soft">{PAYMENT_METHOD[order.paymentMethod]}{!order.userId && ', khách không đăng nhập'}</p></section>
          {order.giftWrap && <section className="panel bg-ruby-soft!"><h2 className="text-xl">Gói quà</h2>{order.giftMessage ? <><p className="mt-1 text-sm">In lên thiệp:</p><p className="mt-2 font-display text-lg break-words whitespace-pre-line italic">“{order.giftMessage}”</p></> : <p className="mt-1">Gói quà, không kèm lời nhắn.</p>}</section>}
          <section className="panel"><h2 className="text-xl">Nhật ký</h2><ol className="mt-3 space-y-3">{events.map(e => <li key={e.id} className="text-sm">{e.message}<span className="block text-ink-soft">{formatDateTime(e.createdAt)}</span></li>)}</ol></section>
        </div>
      </div>
    </>
  );
}
