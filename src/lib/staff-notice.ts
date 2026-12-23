import { and, eq, or, sql } from 'drizzle-orm';
import type { DB } from './db';
import { users } from './db/schema';
import type { Permission } from './permissions';
import { notify } from './services/notifications';

/** Báo qua chuông cho quản trị viên và nhân viên phụ trách phần việc này */
export async function staffWith(db: DB, permission: Permission, title: string, body: string, href: string): Promise<void> {
  const people = await db.select({ id: users.id }).from(users)
    .where(and(eq(users.locked, false), or(eq(users.role, 'admin'), and(eq(users.role, 'staff'), sql`${users.permissions} ? ${permission}`))));
  for (const { id } of people) await notify(db, id, title, body, href);
}
