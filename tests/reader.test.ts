import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/lib/db';
import { books, dailyBooks, dailyGuesses, readings, starEvents, users, type User } from '@/lib/db/schema';
import { bookOfDay, forgetOldGuesses, gameToday, makeGuess, PRIZES, TRIES } from '@/lib/services/game';
import { changeStatus, placeOrder } from '@/lib/services/orders';
import { markReading, personaOf, setGoal, shelfOf, yearInBooks } from '@/lib/services/reading';
import { bookBySlug, freshDb, orderInput } from './helpers';

let pg: Awaited<ReturnType<typeof freshDb>>;
let db: DB;
let khach: User;
let ban: User;
beforeAll(async () => {
  pg = await freshDb();
  db = pg.db;
  [khach, ban] = await db.insert(users).values([{ name: 'Khánh', email: 'khach@example.com', passwordHash: 'x' }, { name: 'Bạn', email: 'ban@example.com', passwordHash: 'x' }]).returning() as [User, User];
}, 60_000);
afterAll(() => pg.close());

const at = (day: string, hour = 9) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00+07:00`);
const wrongs = async (answer: number, n: number) => (await db.select({ id: books.id }).from(books)).map(b => b.id).filter(id => id !== answer).slice(0, n);

describe('đoán sách mỗi ngày', () => {
  it('cả ngày một cuốn, 28 ngày đầu không lặp lại', async () => {
    const picks: number[] = [];
    for (let i = 0; i < 28; i++) picks.push(await bookOfDay(db, new Date(Date.UTC(2027, 2, 1 + i)).toISOString().slice(0, 10)));
    expect(new Set(picks).size).toBe(28);
    expect(await bookOfDay(db, '2027-03-05')).toBe(picks[4]);
    await db.update(books).set({ active: false }).where(eq(books.id, picks[4]!));
    expect(await bookOfDay(db, '2027-03-05')).toBe(picks[4]);
    await db.update(books).set({ active: true }).where(eq(books.id, picks[4]!));
  });

  it('chỉ lộ đáp án khi chơi xong, đoán đúng thì cộng sao một lần', async () => {
    const day = '2026-12-24';
    const answer = await bookOfDay(db, day);
    const [a, b] = await wrongs(answer, 2) as [number, number];
    let view = await makeGuess(db, { userId: khach.id }, a, at(day));
    expect([view.answer, view.over, view.level]).toEqual([null, false, 1]);
    expect(JSON.stringify(view)).not.toContain((await db.select().from(books).where(eq(books.id, answer)))[0]!.slug);
    await expect(makeGuess(db, { userId: khach.id }, a, at(day))).rejects.toThrow('đã đoán cuốn này');
    await expect(makeGuess(db, { userId: khach.id }, 999_999, at(day))).rejects.toThrow('Hãy chọn');
    await makeGuess(db, { userId: khach.id }, b, at(day));
    view = await makeGuess(db, { userId: khach.id }, answer, at(day));
    expect(view).toMatchObject({ won: true, over: true, prize: PRIZES[2], streak: 1, answer: { id: answer } });
    expect(view.guesses.at(-1)).toMatchObject({ category: 'dung', author: 'dung', pages: 'dung', price: 'dung' });
    await expect(makeGuess(db, { userId: khach.id }, a, at(day))).rejects.toThrow('đã chơi xong');
    const stars = await db.select().from(starEvents).where(and(eq(starEvents.userId, khach.id), eq(starEvents.kind, 'game')));
    expect(stars.map(s => s.amount)).toEqual([PRIZES[2]]);
  });

  it('gợi ý lớn hơn hay nhỏ hơn đúng chiều', async () => {
    const day = '2026-12-20';
    const answer = (await db.select().from(books).where(eq(books.id, await bookOfDay(db, day))))[0]!;
    const [guess] = await db.select().from(books).where(eq(books.id, (await wrongs(answer.id, 9))[8]!));
    const view = await makeGuess(db, { guest: 'g1' }, guess!.id, at(day));
    const side = (g: number, a: number) => g === a ? 'dung' : a > g ? 'hon' : 'kem';
    expect(view.guesses[0]).toMatchObject({ pages: side(guess!.pages, answer.pages), price: side(guess!.oldPrice, answer.oldPrice), category: guess!.categoryId === answer.categoryId ? 'dung' : 'sai' });
  });

  it('hết sáu lượt thì dừng và cho xem đáp án', async () => {
    const day = '2026-12-21';
    const answer = await bookOfDay(db, day);
    const list = await wrongs(answer, TRIES);
    let view = await gameToday(db, { guest: 'g2' }, at(day));
    for (const id of list) view = await makeGuess(db, { guest: 'g2' }, id, at(day));
    expect(view).toMatchObject({ won: false, over: true, prize: 0, level: TRIES, answer: { id: answer } });
    await expect(makeGuess(db, { guest: 'g2' }, answer, at(day))).rejects.toThrow('đã chơi xong');
  });

  it('khách thắng rồi mới đăng nhập vẫn nhận sao, nhưng chỉ một tài khoản', async () => {
    const day = '2026-12-25';
    const answer = await bookOfDay(db, day);
    await makeGuess(db, { guest: 'g3' }, answer, at(day));
    expect(await gameToday(db, { userId: khach.id, guest: 'g3' }, at(day))).toMatchObject({ won: true, prize: PRIZES[0], streak: 2 });
    expect(await gameToday(db, { userId: ban.id, guest: 'g3' }, at(day))).toMatchObject({ won: false, level: 0 });
    const mine = await db.select().from(starEvents).where(eq(starEvents.onceKey, `doan-${day}`));
    expect(mine.map(s => [s.userId, s.amount])).toEqual([[khach.id, PRIZES[0]]]);
  });

  it('hai lần bấm cùng lúc chỉ tính một lượt', async () => {
    const day = '2026-12-26';
    const answer = await bookOfDay(db, day);
    const result = await Promise.allSettled([makeGuess(db, { userId: ban.id }, answer, at(day)), makeGuess(db, { userId: ban.id }, answer, at(day))]);
    expect(result.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await db.select().from(dailyGuesses).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.userId, ban.id))))[0]!.guesses).toEqual([answer]);
  });

  it('dọn ván của khách, giữ ván của thành viên', async () => {
    await forgetOldGuesses(db, at('2027-01-10'));
    expect((await db.select().from(dailyGuesses)).every(g => g.userId)).toBe(true);
    expect((await db.select().from(dailyBooks)).length).toBeGreaterThan(28);
  });
});

describe('kệ sách và tổng kết năm', () => {
  it('sách đã nhận tự lên kệ, đọc hết trang cuối thì thành đã đọc', async () => {
    const [a, b] = [await bookBySlug(db, 'khong-gia-dinh'), await bookBySlug(db, 'cong-chua-nho')];
    const order = await placeOrder(db, await orderInput(db, [{ id: a.id, quantity: 1 }, { id: b.id, quantity: 2 }], { userId: khach.id }));
    expect(await shelfOf(db, khach.id)).toEqual([]);
    for (const step of ['confirmed', 'shipping', 'completed'] as const) await changeStatus(db, order.id, step);
    expect((await shelfOf(db, khach.id)).map(s => [s.id, s.status, s.bought])).toEqual(expect.arrayContaining([[a.id, 'cho', true], [b.id, 'cho', true]]));
    expect(await markReading(db, khach.id, a.id, { status: 'dang-doc', page: 40 })).toBe('dang-doc');
    expect(await markReading(db, khach.id, a.id, { status: 'dang-doc', page: a.pages + 50 })).toBe('xong');
    const [row] = await db.select().from(readings).where(and(eq(readings.userId, khach.id), eq(readings.bookId, a.id)));
    expect(row).toMatchObject({ status: 'xong', page: a.pages });
    expect(row!.finishedAt).not.toBeNull();
    expect(await markReading(db, khach.id, a.id, { status: 'dang-doc' })).toBe('dang-doc');
    expect((await db.select().from(readings).where(eq(readings.bookId, a.id)))[0]).toMatchObject({ page: 0, finishedAt: null });
    await markReading(db, khach.id, a.id, { status: 'xong' });
    await markReading(db, khach.id, b.id, { status: 'dang-doc', page: 10 });
    await markReading(db, khach.id, b.id, { status: 'bo' });
    expect((await shelfOf(db, khach.id)).find(s => s.id === b.id)).toMatchObject({ status: 'cho', page: 0 });
  });

  it('tổng kết đúng số cuốn, số trang và tiền tiết kiệm, không lẫn người khác', async () => {
    const [a, b] = [await bookBySlug(db, 'khong-gia-dinh'), await bookBySlug(db, 'cong-chua-nho')];
    const year = new Date().getFullYear();
    await setGoal(db, khach.id, 5);
    const me = (await db.select().from(users).where(eq(users.id, khach.id)))[0]!;
    const recap = await yearInBooks(db, me, year);
    expect(recap).toMatchObject({ orders: 1, copies: 3, titles: 2, pages: a.pages + b.pages * 2, finished: 1, goal: 5 });
    expect(recap.saved).toBeGreaterThanOrEqual(0);
    expect(recap.covers).toHaveLength(2);
    expect(await yearInBooks(db, ban, year)).toMatchObject({ copies: 0, finished: 0, topCategory: null, hour: null });
    expect(await yearInBooks(db, me, year - 1)).toMatchObject({ copies: 0, orders: 0 });
    await expect(setGoal(db, khach.id, 1000)).rejects.toThrow('Mục tiêu');
  });

  it('kiểu người đọc theo điều nổi bật nhất', () => {
    const base = { copies: 3, titles: 3, pages: 600, finished: 1, reviews: 0, checkins: 0, wins: 0, hour: 15, topCategory: { name: 'Văn học Việt Nam', share: 50 } };
    expect(personaOf({ ...base, copies: 0, titles: 0, finished: 0 }).name).toBe('Người gác cửa thư viện');
    expect(personaOf({ ...base, hour: 23 }).name).toBe('Cú đêm bên kệ sách');
    expect(personaOf({ ...base, topCategory: { name: 'Manga - Comic', share: 80 } }).name).toBe('Nhà sưu tầm manga');
    expect(personaOf(base).name).toBe('Người đọc thong thả');
  });
});
