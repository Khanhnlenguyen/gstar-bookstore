import { momoConfig } from '@/lib/env';
import { finishPayment } from '@/lib/payments/finish';
import { readMomoResult } from '@/lib/payments/momo';

export async function POST(request: Request) {
  const config = momoConfig();
  const body: unknown = await request.json().catch(() => null);
  const result = config && body && typeof body === 'object' ? readMomoResult(config, body as Record<string, unknown>) : null;
  if (!result) return new Response(null, { status: 400 });
  await finishPayment('momo', result);
  return new Response(null, { status: 204 });
}
