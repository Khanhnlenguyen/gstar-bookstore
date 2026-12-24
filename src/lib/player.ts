import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { getUser } from './auth';
import type { Player } from './services/game';

const COOKIE = 'gstar_choi';
/** Người chơi hiện tại: thành viên, hoặc khách với một mã ngẫu nhiên không gắn với thông tin cá nhân */
export async function currentPlayer(create = false): Promise<Player> {
  const [user, jar] = await Promise.all([getUser(), cookies()]);
  let guest = jar.get(COOKIE)?.value.match(/^[a-f0-9]{24}$/)?.[0];
  if (!guest && !user && create) {
    guest = randomBytes(12).toString('hex');
    jar.set(COOKIE, guest, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 3 * 86400 });
  }
  return { userId: user?.id, guest };
}
