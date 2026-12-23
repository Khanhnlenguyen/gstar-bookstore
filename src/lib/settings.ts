import { cache } from 'react';
import { getDb, schema } from './db';

export const DEFAULT_SETTINGS = {
  /** Để trống thì đầu trang tự hiện mức miễn phí giao hàng */
  announcement: '',
  shippingFee: 30_000,
  freeShippingFrom: 500_000,
  giftFee: 15_000,
  contactEmail: '',
  contactPhone: '',
  /** Hiệu ứng theo mùa: tự động theo ngày, hoặc chọn sẵn một kiểu */
  season: 'tu-dong' as 'tu-dong' | 'noel' | 'tet' | 'tat',
};
export type Settings = typeof DEFAULT_SETTINGS;

export async function readSettings(db: Awaited<ReturnType<typeof getDb>>): Promise<Settings> {
  const rows = await db.select().from(schema.settings);
  const saved = Object.fromEntries(rows.map(r => [r.key, r.value]));
  return { ...DEFAULT_SETTINGS, ...saved };
}

export const getSettings = cache(async () => readSettings(await getDb()));
