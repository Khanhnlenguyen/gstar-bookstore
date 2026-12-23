import { clientIp } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { logError } from '@/lib/services/insight';
import { hitLimit } from '@/lib/services/rate-limit';

/** Trình duyệt báo lỗi JavaScript mà khách gặp phải */
export async function POST(request: Request) {
  const data = await request.json().catch(() => null) as { message?: unknown; stack?: unknown; path?: unknown } | null;
  if (typeof data?.message !== 'string' || request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 400 });
  try {
    const db = await getDb();
    await hitLimit(db, `loi:${await clientIp()}`, 20, 3600);
    await logError(db, 'browser', { message: data.message, stack: typeof data.stack === 'string' ? data.stack : '', path: typeof data.path === 'string' ? data.path : '' });
  } catch { /* bỏ qua khi gửi quá nhiều */ }
  return new Response(null, { status: 204 });
}
