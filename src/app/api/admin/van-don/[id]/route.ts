import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { shipments } from '@/lib/db/schema';
import { ghnConfig } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { ghnLabel } from '@/lib/shipping/ghn';

/** Mở tem vận đơn của GHN để in. Mã mở tem chỉ sống 30 phút nên được tạo ngay lúc bấm. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireStaff('don-hang');
  const id = Number.parseInt((await params).id);
  const config = ghnConfig();
  const [shipment] = id > 0 && id < 2 ** 31 ? await (await getDb()).select().from(shipments).where(eq(shipments.orderId, id)) : [];
  if (!config || shipment?.carrier !== 'ghn') return new Response('Đơn này không có vận đơn GHN.', { status: 404 });
  let url: string;
  try { url = await ghnLabel(config, shipment.trackingCode); } catch (error) { return new Response(error instanceof UserError ? error.message : 'Chưa lấy được tem vận đơn.', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  redirect(url);
}
