import { findOrder } from '@/lib/find-order';

/** Trang chờ chuyển khoản hỏi vài giây một lần để biết tiền đã về chưa */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const order = await findOrder((await params).code, new URL(request.url).searchParams.get('key') ?? undefined);
  return order ? Response.json({ status: order.status, payment: order.paymentStatus }, { headers: { 'Cache-Control': 'no-store' } }) : new Response(null, { status: 404 });
}
