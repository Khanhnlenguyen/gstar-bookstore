import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { images } from '@/lib/db/schema';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [image] = await (await getDb()).select().from(images).where(eq(images.id, (await params).id.slice(0, 40)));
  if (!image) return new Response('Không tìm thấy ảnh', { status: 404 });
  // Mỗi lần đổi ảnh có mã mới, nên trình duyệt được giữ ảnh cũ mãi mãi
  return new Response(new Uint8Array(image.data), { headers: { 'Content-Type': image.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
