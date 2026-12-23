import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { registerAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { AuthFrame } from '@/components/auth-frame';
import { GoogleButton } from '@/components/google-button';
import { getUser } from '@/lib/auth';
import { safePath } from '@/lib/text';

export const metadata: Metadata = { title: 'Tạo tài khoản' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const next = safePath((await searchParams).tiep, '');
  if (await getUser()) redirect(next || '/tai-khoan');
  return (
    <AuthFrame title="Tạo tài khoản" note="Tích sao đổi quà, theo dõi đơn hàng và giữ giỏ hàng trên mọi thiết bị.">
      <GoogleButton next={next} />
      <ActionForm action={registerAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="name" label="Họ tên" autoComplete="name" maxLength={80} />
        <Field name="email" label="Email" type="email" autoComplete="email" maxLength={120} />
        <Field name="password" label="Mật khẩu" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có cả chữ và số" maxLength={128} />
        <Field name="confirm" label="Nhập lại mật khẩu" type="password" autoComplete="new-password" maxLength={128} />
        <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="marketing" className="mt-0.5 size-4 accent-emerald dark:accent-star" />Gửi email cho tôi khi có ưu đãi hoặc khi tôi để quên sách trong giỏ</label>
        <SubmitButton className="btn-primary w-full">Tạo tài khoản</SubmitButton>
        <p className="text-sm text-ink-soft">Khi tạo tài khoản, bạn đồng ý với <Link href="/chinh-sach/dieu-khoan" className="underline">điều khoản</Link> và <Link href="/chinh-sach/bao-mat" className="underline">chính sách bảo mật</Link>.</p>
      </ActionForm>
      <p className="mt-6">Đã có tài khoản? <Link href="/dang-nhap" className="link">Đăng nhập</Link></p>
    </AuthFrame>
  );
}
