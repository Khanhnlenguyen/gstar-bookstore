import { asc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cancelOrderAction } from '@/actions/shop';
import { ActionForm, SubmitButton } from '@/components/form';
import { PayAgain } from '@/components/pay-again';
import { Badge } from '@/components/ui';
import { getDb } from '@/lib/db';
import { orderEvents, orderItems } from '@/lib/db/schema';
import { bankConfig } from '@/lib/env';
import { findOrder } from '@/lib/find-order';
import { PAYMENT_METHOD } from '@/lib/order-status';
import { cancelExpiredOrders } from '@/lib/services/orders';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Đơn hàng', robots: { index: false }, referrer: 'no-referrer' };
type Props = { params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const key = typeof query.key === 'string' ? query.key : undefined;
  const db = await getDb();
  await cancelExpiredOrders(db);
  const order = await findOrder(code, key);
  if (!order) notFound();
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.id)),
  ]);
  const online = order.paymentMethod === 'vnpay' || order.paymentMethod === 'momo';
  const waiting = order.paymentMethod !== 'cod' && order.paymentStatus === 'unpaid' && order.status === 'pending';
  const bank = bankConfig();
  const hidden = <><input type="hidden" name="code" value={order.code} />{key && <input type="hidden" name="key" value={key} />}</>;

  const [title, note] = order.status === 'cancelled' ? ['Đơn hàng đã hủy', order.paymentStatus === 'refund_needed' ? 'Nhà sách sẽ hoàn lại số tiền bạn đã trả.' : 'Sách đã được trả về kho.']
    : waiting ? ['Đơn hàng đang chờ thanh toán', query['ket-qua'] === 'that-bai' ? 'Lần thanh toán vừa rồi chưa thành công. Bạn chưa bị trừ tiền và có thể thử lại.' : query.loi ? 'Chưa kết nối được cổng thanh toán. Đơn hàng vẫn được giữ, bạn hãy thử lại.' : 'Sách được giữ cho bạn đến khi hết hạn thanh toán.']
      : query.moi || query['ket-qua'] ? ['Cảm ơn bạn đã đặt hàng', `Thông tin đơn hàng được gửi đến ${order.email}.`] : [`Đơn hàng ${order.code}`, ''];

  return (
    <div className="wrap max-w-5xl pt-10">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {note && <p className="mt-2 text-lg text-cocoa-soft">{note}</p>}
      <p className="mt-4 flex flex-wrap items-center gap-2"><span>Mã đơn <b data-testid="ma-don">{order.code}</b></span><Badge status={order.status} /><Badge status={order.paymentStatus} /></p>

      {waiting && (
        <section className="mt-6 border-2 border-star bg-star-soft p-5 sm:p-6">
          <h2 className="text-2xl">Thanh toán {money(order.total)}</h2>
          {order.expiresAt && <p className="mt-1">Vui lòng thanh toán trước {formatDateTime(order.expiresAt)}. Quá hạn, đơn sẽ tự hủy.</p>}
          {online ? <PayAgain code={order.code} accessKey={key} label={`Trả tiền qua ${PAYMENT_METHOD[order.paymentMethod]}`} /> : bank ? (
            <div className="mt-5 flex flex-wrap gap-6">
              <img src={`https://img.vietqr.io/image/${encodeURIComponent(bank.bank)}-${encodeURIComponent(bank.account)}-qr_only.png?amount=${order.total}&addInfo=${order.code}`} alt={`Mã VietQR chuyển ${money(order.total)}, nội dung ${order.code}`} width={220} height={220} className="size-56 bg-white p-2" />
              <dl className="space-y-2"><Row k="Ngân hàng" v={bank.bank} /><Row k="Số tài khoản" v={bank.account} /><Row k="Chủ tài khoản" v={bank.holder} /><Row k="Số tiền" v={money(order.total)} /><Row k="Nội dung" v={order.code} /></dl>
            </div>
          ) : <p className="mt-3">Nhà sách sẽ liên hệ để hướng dẫn chuyển khoản.</p>}
        </section>
      )}

      <div className="mt-8 grid items-start gap-10 md:grid-cols-[1fr_20rem]">
        <section>
          <h2 className="text-xl">Sách đã đặt</h2>
          <ul className="mt-3 border-t border-line">{items.map(i => (
            <li key={i.bookId} className="flex gap-4 border-b border-line py-4"><img src={i.image} alt="" className="h-20 w-[3.4rem] object-cover" /><div className="grow"><Link href={`/sach/${i.slug}`} className="font-semibold hover:text-berry">{i.title}</Link><p className="text-sm text-cocoa-soft">{i.quantity} x {money(i.price)}</p></div><span className="tabular-nums">{money(i.price * i.quantity)}</span></li>
          ))}</ul>
          <dl className="mt-4 ml-auto max-w-xs space-y-1.5 tabular-nums">
            <Sum k="Tạm tính" v={money(order.subtotal)} /><Sum k="Phí giao hàng" v={order.shipping ? money(order.shipping) : 'Miễn phí'} />
            {order.discount > 0 && <Sum k={`Mã ${order.voucherCode}`} v={`-${money(order.discount)}`} />}
            <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Tổng cộng</dt><dd className="text-berry">{money(order.total)}</dd></div>
          </dl>
        </section>
        <aside className="space-y-8">
          <section><h2 className="text-xl">Giao đến</h2><p className="mt-2 leading-relaxed"><b>{order.receiver}</b>, {order.phone}<br />{order.address}</p>{order.note && <p className="mt-2 text-sm text-cocoa-soft">Ghi chú: {order.note}</p>}<p className="mt-2 text-sm">{PAYMENT_METHOD[order.paymentMethod]}</p></section>
          <section><h2 className="text-xl">Quá trình</h2><ol className="mt-3 border-l-2 border-star">{events.map(e => <li key={e.id} className="relative pb-4 pl-4 last:pb-0 before:absolute before:top-2 before:-left-[5px] before:size-2 before:rounded-full before:bg-cocoa"><p className="text-sm">{e.message}</p><p className="text-xs text-cocoa-soft">{formatDateTime(e.createdAt)}</p></li>)}</ol></section>
          {order.status === 'pending' && <ActionForm action={cancelOrderAction} confirm="Hủy đơn hàng này?">{hidden}<SubmitButton className="btn-line btn-small">Hủy đơn hàng</SubmitButton></ActionForm>}
        </aside>
      </div>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div><dt className="text-sm text-cocoa-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>;
const Sum = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>;
