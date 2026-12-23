import { eq } from 'drizzle-orm';
import type { DB } from './db';
import { books, stockAlerts } from './db/schema';
import { mailConfig } from './env';
import { restockMail, sendMail } from './mail';
import { notify } from './services/notifications';

/** Báo cho những người đang chờ sách có hàng: thành viên qua chuông thông báo, mọi người qua email nếu đã bật */
export async function tellRestocked(db: DB, bookId: number) {
  const [book] = await db.select().from(books).where(eq(books.id, bookId));
  if (!book) return;
  const waiting = await db.select().from(stockAlerts).where(eq(stockAlerts.bookId, bookId));
  for (const person of waiting) {
    if (person.userId) await notify(db, person.userId, `“${book.title}” đã có hàng`, 'Cuốn sách bạn chờ vừa về kho.', `/sach/${book.slug}`);
    const sent = mailConfig() ? await sendMail(db, restockMail(person.email, book.title, book.slug)) : 'skipped';
    if (person.userId || sent === 'sent') await db.delete(stockAlerts).where(eq(stockAlerts.id, person.id));
  }
}
