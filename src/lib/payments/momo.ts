import { createHmac } from 'node:crypto';
import { safeEqual } from '../crypto';
import type { momoConfig } from '../env';
import { UserError } from '../errors';

/** MoMo v2 captureWallet: https://developers.momo.vn/v3/docs/payment/api/wallet/onetime/ */
type Config = NonNullable<ReturnType<typeof momoConfig>>;

export const MOMO_MIN = 1_000;
export const MOMO_MAX = 50_000_000;

const sign = (fields: Record<string, string | number>, secret: string) =>
  createHmac('sha256', secret).update(Object.keys(fields).sort().map(k => `${k}=${fields[k]}`).join('&')).digest('hex');

export async function createMomoPayment(config: Config, input: {
  txnRef: string; amount: number; orderInfo: string; redirectUrl: string; ipnUrl: string; expireMinutes: number;
}): Promise<string> {
  const signed = {
    partnerCode: config.partnerCode, requestId: input.txnRef, amount: input.amount, orderId: input.txnRef, orderInfo: input.orderInfo,
    redirectUrl: input.redirectUrl, ipnUrl: input.ipnUrl, requestType: 'captureWallet', extraData: '',
  };
  const body = { ...signed, orderExpireTime: input.expireMinutes, lang: 'vi', signature: sign({ ...signed, accessKey: config.accessKey }, config.secret) };
  let data: { resultCode?: number; payUrl?: string; message?: string } | null = null;
  let status = 0;
  try {
    const response = await fetch(`${config.endpoint}/v2/gateway/api/create`, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000),
    });
    status = response.status;
    data = await response.json().catch(() => null);
  } catch (error) {
    console.error('Không gọi được MoMo:', error);
  }
  if (data?.resultCode === 0 && data.payUrl?.startsWith('https://') || (data?.payUrl && config.endpoint.startsWith('http://localhost'))) {
    return data.payUrl!;
  }
  console.error('MoMo từ chối tạo giao dịch:', status, data?.resultCode, data?.message);
  throw new UserError('Chưa kết nối được MoMo. Đơn hàng vẫn được giữ, bạn hãy thử lại hoặc chọn cách thanh toán khác.');
}

const RESULT_FIELDS = ['amount', 'extraData', 'message', 'orderId', 'orderInfo', 'orderType', 'partnerCode', 'payType', 'requestId', 'responseTime', 'resultCode', 'transId'] as const;

/** Kiểm tra chữ ký kết quả, dùng chung cho IPN và trang quay về. Trả null nếu chữ ký sai. */
export function readMomoResult(config: Config, data: Record<string, unknown>) {
  const fields: Record<string, string> = { accessKey: config.accessKey };
  for (const key of RESULT_FIELDS) fields[key] = String(data[key] ?? '');
  if (fields.partnerCode !== config.partnerCode || !safeEqual(sign(fields, config.secret), String(data.signature ?? ''))) return null;
  const { accessKey: _hidden, ...raw } = fields;
  return { txnRef: fields.orderId!, amount: Number(fields.amount), success: fields.resultCode === '0', providerTxn: fields.transId!, raw };
}
