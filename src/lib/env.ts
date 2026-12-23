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

/** Giao Hàng Nhanh: phí giao theo địa chỉ, tạo vận đơn, theo dõi đơn */
export function ghnConfig() {
  const token = get('GHN_TOKEN');
  const shopId = Number(get('GHN_SHOP_ID'));
  if (!token || !Number.isInteger(shopId) || shopId <= 0) return null;
  const endpoint = (get('GHN_ENDPOINT') ?? 'https://online-gateway.ghn.vn').replace(/\/+$/, '');
  return { token, shopId, endpoint, sandbox: endpoint.includes('dev-'), webhookSecret: get('GHN_WEBHOOK_SECRET') };
}

/** SePay báo khi có tiền vào tài khoản ngân hàng. Dùng một trong hai cách xác thực. */
export function sepayConfig() {
  const secret = get('SEPAY_WEBHOOK_SECRET');
  const apiKey = get('SEPAY_API_KEY');
  return secret || apiKey ? { secret, apiKey } : null;
}

export function googleConfig() {
  const clientId = get('GOOGLE_CLIENT_ID');
  const clientSecret = get('GOOGLE_CLIENT_SECRET');
  return clientId && clientSecret ? { clientId, clientSecret, authUrl: get('GOOGLE_AUTH_URL') ?? 'https://accounts.google.com/o/oauth2/v2/auth', tokenUrl: get('GOOGLE_TOKEN_URL') ?? 'https://oauth2.googleapis.com/token' } : null;
}

/** Trợ lý sách dùng mô hình ngôn ngữ qua giao diện chat/completions. Chưa có khóa thì trợ lý trả lời theo luật có sẵn. */
export function aiConfig() {
  const key = get('AI_API_KEY');
  const model = get('AI_MODEL');
  const baseUrl = get('AI_BASE_URL')?.replace(/\/+$/, '');
  return key && model && baseUrl ? { key, model, baseUrl } : null;
}
