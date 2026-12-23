import { createHmac } from 'node:crypto';
import { safeEqual } from '../crypto';
import type { vnpayConfig } from '../env';

/** VNPay PAY 2.1.0: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html */
type Config = NonNullable<ReturnType<typeof vnpayConfig>>;

const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*~]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`).replace(/%20/g, '+');

const canonical = (params: Record<string, string>) =>
  Object.keys(params).filter(k => params[k] !== '').sort().map(k => `${encode(k)}=${encode(params[k]!)}`).join('&');

const sign = (query: string, secret: string) => createHmac('sha512', secret).update(query, 'utf8').digest('hex');

/** yyyyMMddHHmmss theo giờ Việt Nam */
export const vnpayTime = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().replace(/\D/g, '').slice(0, 14);

export function vnpayPaymentUrl(config: Config, input: {
  txnRef: string; amount: number; orderInfo: string; returnUrl: string; ip: string; createdAt: Date; expiresAt: Date;
}): string {
  const query = canonical({
    vnp_Version: '2.1.0', vnp_Command: 'pay', vnp_TmnCode: config.tmnCode, vnp_Amount: String(input.amount * 100),
    vnp_CurrCode: 'VND', vnp_TxnRef: input.txnRef, vnp_OrderInfo: input.orderInfo, vnp_OrderType: 'other', vnp_Locale: 'vn',
    vnp_ReturnUrl: input.returnUrl, vnp_IpAddr: input.ip, vnp_CreateDate: vnpayTime(input.createdAt), vnp_ExpireDate: vnpayTime(input.expiresAt),
  });
  return `${config.url}?${query}&vnp_SecureHash=${sign(query, config.secret)}`;
}

/** Kiểm tra chữ ký dữ liệu VNPay gửi về. Trả null nếu chữ ký sai. */
export function readVnpayResult(config: Config, search: URLSearchParams) {
  const params: Record<string, string> = {};
  search.forEach((value, key) => { if (key.startsWith('vnp_')) params[key] = value; });
  const { vnp_SecureHash: hash = '', vnp_SecureHashType: _type, ...signed } = params;
  if (!safeEqual(sign(canonical(signed), config.secret), hash.toLowerCase())) return null;
  return {
    txnRef: params.vnp_TxnRef ?? '',
    amount: Number(params.vnp_Amount) / 100,
    success: params.vnp_ResponseCode === '00' && params.vnp_TransactionStatus === '00',
    providerTxn: params.vnp_TransactionNo ?? '',
    raw: signed,
  };
}
