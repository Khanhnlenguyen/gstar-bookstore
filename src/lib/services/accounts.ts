import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { digest, hashPassword, newToken, verifyPassword } from '../crypto';
import type { DB, Tx } from '../db';
import { orders, sessions, tokens, users, type User } from '../db/schema';
import { UserError } from '../errors';
import { clearLimit, hitLimit } from './rate-limit';

export const SESSION_DAYS = 30;
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000);

let dummyHash: Promise<string> | undefined;

export async function createSession(db: Tx, userId: number): Promise<string> {
  const token = newToken();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: digest(token), userId, expiresAt: inSeconds(SESSION_DAYS * 86400) });
  return token;
}

export async function findSession(db: Tx, token: string): Promise<User | null> {
  const [row] = await db.select({ user: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, new Date()), eq(users.locked, false)));
  return row?.user ?? null;
}

export const endSession = (db: Tx, token: string) => db.delete(sessions).where(eq(sessions.tokenHash, digest(token)));

export async function register(db: DB, input: { name: string; email: string; password: string }, ip: string): Promise<User> {
  await hitLimit(db, `register:${ip}`, 10, 3600);
  const passwordHash = await hashPassword(input.password);
  const [user] = await db.insert(users).values({ name: input.name, email: input.email, passwordHash })
    .onConflictDoNothing({ target: users.email }).returning();
  if (!user) throw new UserError('Email này đã có tài khoản. Bạn hãy đăng nhập hoặc dùng chức năng quên mật khẩu.', 'email');
  return user;
}

export async function login(db: DB, email: string, password: string, ip: string): Promise<User> {
  const key = `login:${ip}:${email}`;
  await hitLimit(db, `login:${ip}`, 60, 600);
  await hitLimit(db, key, 5, 300);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Email không tồn tại vẫn tính toán như bình thường, để thời gian phản hồi không làm lộ email nào có tài khoản
  dummyHash ??= hashPassword(newToken());
  const ok = await verifyPassword(password, user?.passwordHash ?? await dummyHash);
  if (!user || !ok) throw new UserError('Email hoặc mật khẩu không đúng. Nếu bạn tạo tài khoản bằng Google, hãy bấm “Đăng nhập với Google” hoặc “Quên mật khẩu” để đặt mật khẩu.');
  if (user.locked) throw new UserError('Tài khoản này đã bị khóa. Vui lòng liên hệ nhà sách.');
  await clearLimit(db, key);
  return user;
}

/** Tạo liên kết dùng một lần. Liên kết cũ cùng loại hết hiệu lực. */
export async function issueToken(db: DB, userId: number, kind: 'verify' | 'reset'): Promise<string> {
  const token = newToken();
  await db.transaction(async tx => {
    await tx.delete(tokens).where(and(eq(tokens.userId, userId), eq(tokens.kind, kind)));
    await tx.insert(tokens).values({ tokenHash: digest(token), userId, kind, expiresAt: inSeconds(kind === 'reset' ? 3600 : 3 * 86400) });
  });
  return token;
}

async function useToken(tx: Tx, token: string, kind: 'verify' | 'reset'): Promise<number> {
  const [row] = await tx.delete(tokens)
    .where(and(eq(tokens.tokenHash, digest(token)), eq(tokens.kind, kind), gt(tokens.expiresAt, new Date()))).returning();
  if (!row) throw new UserError('Liên kết không đúng hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.');
  return row.userId;
}

/** Đơn đặt lúc chưa có tài khoản được gắn vào tài khoản, chỉ sau khi chủ email đã xác thực */
async function markVerified(tx: Tx, userId: number) {
  const [user] = await tx.update(users).set({ emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
    .where(eq(users.id, userId)).returning();
  if (user) await tx.update(orders).set({ userId }).where(and(eq(orders.email, user.email), sql`${orders.userId} is null`));
}

export const verifyEmail = (db: DB, token: string) =>
  db.transaction(async tx => markVerified(tx, await useToken(tx, token, 'verify')));

export async function resetPassword(db: DB, token: string, password: string) {
  const passwordHash = await hashPassword(password);
  await db.transaction(async tx => {
    const userId = await useToken(tx, token, 'reset');
    await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await markVerified(tx, userId); // mở được liên kết trong email nghĩa là đúng chủ email
  });
}

export async function changePassword(db: DB, user: User, current: string, next: string) {
  await hitLimit(db, `password:${user.id}`, 5, 300);
  if (!user.passwordHash) throw new UserError('Tài khoản này đăng nhập bằng Google nên chưa có mật khẩu. Hãy đăng xuất rồi dùng “Quên mật khẩu” để đặt mật khẩu.', 'current');
  if (!await verifyPassword(current, user.passwordHash)) throw new UserError('Mật khẩu hiện tại không đúng.', 'current');
  const passwordHash = await hashPassword(next);
  await db.transaction(async tx => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
  });
}

export async function hasAdmin(db: Tx): Promise<boolean> {
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.role, 'admin')).limit(1);
  return rows.length > 0;
}

/** Tạo quản trị viên đầu tiên. Khóa để hai người không thể cùng tạo một lúc. */
export async function createFirstAdmin(db: DB, input: { name: string; email: string; password: string }): Promise<User> {
  const passwordHash = await hashPassword(input.password);
  return db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(727001)`);
    if (await hasAdmin(tx)) throw new UserError('Website đã có quản trị viên.');
    const values = { name: input.name, email: input.email, passwordHash, role: 'admin' as const, emailVerifiedAt: new Date() };
    const [user] = await tx.insert(users).values(values).onConflictDoNothing({ target: users.email }).returning();
    if (!user) throw new UserError('Email này đã có tài khoản khách hàng. Vui lòng dùng email khác.', 'email');
    return user;
  });
}
