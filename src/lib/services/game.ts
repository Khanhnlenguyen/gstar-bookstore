import { and, desc, eq, inArray, isNull, lt, sql } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { books, categories, dailyBooks, dailyGuesses, starEvents } from '../db/schema';
import { UserError } from '../errors';
import { vnDay } from './stars';

/** Đoán sách mỗi ngày: sáu lượt, đoán càng sớm càng nhiều sao */
export const PRIZES = [20, 15, 12, 10, 8, 5] as const;
export const TRIES = PRIZES.length;
/** Số ô vuông theo chiều ngang của ảnh bìa sau mỗi lượt đoán sai */
export const BLOCKS = [5, 8, 12, 18, 27, 40] as const;

export type Player = { userId?: number; guest?: string };
export type Clue = 'dung' | 'sai' | 'hon' | 'kem';
export type GuessView = { id: number; slug: string; title: string; image: string; category: Clue; author: Clue; pages: Clue; price: Clue };
export type GameView = {
  day: string; level: number; guesses: GuessView[]; won: boolean; over: boolean; prize: number; nextAt: string;
  answer: { id: number; slug: string; title: string; author: string; image: string } | null;
  streak: number; wins: number[];
};

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);

/** Chọn một lần rồi ghi lại, để cả ngày mọi người đoán cùng một cuốn dù kho sách có thay đổi */
export async function bookOfDay(db: Tx, day: string): Promise<number> {
  const [kept] = await db.select().from(dailyBooks).where(eq(dailyBooks.day, day));
  if (kept) return kept.bookId;
  const all = (await db.select({ id: books.id }).from(books).where(eq(books.active, true)).orderBy(books.id)).map(b => b.id);
  if (!all.length) throw new UserError('Nhà sách chưa có sách để đoán.');
  const recent = new Set((await db.select({ id: dailyBooks.bookId }).from(dailyBooks).where(lt(dailyBooks.day, day)).orderBy(desc(dailyBooks.day)).limit(Math.floor(all.length * 0.7))).map(r => r.id));
  const pool = all.filter(id => !recent.has(id));
  let seed = 2166136261;
  for (const c of `gstar-${day}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  await db.insert(dailyBooks).values({ day, bookId: pool[seed % pool.length]! }).onConflictDoNothing();
  const [row] = await db.select().from(dailyBooks).where(eq(dailyBooks.day, day));
  return row!.bookId;
}

const keyOf = (who: Player) => who.userId ? `u${who.userId}` : who.guest ? `k${who.guest}` : '';
const facts = (db: Tx, ids: number[]) => db.select({ id: books.id, slug: books.slug, title: books.title, author: books.author, image: books.image, pages: books.pages, price: books.oldPrice, category: books.categoryId }).from(books).where(inArray(books.id, ids));
type Facts = Awaited<ReturnType<typeof facts>>[number];

const compare = (guess: number, answer: number): Clue => guess === answer ? 'dung' : answer > guess ? 'hon' : 'kem';
const authors = (text: string) => text.split(',').map(a => a.trim().toLowerCase());
function clue(guess: Facts, answer: Facts): GuessView {
  return {
    id: guess.id, slug: guess.slug, title: guess.title, image: guess.image,
    category: guess.category === answer.category ? 'dung' : 'sai',
    author: authors(guess.author).some(a => authors(answer.author).includes(a)) ? 'dung' : 'sai',
    pages: compare(guess.pages, answer.pages), price: compare(guess.price, answer.price),
  };
}

/** Khách chơi xong rồi mới đăng nhập thì ván chơi đi theo, và vẫn nhận được sao */
async function adoptGuest(tx: Tx, day: string, who: Player) {
  if (!who.userId || !who.guest) return;
  const [guest] = await tx.select().from(dailyGuesses).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.player, `k${who.guest}`), isNull(dailyGuesses.userId))).for('update');
  if (!guest) return;
  const moved = await tx.insert(dailyGuesses).values({ day, player: `u${who.userId}`, userId: who.userId, guesses: guest.guesses, won: guest.won }).onConflictDoNothing().returning();
  // Xóa ván của khách để không đăng nhập nhiều tài khoản mà nhận sao nhiều lần
  await tx.delete(dailyGuesses).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.player, guest.player)));
  if (moved.length && guest.won) await award(tx, who.userId, day, guest.guesses.length);
}
async function award(tx: Tx, userId: number, day: string, tries: number) {
  await tx.insert(starEvents).values({ userId, amount: PRIZES[tries - 1]!, kind: 'game', note: `Đoán đúng sách ngày ${day.split('-').reverse().slice(0, 2).join('/')}`, onceKey: `doan-${day}` }).onConflictDoNothing();
}

async function view(db: Tx, who: Player, day: string, answerId: number): Promise<GameView> {
  const player = keyOf(who);
  const [row] = player ? await db.select().from(dailyGuesses).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.player, player))) : [];
  const guesses = row?.guesses ?? [];
  const list = await facts(db, [...new Set([answerId, ...guesses])]);
  const answer = list.find(b => b.id === answerId)!;
  const won = row?.won ?? false;
  const over = won || guesses.length >= TRIES;
  const past = who.userId ? await db.select({ day: dailyGuesses.day, won: dailyGuesses.won, tries: sql<number>`jsonb_array_length(${dailyGuesses.guesses})`.mapWith(Number) }).from(dailyGuesses).where(eq(dailyGuesses.userId, who.userId)).orderBy(desc(dailyGuesses.day)).limit(400) : [];
  const winDays = new Set(past.filter(p => p.won).map(p => p.day));
  let streak = 0;
  for (let d = winDays.has(day) ? day : addDays(day, -1); winDays.has(d); d = addDays(d, -1)) streak++;
  return {
    day, level: guesses.length, won, over, prize: won ? PRIZES[guesses.length - 1]! : 0, streak,
    guesses: guesses.flatMap(id => { const g = list.find(b => b.id === id); return g ? [clue(g, answer)] : []; }),
    answer: over ? { id: answer.id, slug: answer.slug, title: answer.title, author: answer.author, image: answer.image } : null,
    nextAt: new Date(Date.parse(`${addDays(day, 1)}T00:00:00+07:00`)).toISOString(),
    wins: PRIZES.map((_, i) => past.filter(p => p.won && p.tries === i + 1).length),
  };
}

export async function gameToday(db: DB, who: Player, now = new Date()): Promise<GameView> {
  const day = vnDay(now);
  const answer = await bookOfDay(db, day);
  if (who.userId && who.guest) await db.transaction(tx => adoptGuest(tx, day, who));
  return view(db, who, day, answer);
}

export async function makeGuess(db: DB, who: Player, bookId: number, now = new Date()): Promise<GameView> {
  const player = keyOf(who);
  if (!player) throw new UserError('Trình duyệt đang chặn cookie nên chưa chơi được.');
  const day = vnDay(now);
  const answer = await bookOfDay(db, day);
  await db.transaction(async tx => {
    await adoptGuest(tx, day, who);
    await tx.insert(dailyGuesses).values({ day, player, userId: who.userId }).onConflictDoNothing();
    const [row] = await tx.select().from(dailyGuesses).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.player, player))).for('update');
    if (!row || row.won || row.guesses.length >= TRIES) throw new UserError('Hôm nay bạn đã chơi xong. Mai có cuốn mới.');
    const [book] = await tx.select({ id: books.id }).from(books).where(and(eq(books.id, bookId), eq(books.active, true)));
    if (!book && bookId !== answer) throw new UserError('Hãy chọn một cuốn trong danh sách.');
    if (row.guesses.includes(bookId)) throw new UserError('Bạn đã đoán cuốn này rồi.');
    const guesses = [...row.guesses, bookId];
    const won = bookId === answer;
    await tx.update(dailyGuesses).set({ guesses, won }).where(and(eq(dailyGuesses.day, day), eq(dailyGuesses.player, player)));
    if (won && who.userId) await award(tx, who.userId, day, guesses.length);
  });
  return view(db, who, day, answer);
}

/** Tên sách để gợi ý khi gõ. Không kèm thông tin nào khác để không lộ đáp án. */
export const guessTitles = (db: DB) => db.select({ id: books.id, title: books.title, author: books.author, category: categories.name }).from(books).innerJoin(categories, eq(categories.id, books.categoryId)).where(eq(books.active, true)).orderBy(books.searchText);

/** Ván của khách chỉ cần giữ vài ngày */
export const forgetOldGuesses = (db: DB, now = new Date()) => db.delete(dailyGuesses).where(and(isNull(dailyGuesses.userId), lt(dailyGuesses.day, addDays(vnDay(now), -2))));
