import sharp from 'sharp';
import { coverFile } from '@/lib/cover-file';
import { getDb } from '@/lib/db';
import { books } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { currentPlayer } from '@/lib/player';
import { BLOCKS, bookOfDay, gameToday } from '@/lib/services/game';

export const dynamic = 'force-dynamic';

/** Ảnh bìa đã chia ô. Số ô do máy chủ quyết định theo số lượt đã đoán, nên không xem trước ảnh rõ hơn được. */
export async function GET() {
  const db = await getDb();
  const game = await gameToday(db, await currentPlayer());
  const [book] = await db.select({ image: books.image }).from(books).where(eq(books.id, await bookOfDay(db, game.day)));
  const file = book && await coverFile(db, book.image, true);
  if (!file) return new Response(null, { status: 404 });
  const width = BLOCKS[Math.min(game.level, BLOCKS.length - 1)]!;
  // Thu nhỏ còn đúng số ô, rồi phóng lại bằng ô vuông phẳng. Chi tiết đã mất hẳn nên không khôi phục được từ ảnh này.
  const tiny = await sharp(file).resize({ width, height: Math.round(width * 1.5), fit: 'cover' }).removeAlpha().png().toBuffer();
  const image = await sharp(tiny).resize({ width: 360, height: 540, fit: 'fill', kernel: 'nearest' }).png({ palette: true }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store' } });
}
