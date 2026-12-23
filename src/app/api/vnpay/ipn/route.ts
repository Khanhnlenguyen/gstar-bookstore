import type { NextRequest } from 'next/server';
import { vnpayConfig } from '@/lib/env';
import { finishPayment } from '@/lib/payments/finish';
import { readVnpayResult } from '@/lib/payments/vnpay';

const reply = (RspCode: string, Message: string) => Response.json({ RspCode, Message });

/** VNPay gọi thẳng máy chủ để báo kết quả, kể cả khi khách đã đóng trình duyệt */
export async function GET(request: NextRequest) {
  try {
    const config = vnpayConfig();
    const result = config && readVnpayResult(config, request.nextUrl.searchParams);
    if (!result) return reply('97', 'Invalid signature');
    const { outcome } = await finishPayment('vnpay', result);
    if (outcome === 'not_found') return reply('01', 'Order not found');
    if (outcome === 'wrong_amount') return reply('04', 'Invalid amount');
    if (outcome === 'already') return reply('02', 'Order already confirmed');
    return reply('00', 'Confirm Success');
  } catch (error) {
    console.error('Lỗi IPN VNPay:', error);
    return reply('99', 'Unknown error');
  }
}
