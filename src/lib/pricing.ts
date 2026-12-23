/** Suất flash sale đang chạy của một cuốn sách */
export type Flash = { itemId: number; price: number; left: number; quota: number; sold: number; endsAt: string };

/** Mỗi đơn chỉ mua được chừng này cuốn theo giá flash sale */
export const FLASH_PER_ORDER = 3;

/** Giá flash áp dụng cho cả dòng hoặc không áp dụng. Giỏ hàng và máy chủ cùng dùng hàm này nên luôn ra một con số. */
export const flashApplies = (flash: Flash | null | undefined, quantity: number): boolean => Boolean(flash && quantity <= Math.min(FLASH_PER_ORDER, flash.left));

export const unitPrice = (book: { price: number; flash?: Flash | null }, quantity = 1) =>
  book.flash && flashApplies(book.flash, quantity) ? Math.min(book.flash.price, book.price) : book.price;
