import { attempt, type ActionState } from './action';
import { clientIp, requireAdmin, requireStaff } from './auth';
import { getDb, type DB } from './db';
import type { User } from './db/schema';
import type { Permission } from './permissions';
import { audit } from './services/insight';

type Tools = { db: DB; me: User; /** Ghi chi tiết vào nhật ký, ví dụ mã đơn hay tên sách */ note: (detail: string) => void };

const leaving = (error: unknown) => typeof error === 'object' && error !== null && 'digest' in error && String(error.digest).startsWith('NEXT_REDIRECT');

/**
 * Mọi thao tác quản trị đều đi qua đây: kiểm tra quyền trước, làm xong thì ghi nhật ký.
 * Thao tác không thành công thì không ghi.
 */
export const run = (permission: Permission | 'admin', action: string, work: (tools: Tools) => Promise<string | void>): Promise<ActionState> => attempt(async () => {
  const me = permission === 'admin' ? await requireAdmin() : await requireStaff(permission);
  const db = await getDb();
  let detail = '';
  const save = async () => { await audit(db, me, action, detail, await clientIp()); };
  try {
    const message = await work({ db, me, note: value => { detail = value; } });
    await save();
    return message;
  } catch (error) {
    if (leaving(error)) await save();
    throw error;
  }
});
