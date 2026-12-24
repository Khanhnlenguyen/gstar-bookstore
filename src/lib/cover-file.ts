import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { smallCover } from './cover';
import type { DB } from './db';
import { images } from './db/schema';

/** Nội dung tệp ảnh bìa, từ thư mục public hoặc từ ảnh quản trị viên tải lên */
export async function coverFile(db: DB, image: string, small = false): Promise<Buffer | null> {
  const uploaded = image.match(/^\/api\/anh\/([\w-]+)/)?.[1];
  if (uploaded) return (await db.select({ data: images.data }).from(images).where(eq(images.id, uploaded)))[0]?.data ?? null;
  const file = (small ? smallCover(image) : image).match(/^\/sach\/((?:nho\/)?[\w-]+\.webp)$/)?.[1];
  return file ? readFile(path.join(process.cwd(), 'public', 'sach', file)).catch(() => null) : null;
}
