import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setupAction } from '@/actions/auth';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { getDb } from '@/lib/db';
import { hasAdmin } from '@/lib/services/accounts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tạo quản trị viên', robots: { index: false } };

export default async function SetupPage() {
  if (await hasAdmin(await getDb())) redirect('/dang-nhap?tiep=/admin');
  return (
    <main className="grid min-h-dvh place-items-center bg-star p-4">
      <div className="w-full max-w-md bg-white p-6 sm:p-8">
        <img src="/logo.png" alt="G-STAR Bookstore" className="h-14" />
        <h1 className="mt-6 text-3xl">Tạo quản trị viên</h1>
        <p className="mt-2 mb-6 text-cocoa-soft">Website chưa có quản trị viên. Tài khoản đầu tiên tạo tại đây sẽ có toàn quyền, và trang này sẽ tự đóng.</p>
        <ActionForm action={setupAction} className="space-y-4">
          <Field name="name" label="Họ tên" autoComplete="name" />
          <Field name="email" label="Email" type="email" autoComplete="email" />
          <Field name="password" label="Mật khẩu" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có cả chữ và số" />
          <Field name="confirm" label="Nhập lại mật khẩu" type="password" autoComplete="new-password" />
          <SubmitButton className="btn-primary w-full">Tạo tài khoản</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
