import type { Metadata } from 'next';
import { resetAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { AuthFrame } from '@/components/auth-frame';

export const metadata: Metadata = { title: 'Đặt mật khẩu mới', robots: { index: false }, referrer: 'no-referrer' };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return (
    <AuthFrame title="Đặt mật khẩu mới">
      <ActionForm action={resetAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field name="password" label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có cả chữ và số" />
        <Field name="confirm" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
        <SubmitButton className="btn-primary w-full">Đổi mật khẩu</SubmitButton>
      </ActionForm>
    </AuthFrame>
  );
}
