import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ReturnForm } from '@/components/return-form';
import { Empty, PageTitle } from '@/components/ui';
import { getDb } from '@/lib/db';
import { findOrder } from '@/lib/find-order';
import { returnable, returnDeadline } from '@/lib/services/returns';
import { formatDate } from '@/lib/text';

export const metadata: Metadata = { title: 'Đổi trả sách', robots: { index: false }, referrer: 'no-referrer' };
type Props = { params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReturnPage({ params, searchParams }: Props) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const key = typeof query.key === 'string' ? query.key : undefined;
  const order = await findOrder(code, key);
  if (!order) notFound();
  const { items, shipping } = await returnable(await getDb(), order);
  const back = `/don-hang/${order.code}${key ? `?key=${encodeURIComponent(key)}` : ''}`;
  const until = returnDeadline(order);
  const closed = order.status !== 'completed' ? 'Đơn hàng chưa giao xong' : until < new Date() ? 'Đã hết hạn đổi trả' : items.every(i => !i.left) ? 'Mọi cuốn trong đơn đã có yêu cầu đổi trả' : null;
  return (
    <div className="wrap max-w-5xl pt-10">
      <Link href={back} className="link text-sm">Đơn hàng {order.code}</Link>
      <div className="mt-2"><PageTitle note={closed ? undefined : `Bạn gửi yêu cầu được đến hết ngày ${formatDate(until)}. Nhà sách trả lời ở trang đơn hàng.`}>Đổi trả sách</PageTitle></div>
      {closed ? <Empty title={closed}><Link href={back} className="btn btn-primary mt-3">Về đơn hàng</Link></Empty>
        : <ReturnForm code={order.code} accessKey={key} items={items.map(({ bookId, title, image, left, back: money, quantity }) => ({ bookId, title, image, left, back: money, quantity }))} shipping={shipping} max={order.total - order.refunded} />}
    </div>
  );
}
