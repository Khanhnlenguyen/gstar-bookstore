import { lt } from 'drizzle-orm';
import { safeEqual } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { rateLimits, sessions, tokens } from '@/lib/db/schema';
import { sendOrderMail } from '@/lib/mail';
import { remindCarts } from '@/lib/remind';
import { forgetOldGuesses } from '@/lib/services/game';
import { forgetOldTracks } from '@/lib/services/insight';
import { cancelExpiredOrders } from '@/lib/services/orders';
import { hitLimit } from '@/lib/services/rate-limit';
import { forgetOldQuotes } from '@/lib/services/shipping';

/** Vercel gọi mỗi ngày: hủy đơn quá hạn, nhắc giỏ hàng bỏ quên và dọn dữ liệu tạm */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && !safeEqual(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) return new Response(null, { status: 401 });
  const db = await getDb();
  // Chưa khai báo khóa thì ai cũng gọi được, nên chỉ cho chạy một lần trong mười phút
  if (!secret) { try { await hitLimit(db, 'cron', 1, 600); } catch { return new Response(null, { status: 429 }); } }
  const cancelled = await cancelExpiredOrders(db);
  for (const order of cancelled) await sendOrderMail(db, order, 'status');
  const now = new Date();
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(tokens).where(lt(tokens.expiresAt, now));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
  await forgetOldQuotes(db);
  await forgetOldTracks(db);
  await forgetOldGuesses(db);
  const reminded = await remindCarts(db);
  return Response.json({ cancelled: cancelled.length, reminded });
}
