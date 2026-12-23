import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { orders, returnImages, returns } from '@/lib/db/schema';
import { findOrder } from '@/lib/find-order';

/** Ảnh khách gửi khi đổi trả: chỉ chủ đơn và nhân viên phụ trách đơn hàng xem được */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await getDb();
  const [row] = await db.select({ image: returnImages, code: orders.code }).from(returnImages).innerJoin(returns, eq(returns.id, returnImages.returnId)).innerJoin(orders, eq(orders.id, returns.orderId))
    .where(eq(returnImages.id, (await params).id.slice(0, 60)));
  if (!row || !await findOrder(row.code, new URL(request.url).searchParams.get('key') ?? undefined)) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.image.data), { headers: { 'Content-Type': row.image.mime, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
}
