import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { DB } from './db';
import { books, categories } from './db/schema';
import { UserError } from './errors';
import { moveStock } from './services/stock';
import { searchKey } from './services/orders';
import { readNumber } from './sheet';
import { fold, slugify } from './text';

export const BLANK_COVER = '/bia-trong.svg';
export const BOOK_COLUMNS = ['Tên sách', 'Tác giả', 'Thể loại', 'Giá bán', 'Giá bìa', 'Tồn kho', 'Giá vốn', 'ISBN', 'Số trang', 'Kích thước', 'Loại bìa', 'Trọng lượng', 'Mô tả'] as const;
export const RECEIPT_COLUMNS = ['ISBN', 'Tên sách', 'Số lượng', 'Giá nhập'] as const;

export type ImportRow = { row: number; title: string; status: 'new' | 'update' | 'error'; note: string };
const LIMITS = { 'gia ban': 100_000_000, 'gia bia': 100_000_000, 'ton kho': 1_000_000, 'gia von': 100_000_000, 'so trang': 100_000, 'trong luong': 1_000_000 } as const;

/**
 * Nhập sách hàng loạt. Sách đã có (trùng ISBN hoặc trùng tên) được cập nhật giá và thông tin, không đụng đến tồn kho.
 * Sách mới được tạo ở trạng thái ẩn vì chưa có ảnh bìa.
 */
export async function importBooks(db: DB, table: Record<string, string>[], userId: number, save: boolean): Promise<ImportRow[]> {
  if (!table.length) throw new UserError('Tệp không có dòng dữ liệu nào.', 'file');
  if (!('ten sach' in table[0]!) || !('gia ban' in table[0]!)) throw new UserError('Dòng đầu của tệp cần có ít nhất cột “Tên sách” và “Giá bán”. Hãy dùng tệp mẫu.', 'file');
  return db.transaction(async tx => {
    const kinds = new Map((await tx.select().from(categories)).map(c => [fold(c.name), c.id]));
    const known = await tx.select({ id: books.id, title: books.title, isbn: books.isbn, slug: books.slug, author: books.author, price: books.price, oldPrice: books.oldPrice }).from(books);
    const slugs = new Set(known.map(b => b.slug));
    const seen = new Set<string>();
    const result: ImportRow[] = [];
    for (const [i, cells] of table.entries()) {
      const title = (cells['ten sach'] ?? '').replace(/\s+/g, ' ').trim();
      const report = (status: ImportRow['status'], note: string) => result.push({ row: i + 2, title: title || '(trống)', status, note });
      const numbers = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => { const n = readNumber(cells[key]); return [key, n !== null && !(n >= 0 && n <= max) ? NaN : n]; })) as Record<keyof typeof LIMITS, number | null>;
      const wrong = Object.keys(LIMITS).find(k => Number.isNaN(numbers[k as keyof typeof LIMITS]));
      const isbn = (cells['isbn'] ?? '').replace(/[^\dXx]/g, '').slice(0, 40);
      const old = (isbn && known.find(b => b.isbn.replace(/[^\dXx]/g, '') === isbn)) || known.find(b => fold(b.title) === fold(title));
      const author = (cells['tac gia'] ?? '').replace(/\s+/g, ' ').trim() || old?.author || '';
      const categoryId = kinds.get(fold(cells['the loai'] ?? ''));
      const price = numbers['gia ban'] ?? old?.price ?? null;
      const oldPrice = Math.max(price ?? 0, numbers['gia bia'] ?? old?.oldPrice ?? price ?? 0);
      const problem = !title || title.length > 200 ? 'Tên sách trống hoặc dài quá 200 ký tự' : wrong ? `Cột ${BOOK_COLUMNS.find(c => fold(c) === wrong)} không phải số hợp lệ` : price === null ? 'Thiếu giá bán' : !author ? 'Thiếu tác giả'
        : cells['the loai'] && !categoryId ? `Không có thể loại “${cells['the loai']}”` : !old && !categoryId ? 'Thiếu thể loại' : seen.has(isbn || fold(title)) ? 'Trùng với một dòng phía trên' : null;
      if (problem) { report('error', problem); continue; }
      seen.add(isbn || fold(title));
      const optional = {
        ...(isbn ? { isbn } : {}), ...(numbers['so trang'] ? { pages: numbers['so trang'] } : {}), ...(numbers['trong luong'] ? { weight: numbers['trong luong'] } : {}), ...(numbers['gia von'] ? { cost: numbers['gia von'] } : {}),
        ...(cells['kich thuoc'] ? { dimensions: cells['kich thuoc'].slice(0, 40) } : {}), ...(cells['loai bia'] ? { cover: cells['loai bia'].slice(0, 40) } : {}), ...(cells['mo ta'] ? { description: cells['mo ta'].slice(0, 10_000) } : {}), ...(categoryId ? { categoryId } : {}),
      };
      if (old) {
        if (save) await tx.update(books).set({ ...optional, title, author, price: price!, oldPrice, searchText: searchKey(title, author) }).where(eq(books.id, old.id));
        report('update', numbers['ton kho'] !== null ? 'Cập nhật giá và thông tin. Tồn kho giữ nguyên, hãy dùng phiếu nhập' : 'Cập nhật giá và thông tin');
      } else {
        const base = slugify(title);
        const slug = slugs.has(base) ? `${base}-${randomUUID().slice(0, 6)}` : base;
        slugs.add(slug);
        if (save) {
          const [made] = await tx.insert(books).values({ description: '', ...optional, categoryId: categoryId!, title, author, slug, price: price!, oldPrice: Math.max(1, oldPrice), stock: 0, image: BLANK_COVER, active: false, searchText: searchKey(title, author) }).returning();
          if (numbers['ton kho']) await moveStock(tx, { bookId: made!.id, change: numbers['ton kho'], kind: 'adjust', note: 'Tồn đầu kỳ, nhập từ Excel', userId });
        }
        report('new', 'Tạo sách mới, đang ẩn đến khi có ảnh bìa');
      }
    }
    return result;
  });
}

/** Ghép các dòng của tệp Excel với sách trong kho để điền sẵn phiếu nhập */
export async function matchReceipt(db: DB, table: Record<string, string>[]): Promise<{ lines: { bookId: number; quantity: number; cost: number }[]; problems: string[] }> {
  if (!table.length) throw new UserError('Tệp không có dòng dữ liệu nào.', 'file');
  if (!('so luong' in table[0]!) || !('gia nhap' in table[0]!)) throw new UserError('Dòng đầu của tệp cần có cột “Số lượng” và “Giá nhập”. Hãy dùng tệp mẫu.', 'file');
  const known = await db.select({ id: books.id, title: books.title, isbn: books.isbn }).from(books);
  const lines = new Map<number, { bookId: number; quantity: number; cost: number }>();
  const problems: string[] = [];
  for (const [i, cells] of table.entries()) {
    const isbn = (cells['isbn'] ?? '').replace(/[^\dXx]/g, '');
    const title = cells['ten sach'] ?? '';
    const book = (isbn && known.find(b => b.isbn.replace(/[^\dXx]/g, '') === isbn)) || known.find(b => title && fold(b.title) === fold(title));
    const quantity = readNumber(cells['so luong']);
    const cost = readNumber(cells['gia nhap']);
    if (!book) problems.push(`Dòng ${i + 2}: không tìm thấy sách “${title || isbn}”`);
    else if (!quantity || !(quantity <= 100_000)) problems.push(`Dòng ${i + 2}: số lượng không hợp lệ`);
    else if (cost === null || !(cost <= 100_000_000)) problems.push(`Dòng ${i + 2}: giá nhập không hợp lệ`);
    else if (lines.has(book.id)) problems.push(`Dòng ${i + 2}: “${book.title}” đã có ở dòng trên`);
    else lines.set(book.id, { bookId: book.id, quantity, cost });
  }
  return { lines: [...lines.values()], problems };
}
