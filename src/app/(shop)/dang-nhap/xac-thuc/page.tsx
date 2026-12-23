import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { secondStepAction } from '@/actions/auth';
import { AuthFrame } from '@/components/auth-frame';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { getUser, readTicket } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { ticketOwner } from '@/lib/services/two-factor';
import { safePath } from '@/lib/text';

export const metadata: Metadata = { title: 'Xác thực hai lớp', robots: { index: false } };

export default async function SecondStepPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const next = safePath((await searchParams).tiep, '');
  if (await getUser()) redirect(next || '/tai-khoan');
  const owner = await ticketOwner(await getDb(), await readTicket());
  if (!owner) redirect('/dang-nhap');
  return (
    <AuthFrame title="Nhập mã xác thực" note="Mở ứng dụng xác thực trên điện thoại và nhập mã 6 số đang hiện.">
      <ActionForm action={secondStepAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="code" label="Mã 6 số hoặc mã dự phòng" autoComplete="one-time-code" maxLength={12} autoFocus className="text-center text-2xl tracking-[.2em]" />
        <SubmitButton className="btn-primary w-full">Tiếp tục</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm text-ink-soft">Mất điện thoại và hết mã dự phòng? Hãy liên hệ quản trị viên để tắt lớp xác thực này. <Link href="/dang-nhap" className="link">Đăng nhập tài khoản khác</Link></p>
    </AuthFrame>
  );
}
