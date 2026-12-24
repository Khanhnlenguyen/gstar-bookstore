import { asc, eq } from 'drizzle-orm';
import { CalendarClock, Check, ExternalLink, Gift, PackageCheck, PackageOpen, RotateCcw, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cancelOrderAction, withdrawReturnAction } from '@/actions/shop';
import { CopyCode } from '@/components/copy-code';
import { ActionForm, SubmitButton } from '@/components/form';
import { PackingBox } from '@/components/packing-box';
import { PrintButton, Reorder } from '@/components/order-bits';
import { PayAgain } from '@/components/pay-again';
import { TruckRoad } from '@/components/tracking';
import { WaitMoney } from '@/components/wait-money';
import { Badge } from '@/components/ui';
import { getDb } from '@/lib/db';
import { orderEvents, orderItems } from '@/lib/db/schema';
import { bankConfig, mailConfig, sepayConfig } from '@/lib/env';
import { findOrder } from '@/lib/find-order';
import { PAYMENT_METHOD, RETURN_REASON, RETURN_STATUS } from '@/lib/order-status';
import { cancelExpiredOrders } from '@/lib/services/orders';
import { returnDeadline, returnsOf, type ReturnView } from '@/lib/services/returns';
import { shipmentOf } from '@/lib/services/shipping';
import { GHN_PROGRESS } from '@/lib/shipping/ghn';
import { smallCover } from '@/lib/cover';
import { formatDate, formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Đơn hàng', robots: { index: false }, referrer: 'no-referrer' };
type Props = { params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const key = typeof query.key === 'string' ? query.key : undefined;
  const db = await getDb();
  await cancelExpiredOrders(db);
  const order = await findOrder(code, key);
  if (!order) notFound();
  const [shipment, requests, items, events] = await Promise.all([
    shipmentOf(db, order.id), returnsOf(db, [order.id]),
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.id)),
  ]);
  const query_ = key ? `?key=${encodeURIComponent(key)}` : '';
  const canReturn = order.status === 'completed' && returnDeadline(order) > new Date();
  const online = order.paymentMethod === 'vnpay' || order.paymentMethod === 'momo';
  const waiting = order.paymentMethod !== 'cod' && order.paymentStatus === 'unpaid' && order.status === 'pending';
  const bank = bankConfig();
  const hidden = <><input type="hidden" name="code" value={order.code} />{key && <input type="hidden" name="key" value={key} />}</>;

  const [title, note] = order.status === 'cancelled' ? ['Đơn hàng đã hủy', order.paymentStatus === 'refund_needed' ? 'Nhà sách sẽ hoàn lại số tiền bạn đã trả.' : 'Sách đã được trả về kho.']
    : waiting ? ['Đơn hàng đang chờ thanh toán', query['ket-qua'] === 'that-bai' ? 'Lần thanh toán vừa rồi chưa thành công. Bạn chưa bị trừ tiền và có thể thử lại.' : query.loi ? 'Chưa kết nối được cổng thanh toán. Đơn hàng vẫn được giữ, bạn hãy thử lại.' : 'Sách được giữ cho bạn đến khi hết hạn thanh toán.']
      : query.moi || query['ket-qua'] ? ['Cảm ơn bạn đã đặt hàng', mailConfig() ? `Thông tin đơn hàng được gửi đến ${order.email}.` : `Hãy lưu mã đơn ${order.code}. Bạn dùng mã này cùng email đã nhập để tra cứu đơn khi cần.`] : [`Đơn hàng ${order.code}`, ''];

  return (
    <div className="wrap max-w-5xl pt-10">
      {query.moi && order.status !== 'cancelled' && <PackingBox code={order.code} covers={items.map(i => i.image)} gift={order.giftWrap} />}
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {note && <p className="mt-2 text-lg text-ink-soft">{note}</p>}
      <p className="mt-4 flex flex-wrap items-center gap-2"><span>Mã đơn <b data-testid="ma-don">{order.code}</b></span><Badge status={order.status} /><Badge status={order.paymentStatus} /></p>
      <div className="no-print mt-5 flex flex-wrap gap-3"><Reorder code={order.code} accessKey={key} />{canReturn && <Link href={`/don-hang/${order.code}/doi-tra${query_}`} className="btn btn-line"><RotateCcw size={17} aria-hidden />Đổi trả</Link>}<PrintButton /></div>
      {order.status !== 'cancelled' && <Steps status={order.status} />}
      {order.preorderAt && ['pending', 'confirmed'].includes(order.status) && <p className="mt-6 flex gap-3 rounded-2xl bg-star-soft px-5 py-4"><CalendarClock aria-hidden className="shrink-0" />Đơn đặt trước. Sách được giao sau ngày phát hành {formatDate(order.preorderAt)}.</p>}

      {shipment && order.status !== 'cancelled' && (
        <section className="mt-9" aria-labelledby="van-don">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><h2 id="van-don" className="text-2xl">{shipment.label}</h2><p className="text-ink-soft">{shipment.carrierName}{shipment.expectedAt && order.status === 'shipping' && `, dự kiến giao ngày ${formatDate(shipment.expectedAt)}`}</p></div>
            <p className="flex flex-wrap items-center gap-2"><CopyCode code={shipment.trackingCode} className="" note="Dán vào ô tra cứu của hãng vận chuyển." />{shipment.trackingUrl && <a href={shipment.trackingUrl} target="_blank" rel="noreferrer" className="btn btn-line btn-small">Xem ở trang của hãng<ExternalLink size={15} aria-hidden /></a>}</p>
          </div>
          <TruckRoad progress={order.status === 'completed' ? 1 : shipment.carrier === 'ghn' ? GHN_PROGRESS[shipment.status] ?? .5 : .5} label={shipment.label} />
          <ol className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">{[...shipment.events].reverse().slice(0, 8).map((e, i) => <li key={e.id} className={`flex gap-3 text-sm ${i ? 'text-ink-soft' : 'font-semibold'}`}><span aria-hidden className={`mt-1.5 size-2.5 shrink-0 rounded-full ${i ? 'bg-line' : 'bg-star ring-4 ring-star/30'}`} /><span>{e.note}<span className="block text-xs font-normal text-ink-soft">{formatDateTime(e.at)}</span></span></li>)}</ol>
        </section>
      )}

      {waiting && (
        <section className="no-print mt-8 rounded-3xl border-2 border-star bg-star-soft p-5 sm:p-7">
          <h2 className="text-2xl">Thanh toán {money(order.total)}</h2>
          {order.expiresAt && <p className="mt-1">Vui lòng thanh toán trước {formatDateTime(order.expiresAt)}. Quá hạn, đơn sẽ tự hủy.</p>}
          {online ? <PayAgain code={order.code} accessKey={key} label={`Trả tiền qua ${PAYMENT_METHOD[order.paymentMethod]}`} /> : bank ? (
            <div className="mt-5 flex flex-wrap gap-6">
              <img src={`https://img.vietqr.io/image/${encodeURIComponent(bank.bank)}-${encodeURIComponent(bank.account)}-qr_only.png?amount=${order.total}&addInfo=${order.code}`} alt={`Mã VietQR chuyển ${money(order.total)}, nội dung ${order.code}`} width={220} height={220} className="size-56 rounded-xl bg-white p-2" />
              <dl className="space-y-2"><Row k="Ngân hàng" v={bank.bank} /><Row k="Số tài khoản" v={bank.account} /><Row k="Chủ tài khoản" v={bank.holder} /><Row k="Số tiền" v={money(order.total)} /><Row k="Nội dung" v={order.code} /></dl>
            </div>
          ) : <p className="mt-3">Nhà sách sẽ liên hệ để hướng dẫn chuyển khoản.</p>}
          {!online && bank && sepayConfig() && <WaitMoney code={order.code} accessKey={key} />}
        </section>
      )}

      <div className="mt-8 grid items-start gap-10 md:grid-cols-[1fr_20rem]">
        <section>
          <h2 className="text-xl">Sách đã đặt</h2>
          <ul className="mt-3 border-t border-line">{items.map(i => (
            <li key={i.bookId} className="flex gap-4 border-b border-line py-4"><img src={smallCover(i.image)} alt="" className="h-20 w-[3.4rem] rounded-[2px_4px_4px_2px] object-cover" /><div className="grow"><Link href={`/sach/${i.slug}`} className="font-semibold hover:text-ruby">{i.title}</Link><p className="text-sm text-ink-soft">{i.quantity} x {money(i.price)}</p></div><span className="tabular-nums">{money(i.price * i.quantity)}</span></li>
          ))}</ul>
          <dl className="mt-4 ml-auto max-w-xs space-y-1.5 tabular-nums">
            <Sum k="Tạm tính" v={money(order.subtotal)} />{order.bundleDiscount > 0 && <Sum k={`Combo ${order.bundleNote}`} v={`-${money(order.bundleDiscount)}`} />}<Sum k="Phí giao hàng" v={order.shipping ? money(order.shipping) : 'Miễn phí'} />
            {order.giftWrap && <Sum k="Gói quà" v={money(order.giftFee)} />}
            {order.discount > 0 && <Sum k={`Mã ${order.voucherCode}`} v={`-${money(order.discount)}`} />}
            <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Tổng cộng</dt><dd className="text-ruby">{money(order.total)}</dd></div>
            {order.refunded > 0 && <Sum k="Đã hoàn" v={`-${money(order.refunded)}`} />}
          </dl>
          {requests.length > 0 && <Returns requests={requests} code={order.code} accessKey={key} />}
        </section>
        <aside className="space-y-8">
          <section><h2 className="text-xl">Giao đến</h2><p className="mt-2 leading-relaxed"><b>{order.receiver}</b>, {order.phone}<br />{order.address}</p>{order.note && <p className="mt-2 text-sm text-ink-soft">Ghi chú: {order.note}</p>}<p className="mt-2 text-sm">{PAYMENT_METHOD[order.paymentMethod]}</p></section>
          {order.giftWrap && <section className="rounded-2xl bg-ruby-soft p-5"><h2 className="flex items-center gap-2 text-xl"><Gift size={20} aria-hidden className="text-ruby" />Gói quà</h2>{order.giftMessage ? <p className="mt-2 font-display text-lg leading-relaxed break-words whitespace-pre-line italic">“{order.giftMessage}”</p> : <p className="mt-2 text-sm">Không kèm lời nhắn.</p>}</section>}
          <section><h2 className="text-xl">Quá trình</h2><ol className="mt-3 border-l-2 border-star">{events.map(e => <li key={e.id} className="relative pb-4 pl-4 last:pb-0 before:absolute before:top-2 before:-left-[5px] before:size-2 before:rounded-full before:bg-night"><p className="text-sm">{e.message}</p><p className="text-xs text-ink-soft">{formatDateTime(e.createdAt)}</p></li>)}</ol></section>
          {order.status === 'pending' && <ActionForm action={cancelOrderAction} confirm="Hủy đơn hàng này?">{hidden}<SubmitButton className="btn-line btn-small">Hủy đơn hàng</SubmitButton></ActionForm>}
        </aside>
      </div>
    </div>
  );
}

const STEPS = [['pending', 'Đã đặt', PackageOpen], ['confirmed', 'Đã xác nhận', Check], ['shipping', 'Đang giao', Truck], ['completed', 'Đã giao', PackageCheck]] as const;
function Steps({ status }: { status: (typeof STEPS)[number][0] | 'cancelled' }) {
  const at = STEPS.findIndex(([key]) => key === status);
  return (
    <ol className="no-print relative mt-9 grid grid-cols-4" aria-label="Tiến trình đơn hàng">
      <li aria-hidden className="absolute top-6 right-[12.5%] left-[12.5%] h-1 rounded-full bg-line"><div className="h-full rounded-full bg-star transition-[width] duration-1000" style={{ width: `${at / 3 * 100}%` }} /></li>
      {STEPS.map(([key, label, Icon], i) => <li key={key} aria-current={i === at ? 'step' : undefined} className={`relative grid justify-items-center gap-2 text-center text-sm ${i <= at ? 'font-semibold' : 'text-ink-soft'}`}><span className={`grid size-12 place-items-center rounded-full border-4 border-page ${i <= at ? 'bg-star text-night' : 'bg-line'} ${i === at && key === 'shipping' ? 'motion-safe:animate-bounce' : ''}`}><Icon size={20} aria-hidden /></span>{label}</li>)}
    </ol>
  );
}

function Returns({ requests, code, accessKey }: { requests: ReturnView[]; code: string; accessKey?: string }) {
  const steps = ['requested', 'approved', 'received', 'done'] as const;
  return (
    <section id="doi-tra" className="no-print mt-12 scroll-mt-24">
      <h2 className="text-xl">Đổi trả</h2>
      {requests.map(r => {
        const at = steps.indexOf(r.status as (typeof steps)[number]);
        return (
          <article key={r.id} className="mt-4 rounded-3xl border border-line p-5">
            <p className="flex flex-wrap items-center justify-between gap-2"><b>{r.kind === 'refund' ? 'Trả sách, hoàn tiền' : 'Đổi sách'}</b><span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${r.status === 'done' ? 'bg-leaf-soft text-leaf' : at < 0 ? 'bg-mist text-ink-soft' : 'bg-star-soft'}`}>{RETURN_STATUS[r.status]}</span></p>
            <p className="mt-1 text-sm text-ink-soft">{r.code}, gửi {formatDateTime(r.createdAt)}. {RETURN_REASON[r.reason]}.</p>
            {at >= 0 && <div aria-hidden className="mt-4 flex gap-1.5">{steps.map((s, i) => <span key={s} className={`h-1.5 grow rounded-full transition-colors duration-700 ${i <= at ? 'bg-star' : 'bg-line'}`} />)}</div>}
            <ul className="mt-4 space-y-1.5">{r.items.map(i => <li key={i.bookId} className="flex items-center gap-3 text-sm"><img src={smallCover(i.image)} alt="" className="h-12 w-8 rounded-sm object-cover" />{i.title} x {i.quantity}</li>)}</ul>
            <p className="mt-3 text-sm whitespace-pre-line">{r.detail}</p>
            {r.pictures.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.pictures.map((id, i) => { const src = `/api/anh-doi-tra/${id}${accessKey ? `?key=${encodeURIComponent(accessKey)}` : ''}`; return <a key={id} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Ảnh ${i + 1} khách gửi`} loading="lazy" className="size-20 rounded-xl object-cover" /></a>; })}</div>}
            {r.kind === 'refund' && r.status !== 'rejected' && r.status !== 'cancelled' && <p className="mt-3 text-sm font-semibold">{r.status === 'done' ? 'Đã hoàn' : 'Dự kiến hoàn'} {money(r.refundAmount)}</p>}
            {r.reply && <p className="mt-3 rounded-2xl bg-mist px-4 py-3 text-sm"><b>Nhà sách:</b> {r.reply}</p>}
            {['requested', 'approved'].includes(r.status) && <ActionForm action={withdrawReturnAction} confirm="Rút yêu cầu đổi trả này?" className="mt-4"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="code" value={code} />{accessKey && <input type="hidden" name="key" value={accessKey} />}<SubmitButton className="btn-line btn-small">Rút yêu cầu</SubmitButton></ActionForm>}
          </article>
        );
      })}
    </section>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div><dt className="text-sm text-ink-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>;
const Sum = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>;
