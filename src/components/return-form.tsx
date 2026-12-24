'use client';

import { Minus, Plus, RefreshCw, Wallet } from 'lucide-react';
import { useState } from 'react';
import { requestReturnAction, type OrderState } from '@/actions/shop';
import type { ActionState } from '@/lib/action';
import { RETURN_REASON, type ReturnReason } from '@/lib/order-status';
import { smallCover } from '@/lib/cover';
import { money } from '@/lib/text';
import { ActionForm, Field, SelectField, SubmitButton, TextField } from './form';
import { PhotoField } from './photo-field';

type Item = { bookId: number; title: string; image: string; left: number; back: number; quantity: number };

export function ReturnForm({ code, accessKey, items, shipping, max }: { code: string; accessKey?: string; items: Item[]; shipping: number; max: number }) {
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [kind, setKind] = useState<'refund' | 'exchange'>('refund');
  const [reason, setReason] = useState<ReturnReason | ''>('');
  const total = items.reduce((s, i) => s + (counts[i.bookId] ?? 0), 0);
  const everything = items.every(i => (counts[i.bookId] ?? 0) === i.quantity);
  const refund = Math.min(max, items.reduce((s, i) => s + (counts[i.bookId] ?? 0) * i.back, 0) + (everything && reason && reason !== 'doi-y' ? shipping : 0));

  async function send(state: ActionState, form: FormData): Promise<OrderState> {
    const result = await requestReturnAction(state, form);
    if (result.redirect) window.location.assign(result.redirect);
    return result;
  }
  return (
    <ActionForm action={send} className="grid items-start gap-10 lg:grid-cols-[1fr_20rem]">
      <input type="hidden" name="code" value={code} />{accessKey && <input type="hidden" name="key" value={accessKey} />}
      <div className="space-y-9">
        <fieldset><legend className="font-display text-2xl font-semibold">Chọn sách cần đổi trả</legend>
          <ul className="mt-4 space-y-3">{items.map(i => {
            const n = counts[i.bookId] ?? 0;
            const set = (v: number) => setCounts(old => ({ ...old, [i.bookId]: Math.max(0, Math.min(i.left, v)) }));
            return (
              <li key={i.bookId} className={`flex items-center gap-4 rounded-2xl border p-3 transition-colors ${n ? 'border-emerald bg-emerald/8 dark:border-star dark:bg-star/10' : 'border-line'} ${i.left ? '' : 'opacity-60'}`}>
                <input type="hidden" name={`sach-${i.bookId}`} value={n} />
                <img src={smallCover(i.image)} alt="" className="h-20 w-[3.4rem] rounded-[2px_4px_4px_2px] object-cover shadow" />
                <p className="min-w-0 grow"><span className="font-semibold">{i.title}</span><span className="block text-sm text-ink-soft">{i.left ? `Đã mua ${i.quantity} cuốn, hoàn ${money(i.back)} mỗi cuốn` : 'Đã nằm trong một yêu cầu khác'}</span></p>
                <div className="flex items-center"><button type="button" className="btn-icon hover:bg-mist" disabled={!n} onClick={() => set(n - 1)} aria-label={`Bớt ${i.title}`}><Minus size={18} /></button><span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{n}</span><button type="button" className="btn-icon hover:bg-mist" disabled={n >= i.left} onClick={() => set(n + 1)} aria-label={`Thêm ${i.title}`}><Plus size={18} /></button></div>
              </li>
            );
          })}</ul>
        </fieldset>
        <fieldset><legend className="font-display text-2xl font-semibold">Bạn muốn</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{([['refund', 'Trả sách, nhận lại tiền', Wallet], ['exchange', 'Đổi lấy cuốn khác cùng tên', RefreshCw]] as const).map(([value, label, Icon]) => (
            <label key={value} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-4 font-semibold transition-colors hover:border-ink-soft has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10"><input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="accent-emerald dark:accent-star" /><Icon size={20} aria-hidden />{label}</label>
          ))}</div>
        </fieldset>
        <div className="grid gap-5">
          <SelectField name="reason" label="Lý do" value={reason} onChange={e => setReason(e.target.value as ReturnReason)}><option value="" disabled>Chọn lý do</option>{Object.entries(RETURN_REASON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</SelectField>
          <TextField name="detail" label="Mô tả" rows={4} maxLength={1000} placeholder="Ví dụ: trang 45 đến 60 bị mờ chữ" />
          <PhotoField name="pictures" label="Ảnh chụp sách" hint={reason === 'doi-y' ? 'Không bắt buộc. Sách cần còn nguyên, chưa viết vẽ.' : 'Chụp rõ chỗ lỗi. Chỉ bạn và nhà sách xem được ảnh này.'} />
          {kind === 'refund' && <Field name="refundTo" label="Tài khoản nhận tiền hoàn" maxLength={200} placeholder="Tên ngân hàng, số tài khoản, chủ tài khoản" hint="Nhà sách xóa thông tin này sau khi hoàn tiền xong." autoComplete="off" />}
        </div>
      </div>
      <aside className="rounded-3xl bg-mist p-6 lg:sticky lg:top-24">
        <p className="flex justify-between"><span>Số cuốn</span><b className="tabular-nums">{total}</b></p>
        {kind === 'refund' ? <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3"><span>Dự kiến hoàn</span><b key={refund} className="animate-lat-so font-display text-2xl text-ruby tabular-nums">{money(refund)}</b></p> : <p className="mt-3 border-t border-line pt-3 text-sm">Nhà sách gửi cuốn mới sau khi nhận lại sách cũ, bạn không trả thêm phí.</p>}
        <SubmitButton className="btn-primary mt-5 w-full" disabled={!total}>Gửi yêu cầu</SubmitButton>
      </aside>
    </ActionForm>
  );
}
