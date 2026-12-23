import { lt } from 'drizzle-orm';
import { safeEqual } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { rateLimits, sessions, tokens } from '@/lib/db/schema';
import { sendOrderMail } from '@/lib/mail';
import { cancelExpiredOrders } from '@/lib/services/orders';

/** Vercel gọi mỗi ngày: hủy đơn quá hạn và dọn dữ liệu tạm */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && !safeEqual(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) return new Response(null, { status: 401 });
  const db = await getDb();
  const cancelled = await cancelExpiredOrders(db);
  for (const order of cancelled) await sendOrderMail(db, order, 'status');
  const now = new Date();
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(tokens).where(lt(tokens.expiresAt, now));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
  return Response.json({ cancelled: cancelled.length });
}
