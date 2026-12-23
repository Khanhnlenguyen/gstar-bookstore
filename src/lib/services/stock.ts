import { randomBytes } from 'node:crypto';
import { eq, inArray, sql } from 'drizzle-orm';
import type { DB, Tx } from '../db';
import { books, receiptItems, receipts, stockMoves, suppliers, type StockMove } from '../db/schema';
import { UserError } from '../errors';

export const MOVE_KIND: Record<StockMove['kind'], string> = {
  receipt: 'Nhập hàng', order: 'Bán hàng', cancel: 'Trả về do hủy đơn', return: 'Khách trả hàng', exchange: 'Gửi đổi cho khách', adjust: 'Kiểm kho',
};

/** Cách duy nhất để thay đổi tồn kho: cộng trừ và ghi một dòng thẻ kho trong cùng giao dịch */
export async function moveStock(tx: Tx, move: { bookId: number; change: number; kind: StockMove['kind']; note?: string; userId?: number | null }): Promise<number> {
  if (!move.change) return (await tx.select({ stock: books.stock }).from(books).where(eq(books.id, move.bookId)))[0]?.stock ?? 0;
  const [book] = await tx.select({ stock: books.stock, title: books.title }).from(books).where(eq(books.id, move.bookId)).for('update');
  if (!book) throw new UserError('Không tìm thấy sách.');
  const after = book.stock + move.change;
  if (after < 0) throw new UserError(`“${book.title}” chỉ còn ${book.stock} cuốn trong kho.`);
  await tx.update(books).set({ stock: after }).where(eq(books.id, move.bookId));
  await tx.insert(stockMoves).values({ bookId: move.bookId, change: move.change, after, kind: move.kind, note: move.note ?? '', userId: move.userId ?? null });
  return after;
}

export type ReceiptInput = { supplierId: number | null; note: string; userId: number | null; items: { bookId: number; quantity: number; cost: number }[] };

/** Nhập hàng: tăng tồn kho và tính lại giá vốn bình quân. Trả về các sách vừa có hàng trở lại. */
export async function createReceipt(db: DB, input: ReceiptInput): Promise<{ code: string; restocked: number[] }> {
  if (!input.items.length) throw new UserError('Phiếu nhập cần ít nhất một đầu sách.');
  if (new Set(input.items.map(i => i.bookId)).size !== input.items.length) throw new UserError('Một cuốn sách xuất hiện hai lần trong phiếu. Hãy gộp lại thành một dòng.');
  return db.transaction(async tx => {
    if (input.supplierId && !(await tx.select({ id: suppliers.id }).from(suppliers).where(eq(suppliers.id, input.supplierId))).length) throw new UserError('Nhà cung cấp không còn tồn tại.', 'supplierId');
    const items = [...input.items].sort((a, b) => a.bookId - b.bookId); // cùng thứ tự khóa với đơn hàng để không khóa chéo
    const rows = new Map((await tx.select().from(books).where(inArray(books.id, items.map(i => i.bookId))).orderBy(books.id).for('update')).map(b => [b.id, b]));
    const code = `PN${new Date(Date.now() + 7 * 3600_000).toISOString().slice(2, 10).replace(/-/g, '')}${randomBytes(2).toString('hex').toUpperCase()}`;
    const [receipt] = await tx.insert(receipts).values({ code, supplierId: input.supplierId, note: input.note, userId: input.userId, total: items.reduce((s, i) => s + i.quantity * i.cost, 0) }).returning();
    const restocked: number[] = [];
    for (const item of items) {
      const book = rows.get(item.bookId);
      if (!book) throw new UserError('Có sách trong phiếu không còn tồn tại.');
      // Sách chưa từng có giá vốn thì lấy luôn giá nhập, không bình quân với số 0
      const cost = book.cost === 0 || book.stock === 0 ? item.cost : Math.round((book.stock * book.cost + item.quantity * item.cost) / (book.stock + item.quantity));
      await tx.insert(receiptItems).values({ receiptId: receipt!.id, ...item });
      await tx.update(books).set({ cost }).where(eq(books.id, book.id));
      await moveStock(tx, { bookId: book.id, change: item.quantity, kind: 'receipt', note: `Phiếu ${code}`, userId: input.userId });
      if (book.stock === 0 && book.active) restocked.push(book.id);
    }
    return { code, restocked };
  });
}

/** Kiểm kho: ghi số đếm được, chênh lệch thành một dòng thẻ kho */
export async function countStock(db: DB, bookId: number, counted: number, note: string, userId: number | null): Promise<{ change: number; restocked: boolean }> {
  return db.transaction(async tx => {
    const [book] = await tx.select({ stock: books.stock }).from(books).where(eq(books.id, bookId)).for('update');
    if (!book) throw new UserError('Không tìm thấy sách.');
    const change = counted - book.stock;
    if (change) await moveStock(tx, { bookId, change, kind: 'adjust', note, userId });
    return { change, restocked: book.stock === 0 && counted > 0 };
  });
}

/** Ghi số dư đầu kỳ cho sách có từ trước khi website có thẻ kho */
export const openingMoves = (tx: Tx) => tx.execute(sql`insert into stock_moves (book_id, change, after, kind, note)
  select b.id, b.stock, b.stock, 'adjust', 'Tồn đầu kỳ' from books b where b.stock > 0 and not exists (select 1 from stock_moves m where m.book_id = b.id)`);
