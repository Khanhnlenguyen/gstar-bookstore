import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { testMailAction } from '@/actions/admin';
import { ActionForm, SubmitButton } from '@/components/form';
import { listEmails } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { bankConfig, mailConfig, momoConfig, siteUrl, vnpayConfig } from '@/lib/env';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Thanh toán và email' };

export default async function AdminConnections() {
  await requireAdmin();
  const emails = await listEmails();
  const [vnpay, momo, bank, mail] = [vnpayConfig(), momoConfig(), bankConfig(), mailConfig()];
  const base = siteUrl();
  return (
    <>
      <h1 className="mb-2 text-3xl">Thanh toán và email</h1>
      <p className="mb-6 max-w-3xl text-ink-soft">Các mã bí mật được khai báo ở Vercel, mục Settings, Environment Variables. Sau khi thêm hoặc sửa, hãy bấm Redeploy để có hiệu lực. Website tự hiện các cách thanh toán đã có đủ mã.</p>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card title="VNPay" on={Boolean(vnpay)} note={vnpay ? (vnpay.sandbox ? 'Môi trường thử, không trừ tiền thật.' : 'Đang nhận tiền thật.') : 'Đăng ký miễn phí tài khoản thử tại sandbox.vnpayment.vn/devreg. Mã được gửi qua email.'} names={['VNPAY_TMN_CODE', 'VNPAY_HASH_SECRET']}><p>Địa chỉ IPN khai báo với VNPay: <Code>{`${base}/api/vnpay/ipn`}</Code></p><p>Khi nhận tiền thật, thêm <Code>VNPAY_URL</Code> với địa chỉ thanh toán chính thức mà VNPay cấp.</p></Card>
        <Card title="MoMo" on={Boolean(momo)} note={momo ? (momo.sandbox ? 'Môi trường thử, không trừ tiền thật.' : 'Đang nhận tiền thật.') : 'Đăng ký tại business.momo.vn để nhận bộ mã.'} names={['MOMO_PARTNER_CODE', 'MOMO_ACCESS_KEY', 'MOMO_SECRET_KEY']}><p>Khi nhận tiền thật, thêm <Code>MOMO_ENDPOINT</Code> là <Code>https://payment.momo.vn</Code></p></Card>
        <Card title="Chuyển khoản VietQR" on={Boolean(bank)} note={bank ? `${bank.bank}, ${bank.account}, ${bank.holder}` : 'Khách quét mã QR để chuyển khoản, quản trị viên tự kiểm tra và xác nhận.'} names={['BANK_CODE', 'BANK_ACCOUNT', 'BANK_HOLDER']}><p><Code>BANK_CODE</Code> là tên viết tắt của ngân hàng, ví dụ <Code>vietcombank</Code> hoặc <Code>mbbank</Code>.</p></Card>
        <Card title="Email tự động" on={Boolean(mail)} note={mail ? `Gửi từ ${mail.from} qua ${mail.host}` : 'Dùng Gmail: bật xác minh 2 bước, rồi tạo mật khẩu ứng dụng tại myaccount.google.com/apppasswords.'} names={['SMTP_USER', 'SMTP_PASS']}>{mail && <ActionForm action={testMailAction}><SubmitButton className="btn-line btn-small">Gửi thư thử cho tôi</SubmitButton></ActionForm>}</Card>
      </div>
      <h2 className="mt-10 mb-3 text-xl">Nhật ký email</h2>
      {emails.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin"><thead><tr><th>Thời gian</th><th>Người nhận</th><th>Tiêu đề</th><th>Kết quả</th></tr></thead><tbody>{emails.map(e => <tr key={e.id}><td className="whitespace-nowrap">{formatDateTime(e.createdAt)}</td><td>{e.recipient}</td><td>{e.subject}</td><td>{{ sent: 'Đã gửi', skipped: 'Chưa cấu hình', failed: 'Lỗi' }[e.status]}{e.error && <span className="block max-w-sm text-ruby">{e.error}</span>}</td></tr>)}</tbody></table></div> : <p className="text-ink-soft">Chưa có email nào.</p>}
    </>
  );
}

const Code = ({ children }: { children: string }) => <code className="bg-mist px-1.5 py-0.5 text-sm break-all">{children}</code>;
const Card = ({ title, on, note, names, children }: { title: string; on: boolean; note: string; names: string[]; children?: ReactNode }) => (
  <section className="panel space-y-3"><h2 className="flex items-center gap-3 text-xl">{title}<span className={`rounded-md px-2 py-0.5 font-sans text-sm font-semibold tracking-normal ${on ? 'bg-leaf-soft text-leaf' : 'bg-mist text-ink-soft'}`}>{on ? 'Đang bật' : 'Chưa bật'}</span></h2><p>{note}</p>{!on && <p>Biến cần khai báo: {names.map(n => <span key={n} className="mr-1.5 inline-block"><Code>{n}</Code></span>)}</p>}{children}</section>
);
