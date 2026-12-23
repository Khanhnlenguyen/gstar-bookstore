import { createHmac, randomBytes } from 'node:crypto';
import { safeEqual } from './crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP = 30;

/** Khóa 160 bit viết theo Base32, đúng dạng các ứng dụng xác thực nhận */
export function newTotpSecret(): string {
  let bits = '';
  for (const byte of randomBytes(20)) bits += byte.toString(2).padStart(8, '0');
  return bits.match(/.{5}/g)!.map(b => ALPHABET[Number.parseInt(b, 2)]).join('');
}

function decode(secret: string): Buffer {
  const bits = [...secret.replace(/[\s=]/g, '').toUpperCase()].map(c => ALPHABET.indexOf(c)).filter(i => i >= 0).map(i => i.toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map(b => Number.parseInt(b, 2)));
}

export function totpAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', decode(secret)).update(counter).digest();
  const offset = mac[mac.length - 1]! & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP);

/** Trả về bước thời gian của mã đúng, hoặc null. Cho lệch một bước vì đồng hồ điện thoại có thể sai vài giây. */
export function checkTotp(secret: string, code: string, lastStep: number, now = Date.now()): number | null {
  const clean = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(clean)) return null;
  const step = currentStep(now);
  for (const s of [step, step - 1, step + 1]) if (s > lastStep && safeEqual(totpAt(secret, s), clean)) return s;
  return null;
}

export const totpUri = (secret: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`G-STAR Bookstore:${email}`)}?secret=${secret}&issuer=${encodeURIComponent('G-STAR Bookstore')}&algorithm=SHA1&digits=6&period=${STEP}`;

/** Mã dự phòng dùng một lần khi mất điện thoại, dạng K7QP-M2XD */
export const newRecoveryCodes = () => Array.from({ length: 8 }, () => {
  const text = [...randomBytes(8)].map(b => ALPHABET[b % 32]).join('');
  return `${text.slice(0, 4)}-${text.slice(4)}`;
});
