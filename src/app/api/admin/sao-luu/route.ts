import { clientIp, requireAdmin } from '@/lib/auth';
import { makeBackup } from '@/lib/backup';
import { getDb } from '@/lib/db';
import { audit } from '@/lib/services/insight';
import { hitLimit } from '@/lib/services/rate-limit';
import { vnDay } from '@/lib/services/stars';

export const maxDuration = 60;

/** Tải toàn bộ dữ liệu, mã hóa bằng mật khẩu người dùng tự đặt. Gửi theo từng phần nên không vướng giới hạn dung lượng của Vercel. */
export async function POST(request: Request) {
  const me = await requireAdmin();
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) return Response.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 });
  const { password } = await request.json().catch(() => ({})) as { password?: unknown };
  if (typeof password !== 'string' || password.length < 12 || password.length > 200) return Response.json({ error: 'Mật khẩu sao lưu cần ít nhất 12 ký tự.' }, { status: 400 });
  const db = await getDb();
  try { await hitLimit(db, `sao-luu:${me.id}`, 10, 3600); } catch { return Response.json({ error: 'Bạn đã sao lưu quá nhiều lần. Hãy thử lại sau một giờ.' }, { status: 429 }); }
  const file = await makeBackup(db, password);
  await audit(db, me, 'Tải bản sao lưu', `${(file.length / 1024 / 1024).toFixed(1)} MB`, await clientIp());
  const PART = 512 * 1024;
  let at = 0;
  const body = new ReadableStream<Uint8Array>({ pull(out) { if (at >= file.length) return out.close(); out.enqueue(new Uint8Array(file.subarray(at, at + PART))); at += PART; } });
  return new Response(body, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="gstar-${vnDay()}.saoluu"`, 'Cache-Control': 'no-store' } });
}
