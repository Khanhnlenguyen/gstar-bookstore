import { and, eq, gt } from 'drizzle-orm';
import { digest, newToken } from '../crypto';
import type { DB } from '../db';
import { tokens, users, type User } from '../db/schema';
import { UserError } from '../errors';
import { checkTotp, newRecoveryCodes } from '../totp';
import { hitLimit } from './rate-limit';

const MINUTES = 10;
const plain = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Mật khẩu đã đúng nhưng còn thiếu lớp thứ hai: phát một vé ngắn hạn, chưa tạo phiên đăng nhập */
export async function issueTicket(db: DB, userId: number): Promise<string> {
  const token = newToken();
  await db.delete(tokens).where(and(eq(tokens.userId, userId), eq(tokens.kind, '2fa')));
  await db.insert(tokens).values({ tokenHash: digest(token), userId, kind: '2fa', expiresAt: new Date(Date.now() + MINUTES * 60_000) });
  return token;
}

export async function ticketOwner(db: DB, ticket: string): Promise<User | null> {
  const [row] = await db.select({ user: users }).from(tokens).innerJoin(users, eq(users.id, tokens.userId))
    .where(and(eq(tokens.tokenHash, digest(ticket)), eq(tokens.kind, '2fa'), gt(tokens.expiresAt, new Date()), eq(users.locked, false)));
  return row?.user ?? null;
}

/** Kiểm tra mã trong ứng dụng hoặc mã dự phòng. Mã nào cũng chỉ dùng được một lần. */
async function verify(db: DB, userId: number, code: string): Promise<boolean> {
  return db.transaction(async tx => {
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for('update');
    if (!user?.totpSecret) return false;
    const step = checkTotp(user.totpSecret, code, user.totpLastStep);
    if (step !== null) {
      await tx.update(users).set({ totpLastStep: step }).where(eq(users.id, userId));
      return true;
    }
    const hash = digest(plain(code));
    if (plain(code).length !== 8 || !user.recoveryCodes.includes(hash)) return false;
    await tx.update(users).set({ recoveryCodes: user.recoveryCodes.filter(c => c !== hash) }).where(eq(users.id, userId));
    return true;
  });
}

export async function passSecondStep(db: DB, ticket: string, code: string): Promise<User> {
  const user = await ticketOwner(db, ticket);
  if (!user) throw new UserError('Phiên đăng nhập đã hết hạn. Vui lòng nhập lại mật khẩu.');
  await hitLimit(db, `2fa:${user.id}`, 6, 600);
  if (!await verify(db, user.id, code)) throw new UserError('Mã chưa đúng hoặc đã được dùng. Hãy chờ mã mới rồi thử lại.', 'code');
  await db.delete(tokens).where(eq(tokens.tokenHash, digest(ticket)));
  return user;
}

/** Bật lớp thứ hai sau khi người dùng nhập đúng một mã từ ứng dụng. Trả về mã dự phòng, chỉ hiện một lần. */
export async function enableTotp(db: DB, user: User, secret: string, code: string): Promise<string[]> {
  if (user.totpEnabledAt) throw new UserError('Xác thực hai lớp đang bật.');
  if (!/^[A-Z2-7]{32}$/.test(secret)) throw new UserError('Mã thiết lập không hợp lệ. Vui lòng tải lại trang.');
  await hitLimit(db, `2fa:${user.id}`, 10, 600);
  const step = checkTotp(secret, code, 0);
  if (step === null) throw new UserError('Mã chưa đúng. Hãy kiểm tra giờ trên điện thoại rồi nhập mã mới.', 'code');
  const codes = newRecoveryCodes();
  await db.update(users).set({ totpSecret: secret, totpEnabledAt: new Date(), totpLastStep: step, recoveryCodes: codes.map(c => digest(plain(c))) }).where(eq(users.id, user.id));
  return codes;
}

export async function disableTotp(db: DB, user: User, code: string): Promise<void> {
  if (!user.totpEnabledAt) return;
  await hitLimit(db, `2fa:${user.id}`, 6, 600);
  if (!await verify(db, user.id, code)) throw new UserError('Mã chưa đúng.', 'code');
  await clearTotp(db, user.id);
}

export const clearTotp = (db: DB, userId: number) => db.update(users).set({ totpSecret: null, totpEnabledAt: null, totpLastStep: 0, recoveryCodes: [] }).where(eq(users.id, userId));
