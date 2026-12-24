'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { clientIp, requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { currentPlayer } from '@/lib/player';
import { makeGuess, type GameView } from '@/lib/services/game';
import { hitLimit } from '@/lib/services/rate-limit';
import { markReading, setGoal } from '@/lib/services/reading';

export async function guessAction(bookId: number): Promise<{ view?: GameView; error?: string }> {
  let view: GameView | undefined;
  const { error } = await attempt(async () => {
    const db = await getDb();
    await hitLimit(db, `doan:${await clientIp()}`, 80, 600);
    view = await makeGuess(db, await currentPlayer(true), z.number().int().positive().parse(bookId));
    if (view.prize) revalidatePath('/tai-khoan', 'layout');
  });
  return error ? { error } : { view };
}

export async function readingAction(bookId: number, status: string, page?: number): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/ke-sach');
    const input = z.object({ bookId: z.number().int().positive(), status: z.enum(['cho', 'dang-doc', 'xong', 'bo']), page: z.number().int().min(0).max(10_000).optional() }).parse({ bookId, status, page });
    const now = await markReading(await getDb(), user.id, input.bookId, { status: input.status, page: input.page });
    revalidatePath('/tai-khoan/ke-sach');
    return { 'cho': 'Đã chuyển về kệ chưa đọc.', 'dang-doc': page === undefined ? 'Chúc bạn đọc vui.' : `Đã lưu đến trang ${page}.`, 'xong': 'Chúc mừng bạn đọc xong thêm một cuốn.', 'bo': 'Đã bỏ khỏi kệ.' }[now];
  });
}

export async function goalAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/ke-sach');
    const { goal } = read(z.object({ goal: fields.integer('Mục tiêu', 1, 365) }), form);
    await setGoal(await getDb(), user.id, goal);
    revalidatePath('/tai-khoan/ke-sach');
    return `Đã đặt mục tiêu ${goal} cuốn trong năm nay.`;
  });
}
