import { eq, sql } from 'drizzle-orm';
import type { DB } from '../db';
import { orders, sessions, users, type User } from '../db/schema';
import type { googleConfig } from '../env';
import { UserError } from '../errors';

type Config = NonNullable<ReturnType<typeof googleConfig>>;
export type GoogleProfile = { sub: string; email: string; name: string };

export function googleAuthUrl(config: Config, input: { redirectUri: string; state: string; nonce: string; challenge: string }): string {
  return `${config.authUrl}?${new URLSearchParams({
    client_id: config.clientId, redirect_uri: input.redirectUri, response_type: 'code', scope: 'openid email profile', state: input.state, nonce: input.nonce,
    code_challenge: input.challenge, code_challenge_method: 'S256', prompt: 'select_account',
  })}`;
}

/** Đổi mã lấy thông tin người dùng. id_token nhận thẳng từ máy chủ Google qua HTTPS nên chỉ cần kiểm tra nội dung. */
export async function googleProfile(config: Config, input: { code: string; verifier: string; redirectUri: string; nonce: string }): Promise<GoogleProfile> {
  const response = await fetch(config.tokenUrl, {
    method: 'POST', signal: AbortSignal.timeout(10_000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, code: input.code, code_verifier: input.verifier, redirect_uri: input.redirectUri, grant_type: 'authorization_code' }),
  });
  const data = await response.json().catch(() => ({})) as { id_token?: string; error?: string };
  if (!response.ok || !data.id_token) throw new UserError('Google không xác nhận được lần đăng nhập này. Vui lòng thử lại.');
  let claims: Record<string, unknown> = {};
  try { claims = JSON.parse(Buffer.from(data.id_token.split('.')[1] ?? '', 'base64url').toString('utf8')); } catch { /* xử lý ở dưới */ }
  const ok = claims.aud === config.clientId && ['https://accounts.google.com', 'accounts.google.com'].includes(String(claims.iss)) && Number(claims.exp) * 1000 > Date.now()
    && claims.nonce === input.nonce && claims.email_verified === true && typeof claims.sub === 'string' && typeof claims.email === 'string';
  if (!ok) throw new UserError('Thông tin Google gửi về không hợp lệ. Vui lòng thử lại.');
  return { sub: String(claims.sub), email: String(claims.email).toLowerCase(), name: String(claims.name || String(claims.email).split('@')[0]).slice(0, 80) };
}

/** Tìm hoặc tạo tài khoản. Google đã xác nhận chủ email nên đơn hàng cũ được gắn vào luôn. */
export const signInWithGoogle = (db: DB, profile: GoogleProfile): Promise<User> => db.transaction(async tx => {
  const [known] = await tx.select().from(users).where(eq(users.googleId, profile.sub)).for('update');
  const [same] = known ? [known] : await tx.select().from(users).where(eq(users.email, profile.email)).for('update');
  let user = same;
  if (!user) [user] = await tx.insert(users).values({ name: profile.name, email: profile.email, passwordHash: '', googleId: profile.sub, emailVerifiedAt: new Date() }).returning();
  else if (!known) {
    // Ai đó có thể đã đăng ký trước bằng email này mà không sở hữu nó: bỏ mật khẩu và phiên cũ
    const stolen = !user.emailVerifiedAt;
    if (stolen) await tx.delete(sessions).where(eq(sessions.userId, user.id));
    [user] = await tx.update(users).set({ googleId: profile.sub, emailVerifiedAt: user.emailVerifiedAt ?? new Date(), ...(stolen ? { passwordHash: '' } : {}) }).where(eq(users.id, user.id)).returning();
  }
  if (user!.locked) throw new UserError('Tài khoản này đã bị khóa. Vui lòng liên hệ nhà sách.');
  await tx.update(orders).set({ userId: user!.id }).where(sql`${orders.email} = ${user!.email} and ${orders.userId} is null`);
  return user!;
});
