import { and, asc, eq, gt, lt, or, sql } from 'drizzle-orm';
import type { DB } from './db';
import { books, cartItems, users } from './db/schema';
import { mailConfig } from './env';
import { cartMail, sendMail } from './mail';
import { notify } from './services/notifications';

const DAY = 86400_000;

/** Giỏ để quên hơn một ngày và chưa quá hai tuần: báo ở chuông, và gửi email nếu khách đã đồng ý. Mỗi giỏ chỉ nhắc một lần. */
export async function remindCarts(db: DB, now = Date.now()): Promise<number> {
  const people = await db.select().from(users).where(and(eq(users.locked, false), eq(users.role, 'customer'), lt(users.cartTouchedAt, new Date(now - DAY)), gt(users.cartTouchedAt, new Date(now - 14 * DAY)),
    or(sql`${users.cartRemindedAt} is null`, lt(users.cartRemindedAt, users.cartTouchedAt)))).limit(100);
  let reminded = 0;
  for (const person of people) {
    const items = await db.select({ title: books.title }).from(cartItems).innerJoin(books, eq(books.id, cartItems.bookId))
      .where(and(eq(cartItems.userId, person.id), eq(books.active, true), gt(books.stock, 0))).orderBy(asc(cartItems.position));
    await db.update(users).set({ cartRemindedAt: new Date(now) }).where(eq(users.id, person.id));
    if (!items.length) continue;
    reminded++;
    await notify(db, person.id, 'Giỏ hàng của bạn vẫn còn đây', `“${items[0]!.title}”${items.length > 1 ? ` và ${items.length - 1} đầu sách khác` : ''} đang chờ bạn.`, '/gio-hang');
    if (person.marketing && person.emailVerifiedAt && mailConfig()) await sendMail(db, cartMail(person.email, person.name, items.map(i => i.title)));
  }
  return reminded;
}
