import type { Metadata } from 'next';
import { forgotAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { PageTitle } from '@/components/ui';
import { mailConfig } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Quên mật khẩu' };

export default function ForgotPage() {
  return (
    <div className="wrap max-w-md pt-10">
      <PageTitle note="Nhập email của tài khoản để nhận liên kết đặt mật khẩu mới.">Quên mật khẩu</PageTitle>
      {!mailConfig() && <p className="mb-5 bg-star-soft px-4 py-3">Website chưa bật chức năng gửi email. Vui lòng liên hệ nhà sách để được hỗ trợ.</p>}
      <ActionForm action={forgotAction} className="space-y-4" inlineSuccess>
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <SubmitButton className="btn-primary w-full">Gửi liên kết</SubmitButton>
      </ActionForm>
    </div>
  );
}
