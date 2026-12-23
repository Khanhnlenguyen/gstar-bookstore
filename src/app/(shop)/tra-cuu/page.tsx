import type { Metadata } from 'next';
import { lookupAction } from '@/actions/shop';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Tra cứu đơn hàng' };

export default function LookupPage() {
  return (
    <div className="wrap max-w-lg pt-12">
      <PageTitle note="Dùng mã đơn trong email xác nhận và email bạn đã nhập khi đặt hàng.">Tra cứu đơn hàng</PageTitle>
      <ActionForm action={lookupAction} className="panel space-y-4 sm:p-8!">
        <Field name="code" label="Mã đơn hàng" placeholder="GS..." maxLength={20} autoCapitalize="characters" />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <SubmitButton>Xem đơn hàng</SubmitButton>
      </ActionForm>
    </div>
  );
}
