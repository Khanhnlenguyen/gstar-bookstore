import type { DB } from './index';
import seedBooks from './seed-books.json';
import { books, categories, vouchers } from './schema';
import { fold } from '../text';

const CATEGORIES = [
  { slug: 'van-hoc-viet-nam', name: 'Văn học Việt Nam', position: 1 },
  { slug: 'van-hoc-nuoc-ngoai', name: 'Văn học nước ngoài', position: 2 },
  { slug: 'manga-comic', name: 'Manga - Comic', position: 3 },
];

/** Nạp danh mục ban đầu. Chỉ chạy khi cơ sở dữ liệu còn trống. */
export async function seed(db: DB): Promise<boolean> {
  return db.transaction(async tx => {
    if ((await tx.select({ id: categories.id }).from(categories).limit(1)).length) return false;
    const rows = await tx.insert(categories).values(CATEGORIES).returning();
    const id = Object.fromEntries(rows.map(r => [r.slug, r.id]));
    await tx.insert(books).values(seedBooks.map(({ category, ...book }) => ({
      ...book, categoryId: id[category]!, stock: 50, searchText: fold(`${book.title} ${book.author}`),
    })));
    await tx.insert(vouchers).values([
      { code: 'PDBMC01T12', label: 'Giảm 20.000₫ cho manga và comic', kind: 'fixed', value: 20_000, minOrder: 210_000, categoryId: id['manga-comic'], quota: 100 },
      { code: 'PDBVN17T10', label: 'Giảm nửa phí giao hàng cho văn học Việt Nam', kind: 'ship', value: 50, maxDiscount: 25_000, minOrder: 150_000, categoryId: id['van-hoc-viet-nam'], quota: 100 },
      { code: 'PDBNN03T07', label: 'Giảm 300.000₫ cho văn học nước ngoài', kind: 'fixed', value: 300_000, minOrder: 900_000, categoryId: id['van-hoc-nuoc-ngoai'], quota: 20 },
      { code: 'PDBTS27T03', label: 'Giảm 10.000₫ cho mọi đơn hàng', kind: 'fixed', value: 10_000, minOrder: 130_000, quota: 500 },
      { code: 'PDBTS04T08', label: 'Giảm 50.000₫ cho mọi đơn hàng', kind: 'fixed', value: 50_000, minOrder: 550_000, quota: 100 },
      { code: 'PDBTD14T10', label: 'Giảm 10%, tối đa 70.000₫', kind: 'percent', value: 10, maxDiscount: 70_000, minOrder: 300_000, quota: 200 },
    ]);
    return true;
  });
}
