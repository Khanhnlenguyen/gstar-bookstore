'use client';

import { payAgainAction, type OrderState } from '@/actions/shop';
import type { ActionState } from '@/lib/action';
import { ActionForm, SubmitButton } from './form';

export function PayAgain({ code, accessKey, label }: { code: string; accessKey?: string; label: string }) {
  async function pay(state: ActionState, form: FormData): Promise<OrderState> {
    const result = await payAgainAction(state, form);
    if (result.redirect) window.location.assign(result.redirect);
    return result;
  }
  return (
    <ActionForm action={pay} className="mt-4">
      <input type="hidden" name="code" value={code} />{accessKey && <input type="hidden" name="key" value={accessKey} />}
      <SubmitButton>{label}</SubmitButton>
    </ActionForm>
  );
}
