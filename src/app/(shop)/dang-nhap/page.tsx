import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loginAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { PageTitle } from '@/components/ui';
import { getUser } from '@/lib/auth';
import { safePath } from '@/lib/text';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  const next = safePath(query.tiep, '');
  if (await getUser()) redirect(next || '/tai-khoan');
  return (
    <div className="wrap max-w-md pt-10">
      <PageTitle>Đăng nhập</PageTitle>
      {query['da-doi'] && <p role="status" className="mb-5 bg-leaf-soft px-4 py-3 text-leaf">Đã đổi mật khẩu. Bạn hãy đăng nhập bằng mật khẩu mới.</p>}
      <ActionForm action={loginAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Field name="password" label="Mật khẩu" type="password" autoComplete="current-password" />
        <SubmitButton className="btn-primary w-full">Đăng nhập</SubmitButton>
      </ActionForm>
      <p className="mt-6 flex flex-wrap justify-between gap-2"><Link href="/quen-mat-khau" className="link">Quên mật khẩu?</Link><Link href={`/dang-ky${next ? `?tiep=${encodeURIComponent(next)}` : ''}`} className="link">Tạo tài khoản mới</Link></p>
    </div>
  );
}
