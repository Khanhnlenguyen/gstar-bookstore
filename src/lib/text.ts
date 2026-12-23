/** 'Đồi gió' -> 'doi gio' */
export function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function slugify(value: string): string {
  return fold(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || 'sach';
}

export const money = (value: number) => `${value.toLocaleString('vi-VN')}₫`;

export const percentOff = (book: { price: number; oldPrice: number }) =>
  book.oldPrice > 0 ? Math.round((1 - book.price / book.oldPrice) * 100) : 0;

const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const dateOnly = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
export const formatDateTime = (value: Date) => dateTime.format(value);
export const formatDate = (value: Date) => dateOnly.format(value);

/** Chỉ cho phép chuyển hướng trong website, chặn '//evil.com' và '/\evil.com' */
export function safePath(value: unknown, fallback = '/'): string {
  return typeof value === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : fallback;
}
