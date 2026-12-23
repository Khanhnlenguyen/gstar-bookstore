'use client';

import { resendVerifyAction } from '@/actions/auth';
import { ActionForm, SubmitButton } from './form';

export function VerifyNotice({ email }: { email: string }) {
  return (
    <div className="mb-8 bg-star-soft p-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
      <p>Email <b>{email}</b> chưa được xác thực. Hãy mở thư chúng tôi đã gửi để hoàn tất.</p>
      <ActionForm action={resendVerifyAction} className="mt-3 shrink-0 sm:mt-0"><SubmitButton className="btn-line btn-small">Gửi lại thư</SubmitButton></ActionForm>
    </div>
  );
}
