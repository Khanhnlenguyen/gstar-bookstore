/** Đọc cấu hình từ biến môi trường. Chức năng nào chưa có mã thì tự tắt. */
const get = (name: string) => process.env[name]?.trim() || undefined;

export function siteUrl(): string {
  const url = get('SITE_URL')
    ?? (get('VERCEL_PROJECT_PRODUCTION_URL') && `https://${get('VERCEL_PROJECT_PRODUCTION_URL')}`)
    ?? 'http://localhost:3000';
  return url.replace(/\/+$/, '');
}

export function vnpayConfig() {
  const tmnCode = get('VNPAY_TMN_CODE');
  const secret = get('VNPAY_HASH_SECRET');
  if (!tmnCode || !secret) return null;
  const url = get('VNPAY_URL') ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
  return { tmnCode, secret, url, sandbox: url.includes('sandbox') };
}

export function momoConfig() {
  const partnerCode = get('MOMO_PARTNER_CODE');
  const accessKey = get('MOMO_ACCESS_KEY');
  const secret = get('MOMO_SECRET_KEY');
  if (!partnerCode || !accessKey || !secret) return null;
  const endpoint = (get('MOMO_ENDPOINT') ?? 'https://test-payment.momo.vn').replace(/\/+$/, '');
  return { partnerCode, accessKey, secret, endpoint, sandbox: endpoint.includes('test-payment') };
}

/** Chuyển khoản qua mã VietQR vào tài khoản của cửa hàng */
export function bankConfig() {
  const bank = get('BANK_CODE');
  const account = get('BANK_ACCOUNT');
  const holder = get('BANK_HOLDER');
  return bank && account && holder ? { bank, account, holder } : null;
}

export function mailConfig() {
  const user = get('SMTP_USER');
  const pass = get('SMTP_PASS')?.replace(/\s+/g, ''); // Google hiển thị mật khẩu ứng dụng có dấu cách
  if (!user || !pass) return null;
  const port = Number(get('SMTP_PORT') ?? 465);
  return { user, pass, port, host: get('SMTP_HOST') ?? 'smtp.gmail.com', from: get('MAIL_FROM') ?? user };
}
