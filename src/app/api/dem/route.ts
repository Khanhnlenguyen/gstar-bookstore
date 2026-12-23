import { clientIp, getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { countSearch, countView, rememberView } from '@/lib/services/insight';
import { hitLimit } from '@/lib/services/rate-limit';

/** Đếm lượt xem trang và từ khóa tìm kiếm. Không đặt cookie, không lưu địa chỉ mạng. */
export async function POST(request: Request) {
  const data = await request.json().catch(() => null) as { path?: unknown; q?: unknown; total?: unknown; book?: unknown } | null;
  if (!data || request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 400 });
  try {
    const db = await getDb();
    const ip = await clientIp();
    await hitLimit(db, `dem:${ip}`, 300, 600);
    if (typeof data.path === 'string') await countView(db, data.path, ip, request.headers.get('user-agent') ?? '');
    if (typeof data.q === 'string') await countSearch(db, data.q, Math.max(0, Math.min(10_000, Number(data.total) || 0)));
    if (Number.isInteger(data.book) && Number(data.book) > 0) {
      const user = await getUser();
      if (user) await rememberView(db, user.id, Number(data.book));
    }
  } catch { /* đếm hụt một lượt không ảnh hưởng gì đến khách */ }
  return new Response(null, { status: 204 });
}
