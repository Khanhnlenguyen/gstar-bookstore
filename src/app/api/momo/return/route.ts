import type { NextRequest } from 'next/server';
import { momoConfig } from '@/lib/env';
import { backToOrder, finishPayment } from '@/lib/payments/finish';
import { readMomoResult } from '@/lib/payments/momo';

export async function GET(request: NextRequest) {
  const config = momoConfig();
  const result = config && readMomoResult(config, Object.fromEntries(request.nextUrl.searchParams));
  return backToOrder(result ? await finishPayment('momo', result) : null);
}
