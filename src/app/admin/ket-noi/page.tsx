import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { testMailAction } from '@/actions/admin';
import { ActionForm, SubmitButton } from '@/components/form';
import { listEmails } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { aiConfig, bankConfig, ghnConfig, googleConfig, mailConfig, momoConfig, sepayConfig, siteUrl, vnpayConfig } from '@/lib/env';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Kết nối dịch vụ' };

export default async function AdminConnections() {
  await requireAdmin();
  const emails = await listEmails();
  const [vnpay, momo, bank, mail] = [vnpayConfig(), momoConfig(), bankConfig(), mailConfig()];
  const [ghn, sepay, google, ai] = [ghnConfig(), sepayConfig(), googleConfig(), aiConfig()];
  const base = siteUrl();
  return (
    <>
      <h1 className="mb-2 text-3xl">Kết nối dịch vụ</h1>
      <p className="mb-6 max-w-3xl text-ink-soft">Các mã bí mật được khai báo ở Vercel, mục Settings, Environment Variables. Sau khi thêm hoặc sửa, hãy bấm Redeploy để có hiệu lực. Chức năng nào có đủ mã thì tự bật.</p>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card title="Email tự động" on={Boolean(mail)} note={mail ? `Gửi từ ${mail.from} qua ${mail.host}` : 'Dùng Gmail: bật xác minh 2 bước, rồi tạo mật khẩu ứng dụng tại myaccount.google.com/apppasswords.'} names={['SMTP_USER', 'SMTP_PASS']}>{mail && <ActionForm action={testMailAction}><SubmitButton className="btn-line btn-small">Gửi thư thử cho tôi</SubmitButton></ActionForm>}</Card>
        <Card title="Chuyển khoản VietQR" on={Boolean(bank)} note={bank ? `${bank.bank}, ${bank.account}, ${bank.holder}` : 'Khách quét mã QR có sẵn số tiền và mã đơn. Không cần đăng ký với ai, chỉ cần số tài khoản.'} names={['BANK_CODE', 'BANK_ACCOUNT', 'BANK_HOLDER']}><p><Code>BANK_CODE</Code> là tên viết tắt của ngân hàng, ví dụ <Code>vietcombank</Code> hoặc <Code>mbbank</Code>.</p></Card>
        <Card title="SePay, tự xác nhận chuyển khoản" on={Boolean(sepay)} note={sepay ? (sepay.secret ? 'Xác thực bằng chữ ký HMAC.' : 'Xác thực bằng khóa API.') : 'Tạo tài khoản ở my.sepay.vn, liên kết ngân hàng rồi thêm webhook. Tiền vào là đơn tự chuyển sang đã thanh toán.'} names={['SEPAY_WEBHOOK_SECRET']}><p>Địa chỉ webhook: <Code>{`${base}/api/sepay`}</Code>, sự kiện “Có tiền vào”, kiểu chứng thực HMAC-SHA256. Nếu chọn kiểu API Key thì dùng biến <Code>SEPAY_API_KEY</Code>.</p></Card>
        <Card title="Giao Hàng Nhanh" on={Boolean(ghn)} note={ghn ? `Cửa hàng ${ghn.shopId}${ghn.sandbox ? ', môi trường thử' : ''}.` : 'Đăng ký miễn phí ở khachhang.ghn.vn, tạo cửa hàng rồi lấy Token API trong phần thông tin tài khoản.'} names={['GHN_TOKEN', 'GHN_SHOP_ID']}><p>Để trạng thái tự cập nhật, đặt thêm <Code>GHN_WEBHOOK_SECRET</Code> và khai báo webhook <Code>{`${base}/api/ghn/webhook`}</Code> kèm tiêu đề <Code>X-Gstar-Key</Code> có cùng giá trị. {ghn && (ghn.webhookSecret ? 'Webhook đã có khóa.' : 'Webhook chưa có khóa.')}</p><p>Chạy thử không giao thật: thêm <Code>GHN_ENDPOINT</Code> là <Code>https://dev-online-gateway.ghn.vn</Code></p></Card>
        <Card title="Đăng nhập Google" on={Boolean(google)} note={google ? 'Nút “Tiếp tục với Google” đang hiện ở trang đăng nhập.' : 'Vào console.cloud.google.com, tạo dự án, rồi tạo OAuth client loại Web application.'} names={['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']}><p>Authorized redirect URI: <Code>{`${base}/api/google/callback`}</Code></p></Card>
        <Card title="Trợ lý Sao Nhỏ dùng AI" on={Boolean(ai)} note={ai ? `Mô hình ${ai.model}.` : 'Sao Nhỏ đang trả lời theo luật có sẵn và vẫn tìm được sách, tra được đơn. Thêm khóa của một dịch vụ AI có giao diện chat/completions để trò chuyện tự nhiên hơn. Dịch vụ này có thể tính phí theo lượt.'} names={['AI_API_KEY', 'AI_MODEL', 'AI_BASE_URL']}><p>Nếu dịch vụ AI gặp sự cố, Sao Nhỏ tự quay về trả lời theo luật.</p></Card>
        <Card title="VNPay" on={Boolean(vnpay)} note={vnpay ? (vnpay.sandbox ? 'Môi trường thử, không trừ tiền thật.' : 'Đang nhận tiền thật.') : 'Đăng ký miễn phí tài khoản thử tại sandbox.vnpayment.vn/devreg. Mã được gửi qua email.'} names={['VNPAY_TMN_CODE', 'VNPAY_HASH_SECRET']}><p>Địa chỉ IPN khai báo với VNPay: <Code>{`${base}/api/vnpay/ipn`}</Code></p><p>Khi nhận tiền thật, thêm <Code>VNPAY_URL</Code> với địa chỉ thanh toán chính thức mà VNPay cấp.</p></Card>
        <Card title="MoMo" on={Boolean(momo)} note={momo ? (momo.sandbox ? 'Môi trường thử, không trừ tiền thật.' : 'Đang nhận tiền thật.') : 'Đăng ký tại business.momo.vn để nhận bộ mã.'} names={['MOMO_PARTNER_CODE', 'MOMO_ACCESS_KEY', 'MOMO_SECRET_KEY']}><p>Khi nhận tiền thật, thêm <Code>MOMO_ENDPOINT</Code> là <Code>https://payment.momo.vn</Code></p></Card>
      </div>
      <p className="mt-5 rounded-2xl bg-card p-4 text-sm">Nên thêm <Code>CRON_SECRET</Code> với một chuỗi ngẫu nhiên dài để chỉ Vercel gọi được việc dọn dẹp hằng ngày. {process.env.CRON_SECRET ? 'Đã có.' : 'Hiện chưa có.'}</p>
      <h2 className="mt-10 mb-3 text-xl">Nhật ký email</h2>
      {emails.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin"><thead><tr><th>Thời gian</th><th>Người nhận</th><th>Tiêu đề</th><th>Kết quả</th></tr></thead><tbody>{emails.map(e => <tr key={e.id}><td className="whitespace-nowrap">{formatDateTime(e.createdAt)}</td><td>{e.recipient}</td><td>{e.subject}</td><td>{{ sent: 'Đã gửi', skipped: 'Chưa cấu hình', failed: 'Lỗi' }[e.status]}{e.error && <span className="block max-w-sm text-ruby">{e.error}</span>}</td></tr>)}</tbody></table></div> : <p className="text-ink-soft">Chưa có email nào.</p>}
    </>
  );
}

const Code = ({ children }: { children: string }) => <code className="bg-mist px-1.5 py-0.5 text-sm break-all">{children}</code>;
const Card = ({ title, on, note, names, children }: { title: string; on: boolean; note: string; names: string[]; children?: ReactNode }) => (
  <section className="panel space-y-3"><h2 className="flex items-center gap-3 text-xl">{title}<span className={`rounded-md px-2 py-0.5 font-sans text-sm font-semibold tracking-normal ${on ? 'bg-leaf-soft text-leaf' : 'bg-mist text-ink-soft'}`}>{on ? 'Đang bật' : 'Chưa bật'}</span></h2><p>{note}</p>{!on && <p>Biến cần khai báo: {names.map(n => <span key={n} className="mr-1.5 inline-block"><Code>{n}</Code></span>)}</p>}{children}</section>
);
