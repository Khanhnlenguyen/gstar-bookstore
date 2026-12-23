/** Suất flash sale đang chạy của một cuốn sách */
export type Flash = { itemId: number; price: number; left: number; quota: number; sold: number; endsAt: string };

/** Mỗi đơn chỉ mua được chừng này cuốn theo giá flash sale */
export const FLASH_PER_ORDER = 3;

/** Giá flash áp dụng cho cả dòng hoặc không áp dụng. Giỏ hàng và máy chủ cùng dùng hàm này nên luôn ra một con số. */
export const flashApplies = (flash: Flash | null | undefined, quantity: number): boolean => Boolean(flash && quantity <= Math.min(FLASH_PER_ORDER, flash.left));

export const unitPrice = (book: { price: number; flash?: Flash | null }, quantity = 1) =>
  book.flash && flashApplies(book.flash, quantity) ? Math.min(book.flash.price, book.price) : book.price;

export type BundleRule = { id: number; slug: string; name: string; percent: number; bookIds: number[] };
export type BundleLine = { id: number; quantity: number; price: number; flash: boolean };
export type BundleHit = { id: number; name: string; sets: number; amount: number };

/**
 * Giảm giá khi mua đủ bộ. Mỗi cuốn chỉ được tính vào một bộ, bộ giảm nhiều hơn được xét trước.
 * Sách đang có giá flash sale không giảm thêm. Giỏ hàng và máy chủ cùng dùng hàm này.
 */
export function bundleHits(lines: BundleLine[], bundles: BundleRule[]): BundleHit[] {
  const left = new Map(lines.filter(l => !l.flash).map(l => [l.id, l.quantity]));
  const price = new Map(lines.map(l => [l.id, l.price]));
  return [...bundles].sort((a, b) => b.percent - a.percent || a.id - b.id).flatMap(({ id, name, percent, bookIds }) => {
    const sets = bookIds.length < 2 ? 0 : Math.min(...bookIds.map(b => left.get(b) ?? 0));
    if (sets < 1) return [];
    for (const b of bookIds) left.set(b, left.get(b)! - sets);
    return [{ id, name, sets, amount: Math.floor(bookIds.reduce((sum, b) => sum + price.get(b)!, 0) * percent / 100) * sets }];
  });
}

/** Sách có ngày phát hành trong tương lai được bán ở dạng đặt trước */
export const isPreorder = (releaseAt: Date | string | null | undefined, now = Date.now()): boolean => Boolean(releaseAt && new Date(releaseAt).getTime() > now);
