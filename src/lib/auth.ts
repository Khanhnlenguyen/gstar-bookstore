import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { getDb } from './db';
import type { User } from './db/schema';
import { can, isTeam, type Permission } from './permissions';
import { createSession, endSession, findSession, SESSION_DAYS } from './services/accounts';
import { issueTicket } from './services/two-factor';

const COOKIE = 'gstar_session';

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? findSession(await getDb(), token) : null;
});

export async function requireUser(next: string): Promise<User> {
  return (await getUser()) ?? redirect(`/dang-nhap?tiep=${encodeURIComponent(next)}`);
}

/** Gọi ở mọi trang và mọi thao tác quản trị, không chỉ ở layout */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser('/admin');
  if (user.role !== 'admin') notFound();
  return user;
}

/** Nhân viên được giao việc này, hoặc quản trị viên */
export async function requireStaff(permission: Permission): Promise<User> {
  const user = await requireUser('/admin');
  if (!can(user, permission)) notFound();
  return user;
}

export async function requireTeam(): Promise<User> {
  const user = await requireUser('/admin');
  if (!isTeam(user)) notFound();
  return user;
}

const TICKET = 'gstar_2fa';
export const readTicket = async () => (await cookies()).get(TICKET)?.value ?? '';

/** Mật khẩu hoặc Google đã đúng. Tài khoản bật xác thực hai lớp phải qua thêm một bước mới có phiên đăng nhập. */
export async function enter(user: User, next: string): Promise<string> {
  if (!user.totpEnabledAt) {
    await signIn(user.id);
    return next || (isTeam(user) ? '/admin' : '/tai-khoan');
  }
  (await cookies()).set(TICKET, await issueTicket(await getDb(), user.id), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 600 });
  return `/dang-nhap/xac-thuc${next ? `?tiep=${encodeURIComponent(next)}` : ''}`;
}

export const dropTicket = async () => { (await cookies()).delete(TICKET); };

export async function signIn(userId: number) {
  const token = await createSession(await getDb(), userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 86400,
  });
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await endSession(await getDb(), token);
  jar.delete(COOKIE);
}

/** Vercel tự ghi x-forwarded-for nên khách không giả mạo được */
export async function clientIp(): Promise<string> {
  return (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
}
