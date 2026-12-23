import tones from './tones.json';

/** Màu gáy lấy từ ảnh bìa. Ảnh do quản trị viên tải lên thì dùng một màu cố định theo tên ảnh. */
const FALLBACK = ['#0b4f45', '#a3243f', '#2a5a8c', '#9a6212', '#5a3d7a', '#3f6b2a'];
export function toneOf(image: string): string {
  const known = (tones as Record<string, string>)[image];
  if (known) return known;
  let sum = 0;
  for (const c of image) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
  return FALLBACK[sum % FALLBACK.length]!;
}
