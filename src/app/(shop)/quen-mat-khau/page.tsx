import type { Metadata } from 'next';
import { forgotAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { AuthFrame } from '@/components/auth-frame';
import { mailConfig } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Quên mật khẩu' };

export default function ForgotPage() {
  return (
    <AuthFrame title="Quên mật khẩu" note="Nhập email của tài khoản để nhận liên kết đặt mật khẩu mới.">
      {!mailConfig() && <p className="mb-5 rounded-xl bg-star-soft px-4 py-3">Website chưa bật chức năng gửi email. Vui lòng liên hệ nhà sách để được hỗ trợ.</p>}
      <ActionForm action={forgotAction} className="space-y-4" inlineSuccess>
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <SubmitButton className="btn-primary w-full">Gửi liên kết</SubmitButton>
      </ActionForm>
    </AuthFrame>
  );
}
