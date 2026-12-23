import type { Metadata } from 'next';
import { verifyAction } from '@/actions/auth';
import { ActionForm, SubmitButton } from '@/components/form';
import { PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Xác thực email', robots: { index: false }, referrer: 'no-referrer' };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return (
    <div className="wrap max-w-md pt-10">
      <PageTitle note="Bấm nút bên dưới để xác nhận địa chỉ email này là của bạn.">Xác thực email</PageTitle>
      <ActionForm action={verifyAction} inlineSuccess><input type="hidden" name="token" value={token} /><SubmitButton>Xác thực email</SubmitButton></ActionForm>
    </div>
  );
}
