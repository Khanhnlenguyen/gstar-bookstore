import type { NextRequest } from 'next/server';
import { vnpayConfig } from '@/lib/env';
import { backToOrder, finishPayment } from '@/lib/payments/finish';
import { readVnpayResult } from '@/lib/payments/vnpay';

/**
 * Khách quay về từ VNPay. Dữ liệu có chữ ký của VNPay nên cũng được ghi nhận tại đây,
 * phòng khi IPN đến chậm hoặc chưa được khai báo ở môi trường thử.
 */
export async function GET(request: NextRequest) {
  const config = vnpayConfig();
  const result = config && readVnpayResult(config, request.nextUrl.searchParams);
  return backToOrder(result ? await finishPayment('vnpay', result) : null);
}
