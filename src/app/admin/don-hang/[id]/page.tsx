import { asc, desc, eq } from 'drizzle-orm';
import { Printer, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { orderMoneyAction, orderStatusAction } from '@/actions/admin';
import { cancelShipmentAction, refreshShipmentAction, shipAction } from '@/actions/ops';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { Badge } from '@/components/ui';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { orderEvents, orderItems, orders, payments } from '@/lib/db/schema';
import { ghnConfig } from '@/lib/env';
import { NEXT_STATUS, nextLabel, ORDER_STATUS, PAYMENT_METHOD, RETURN_STATUS } from '@/lib/order-status';
import { returnsOf } from '@/lib/services/returns';
import { shipmentOf } from '@/lib/services/shipping';
import { GHN_CANCELLABLE } from '@/lib/shipping/ghn';
import { formatDate, formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Chi tiết đơn hàng' };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff('don-hang');
  const id = Number.parseInt((await params).id);
  if (!(id > 0 && id < 2 ** 31)) notFound();
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const [shipment, requests, items, events, pays] = await Promise.all([
    shipmentOf(db, id), returnsOf(db, [id]),
    db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.id)),
    db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.id)),
  ]);
  const ghn = Boolean(ghnConfig());
  const early = order.preorderAt && order.preorderAt > new Date();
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
              {NEXT_STATUS[order.status].map(next => <ActionForm key={next} action={orderStatusAction} confirm={next === 'cancelled' ? (order.status === 'shipping' ? 'Giao không thành công? Đơn sẽ bị hủy và sách được trả về kho.' : 'Hủy đơn hàng này? Sách sẽ được trả về kho.') : undefined}>
                <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={next} /><SubmitButton className={next === 'cancelled' || next === 'shipping' ? 'btn-line' : 'btn-primary'} disabled={next !== 'cancelled' && unpaid}>{next === 'shipping' ? 'Giao không cần vận đơn' : nextLabel(order.status, next)}</SubmitButton></ActionForm>)}
              {!NEXT_STATUS[order.status].length && order.paymentStatus !== 'refund_needed' && <p>Đơn ở trạng thái “{ORDER_STATUS[order.status]}”, không cần xử lý thêm.</p>}
              <Link href={`/admin/don-hang/${id}/phieu`} className="btn btn-line"><Printer size={17} aria-hidden />In phiếu đóng gói</Link>
            </div>
            {early && <p className="mt-4 rounded-xl bg-star-soft px-4 py-3 text-sm">Đơn đặt trước, sách phát hành ngày {formatDate(order.preorderAt!)}.</p>}
          </section>
          {order.status === 'confirmed' && !shipment && (
            <section className="panel">
              <h2 className="text-xl">Vận chuyển</h2>
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <div><h3 className="font-sans font-semibold">Giao Hàng Nhanh</h3>
                  {ghn ? <><p className="mt-1 mb-4 text-sm text-ink-soft">{order.paymentStatus === 'paid' ? 'Khách đã trả tiền nên không thu hộ' : `Thu hộ ${money(order.total)}`}. Trạng thái giao hàng tự cập nhật.</p><ActionForm action={shipAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="carrier" value="ghn" /><SubmitButton><Truck size={18} aria-hidden />Tạo vận đơn GHN</SubmitButton></ActionForm></>
                    : <p className="mt-1 text-sm text-ink-soft">Chưa nối tài khoản GHN. {me.role === 'admin' && <Link href="/admin/ket-noi" className="link">Xem cách bật</Link>}</p>}</div>
                <ActionForm action={shipAction} className="grid gap-3"><h3 className="font-sans font-semibold">Hãng khác hoặc tự giao</h3><input type="hidden" name="id" value={id} /><Field name="carrierName" label="Tên hãng" maxLength={60} placeholder="Ví dụ: Viettel Post" /><Field name="trackingCode" label="Mã vận đơn" maxLength={60} /><Field name="trackingUrl" label="Liên kết theo dõi (không bắt buộc)" type="url" maxLength={300} placeholder="https://" /><SubmitButton className="btn-dark w-fit">Lưu và bắt đầu giao</SubmitButton></ActionForm>
              </div>
            </section>
          )}
          {shipment && (
            <section className="panel">
              <h2 className="text-xl">Vận chuyển</h2><p className="mt-2"><b>{shipment.label}</b>, {shipment.carrierName}, mã <span className="font-mono">{shipment.trackingCode}</span></p><p className="text-sm text-ink-soft">{shipment.fee > 0 && `Phí trả cho hãng ${money(shipment.fee)}. `}{shipment.expectedAt && `Dự kiến giao ngày ${formatDate(shipment.expectedAt)}.`}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {shipment.carrier === 'ghn' && ghn && <><a href={`/api/admin/van-don/${id}`} target="_blank" rel="noreferrer" className="btn btn-dark btn-small"><Printer size={16} aria-hidden />In tem vận đơn</a><ActionForm action={refreshShipmentAction}><input type="hidden" name="id" value={id} /><SubmitButton className="btn-line btn-small">Cập nhật trạng thái</SubmitButton></ActionForm></>}
                {shipment.trackingUrl && <a href={shipment.trackingUrl} target="_blank" rel="noreferrer" className="btn btn-line btn-small">Xem ở trang của hãng</a>}
                {order.status === 'shipping' && (shipment.carrier === 'khac' || GHN_CANCELLABLE.includes(shipment.status)) && <ActionForm action={cancelShipmentAction} confirm="Hủy vận đơn này? Đơn sẽ trở về trạng thái đã xác nhận."><input type="hidden" name="id" value={id} /><SubmitButton className="btn-line btn-small">Hủy vận đơn</SubmitButton></ActionForm>}
              </div>
              <ol className="mt-5 space-y-2 border-t border-line pt-4 text-sm">{[...shipment.events].reverse().map(e => <li key={e.id} className="flex flex-wrap justify-between gap-x-4"><span>{e.note}</span><span className="text-ink-soft">{formatDateTime(e.at)}</span></li>)}</ol>
            </section>
          )}
          {requests.length > 0 && <section className="panel"><h2 className="text-xl">Đổi trả</h2><ul className="mt-3 space-y-2">{requests.map(r => <li key={r.id}><Link href={`/admin/doi-tra?ma=${r.code}`} className="link">{r.code}</Link>, {RETURN_STATUS[r.status].toLowerCase()}</li>)}</ul></section>}
          <section className="panel">
            <h2 className="text-xl">Sách</h2>
            <ul className="mt-2 divide-y divide-line">{items.map(i => <li key={i.bookId} className="flex items-center gap-3 py-3"><img src={i.image} alt="" className="h-14 w-[2.4rem] rounded-sm object-cover" /><span className="grow">{i.title}<span className="block text-sm text-ink-soft">{i.quantity} x {money(i.price)}{i.flashItemId && ', giá flash sale'}</span></span><span className="tabular-nums">{money(i.price * i.quantity)}</span></li>)}</ul>
            <p className="mt-3 text-right text-sm text-ink-soft">Tạm tính {money(order.subtotal)}{order.bundleDiscount > 0 && `, combo ${order.bundleNote} giảm ${money(order.bundleDiscount)}`}, phí giao {money(order.shipping)}{order.giftWrap && `, gói quà ${money(order.giftFee)}`}{order.discount > 0 && `, mã ${order.voucherCode} giảm ${money(order.discount)}`}</p><p className="text-right text-xl font-bold text-ruby">{money(order.total)}</p>{order.refunded > 0 && <p className="text-right text-sm">Đã hoàn {money(order.refunded)}</p>}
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
