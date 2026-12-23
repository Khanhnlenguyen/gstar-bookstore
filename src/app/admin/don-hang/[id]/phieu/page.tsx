import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PrintButton } from '@/components/order-bits';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { books, orderItems, orders } from '@/lib/db/schema';
import { PAYMENT_METHOD } from '@/lib/order-status';
import { getSettings } from '@/lib/settings';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Phiếu đóng gói' };

/** Phiếu bỏ vào thùng hàng: danh sách sách để nhặt, địa chỉ và lời nhắn in thiệp */
export default async function PackingSlip({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('don-hang');
  const id = Number.parseInt((await params).id);
  const db = await getDb();
  const [order] = id > 0 && id < 2 ** 31 ? await db.select().from(orders).where(eq(orders.id, id)) : [];
  if (!order) notFound();
  const [items, settings] = await Promise.all([db.select({ title: orderItems.title, quantity: orderItems.quantity, price: orderItems.price, isbn: books.isbn }).from(orderItems).innerJoin(books, eq(books.id, orderItems.bookId)).where(eq(orderItems.orderId, id)).orderBy(orderItems.title), getSettings()]);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return (
    <>
      <p className="no-print mb-5 flex flex-wrap items-center gap-4"><Link href={`/admin/don-hang/${id}`} className="link">Đơn {order.code}</Link><PrintButton /></p>
      <article className="phieu-in mx-auto max-w-3xl bg-white p-6 text-[#10231f] shadow-xl sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#10231f] pb-5"><div><p className="font-display text-2xl font-semibold">G-STAR Bookstore</p><p className="text-sm">{[settings.contactPhone, settings.contactEmail].filter(Boolean).join(', ')}</p></div><div className="text-right"><h1 className="text-xl">Phiếu đóng gói</h1><p className="font-mono text-lg font-bold">{order.code}</p><p className="text-sm">{formatDateTime(order.createdAt)}</p></div></header>
        <div className="grid gap-6 py-6 sm:grid-cols-2"><div><h2 className="text-sm font-semibold">Giao đến</h2><p className="mt-1 text-lg leading-relaxed"><b>{order.receiver}</b>, {order.phone}<br />{order.address}</p></div><div><h2 className="text-sm font-semibold">Thanh toán</h2><p className="mt-1">{PAYMENT_METHOD[order.paymentMethod]}</p><p className="mt-1 text-xl font-bold">{order.paymentStatus === 'paid' ? 'Không thu tiền' : `Thu ${money(order.total)}`}</p>{order.note && <p className="mt-2 text-sm">Ghi chú: {order.note}</p>}</div></div>
        <table className="w-full text-left"><thead><tr className="border-y border-[#10231f]"><th className="w-10 py-2"><span className="sr-only">Đã nhặt</span></th><th>Sách</th><th className="text-right">Số cuốn</th></tr></thead><tbody>{items.map(i => <tr key={i.title} className="border-b border-[#c9d6d1]"><td className="py-2.5"><span aria-hidden className="block size-5 border-2 border-[#10231f]" /></td><td>{i.title}{i.isbn && <span className="block text-xs">ISBN {i.isbn}</span>}</td><td className="text-right text-lg font-bold">{i.quantity}</td></tr>)}</tbody><tfoot><tr><td /><td className="py-3 font-semibold">Tổng số cuốn</td><td className="text-right text-lg font-bold">{count}</td></tr></tfoot></table>
        {order.giftWrap && <section className="mt-6 border-2 border-dashed border-[#d4144f] p-5"><h2 className="text-lg">Gói quà</h2><p className="mt-1 text-sm">{order.giftMessage ? 'In lời nhắn này lên thiệp:' : 'Không kèm lời nhắn.'}</p>{order.giftMessage && <p className="mt-2 font-display text-lg break-words whitespace-pre-line italic">{order.giftMessage}</p>}</section>}
      </article>
    </>
  );
}
