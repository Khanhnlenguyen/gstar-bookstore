import { toneOf } from './tone';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => { const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Chữ trắng hay chữ đậm trên gáy, chọn màu dễ đọc hơn */
export const spineInk = (tone: string) => { const l = light(tone); return 1.05 / (l + 0.05) > (l + 0.05) / 0.066 ? '#ffffff' : '#0a201c'; };

/** Chiều cao thật của sách tính bằng cm, ví dụ '13 x 20.5' */
export const heightOf = (dimensions: string) => { const n = Math.max(...(dimensions.match(/\d+(?:[.,]\d+)?/g) ?? []).map(v => Number(v.replace(',', '.')))); return n >= 12 && n <= 30 ? n : 19.5; };
/** Độ dày gáy theo số trang, đủ rộng để đọc được tên sách */
export const thickOf = (pages: number) => Math.round(Math.min(60, Math.max(31, 25 + (pages || 180) / 13)));

/** Tên rút gọn cho gáy sách: giữ phần chính và số tập */
export function spineTitle(title: string): string {
  if (title.length <= 24) return title;
  const [head = title, ...rest] = title.split(/\s[-–:]\s/);
  const volume = rest.join(' ').match(/tập \d+/i)?.[0];
  return volume && !head.includes(volume) ? `${head} ${volume.toLowerCase()}` : head;
}

/** Góc màu 0 đến 360 để xếp sách theo dải cầu vồng. Màu xám nằm cuối. */
export function hueOf(image: string): number {
  const hex = toneOf(image);
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max - min < 24) return 400 + max;
  const d = max - min;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 20) % 360;
}
