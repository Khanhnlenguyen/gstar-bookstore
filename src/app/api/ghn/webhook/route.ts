import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { safeEqual } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { ghnConfig } from '@/lib/env';
import { sendOrderMail } from '@/lib/mail';
import { applyNews } from '@/lib/services/shipping';
import { GHN_STATUS } from '@/lib/shipping/ghn';

/** GHN không ký dữ liệu, nên cửa hàng đặt một khóa riêng trong phần tiêu đề của webhook và đối chiếu ở đây */
export async function POST(request: Request) {
  const secret = ghnConfig()?.webhookSecret;
  if (!secret) return new Response(null, { status: 404 });
  if (!safeEqual(request.headers.get('x-gstar-key') ?? '', secret)) return new Response(null, { status: 401 });
  const data = await request.json().catch(() => null) as { OrderCode?: unknown; Type?: unknown; Status?: unknown; Time?: unknown; Reason?: unknown } | null;
  const status = String(data?.Status ?? '');
  if (!data || typeof data.OrderCode !== 'string') return new Response(null, { status: 400 });
  // Các loại tin khác (đổi cân nặng, đổi tiền thu hộ) không làm đổi trạng thái giao hàng
  if (!Object.hasOwn(GHN_STATUS, status) || !['switch_status', 'create', ''].includes(String(data.Type ?? '').toLowerCase())) return Response.json({ ok: true });
  const at = new Date(String(data.Time ?? ''));
  const time = Number.isNaN(at.getTime()) ? new Date() : new Date(Math.min(at.getTime(), Date.now()));
  const reason = typeof data.Reason === 'string' && data.Reason ? `${GHN_STATUS[status]}. Lý do: ${data.Reason.slice(0, 200)}` : undefined;
  const db = await getDb();
  const order = await applyNews(db, { trackingCode: data.OrderCode, status, at: time, note: reason, key: createHash('sha256').update(`${data.Type}|${status}|${data.Time}`).digest('hex').slice(0, 24) });
  if (order) after(() => sendOrderMail(db, order, 'status'));
  return Response.json({ ok: true });
}
