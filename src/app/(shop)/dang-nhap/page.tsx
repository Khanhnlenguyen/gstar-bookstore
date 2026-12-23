import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loginAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { AuthFrame } from '@/components/auth-frame';
import { GoogleButton } from '@/components/google-button';
import { getUser } from '@/lib/auth';
import { safePath } from '@/lib/text';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const next = safePath(query.tiep, '');
  if (await getUser()) redirect(next || '/tai-khoan');
  return (
    <AuthFrame title="Đăng nhập">
      {query['da-doi'] && <p role="status" className="mb-5 rounded-xl bg-leaf-soft px-4 py-3 text-leaf">Đã đổi mật khẩu. Bạn hãy đăng nhập bằng mật khẩu mới.</p>}
      {query.google && <p role="alert" className="mb-5 rounded-xl bg-ruby-soft px-4 py-3 text-ruby-deep">{query.google === 'khoa' ? 'Tài khoản này đã bị khóa. Vui lòng liên hệ nhà sách.' : query.google === 'huy' ? 'Bạn chưa cho phép đăng nhập bằng Google.' : 'Chưa đăng nhập được bằng Google. Vui lòng thử lại hoặc dùng mật khẩu.'}</p>}
      <GoogleButton next={next} />
      <ActionForm action={loginAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Field name="password" label="Mật khẩu" type="password" autoComplete="current-password" />
        <SubmitButton className="btn-primary w-full">Đăng nhập</SubmitButton>
      </ActionForm>
      <p className="mt-6 flex flex-wrap justify-between gap-2"><Link href="/quen-mat-khau" className="link">Quên mật khẩu?</Link><Link href={`/dang-ky${next ? `?tiep=${encodeURIComponent(next)}` : ''}`} className="link">Tạo tài khoản mới</Link></p>
    </AuthFrame>
  );
}
