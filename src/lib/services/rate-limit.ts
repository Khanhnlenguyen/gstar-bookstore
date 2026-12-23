import { eq, sql } from 'drizzle-orm';
import { rateLimits } from '../db/schema';
import type { Tx } from '../db';
import { UserError } from '../errors';

/** Lưu trong CSDL vì trên Vercel mỗi yêu cầu có thể chạy ở một máy khác nhau */
export async function hitLimit(db: Tx, key: string, limit: number, seconds: number) {
  const reset = sql`now() + make_interval(secs => ${seconds})`;
  const [row] = await db.insert(rateLimits).values({ key, count: 1, resetAt: reset as unknown as Date })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${reset} else ${rateLimits.resetAt} end`,
      },
    }).returning();
  if (row && row.count > limit) {
    const minutes = Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 60_000));
    throw new UserError(`Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ${minutes} phút.`);
  }
}

export const clearLimit = (db: Tx, key: string) => db.delete(rateLimits).where(eq(rateLimits.key, key));
