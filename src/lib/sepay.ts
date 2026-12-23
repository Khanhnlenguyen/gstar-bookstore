import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { safeEqual } from './crypto';
import type { sepayConfig } from './env';
import type { Transfer } from './services/bank';

type Config = NonNullable<ReturnType<typeof sepayConfig>>;
const DRIFT = 300;

/** SePay ký bằng HMAC trên "{thời gian}.{nội dung gốc}", hoặc gửi khóa trong Authorization. Có khóa HMAC thì bắt buộc dùng HMAC. */
export function sepayTrusted(config: Config, headers: Headers, body: string, now = Date.now()): boolean {
  if (config.secret) {
    const stamp = headers.get('x-sepay-timestamp') ?? '';
    if (!/^\d{10}$/.test(stamp) || Math.abs(now / 1000 - Number(stamp)) > DRIFT) return false;
    return safeEqual(headers.get('x-sepay-signature') ?? '', `sha256=${createHmac('sha256', config.secret).update(`${stamp}.${body}`).digest('hex')}`);
  }
  return Boolean(config.apiKey) && safeEqual(headers.get('authorization') ?? '', `Apikey ${config.apiKey}`);
}

const payload = z.object({
  id: z.coerce.number().int(), gateway: z.string().default(''), transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
  content: z.string().nullish(), code: z.string().nullish(), transferType: z.enum(['in', 'out']), transferAmount: z.coerce.number().int().min(0).max(2_000_000_000), referenceCode: z.string().nullish(),
});

/** null nghĩa là tiền ra, không cần xử lý */
export function readSepay(body: string): Transfer | null {
  const p = payload.parse(JSON.parse(body));
  if (p.transferType === 'out' || p.transferAmount === 0) return null;
  return { providerId: `sepay-${p.id}`, bank: p.gateway.slice(0, 60), amount: p.transferAmount, content: `${p.content ?? ''} ${p.code ?? ''}`.trim().slice(0, 500), reference: (p.referenceCode ?? '').slice(0, 100), paidAt: new Date(`${p.transactionDate.replace(' ', 'T')}+07:00`) };
}
