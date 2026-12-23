'use client';

import { Check } from 'lucide-react';
import { useTransition } from 'react';
import { checkInAction, redeemAction } from '@/actions/account';
import { starBurst } from '@/lib/effects';
import { CHECKIN, REWARDS } from '@/lib/tiers';
import { toast } from '@/lib/toast';
import { ActionForm, SubmitButton } from './form';

export function CheckIn({ done, position }: { done: boolean; position: number }) {
  const [pending, start] = useTransition();
  return (
    <div>
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">{CHECKIN.map((stars, i) => {
        const past = i < position || (i === position && done);
        const today = i === position;
        return (
          <li key={i} className={`grid justify-items-center gap-1 rounded-2xl border-2 px-1 py-3 text-center transition-colors ${past ? 'border-star bg-star text-night' : today ? 'border-star bg-star-soft' : 'border-transparent bg-mist'}`}>
            <span className="text-xs font-medium">Ngày {i + 1}</span>
            <span className="relative grid size-9 place-items-center"><img src="/star.png" alt="" className={`h-8 ${past || today ? '' : 'opacity-40 grayscale'} ${today && !done ? 'motion-safe:animate-bounce' : ''}`} />{past && <Check size={18} strokeWidth={4} aria-label="Đã nhận" className="absolute -right-1.5 -bottom-1 rounded-full bg-leaf p-0.5 text-white dark:text-night" />}</span>
            <b className="text-sm">+{stars}</b>
          </li>
        );
      })}</ol>
      <button type="button" disabled={done || pending} className="btn btn-primary mt-5" onClick={e => {
        const box = e.currentTarget.getBoundingClientRect();
        start(async () => {
          const result = await checkInAction();
          if (result.error) return toast(result.error, 'error');
          starBurst(box.left + box.width / 2, box.top, 30);
          toast(result.ok!);
        });
      }}>{done ? 'Hôm nay đã điểm danh' : 'Điểm danh nhận sao'}</button>
    </div>
  );
}

export function Rewards({ balance }: { balance: number }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">{REWARDS.map(r => {
      const enough = balance >= r.stars;
      return (
        <li key={r.key} className="flex flex-col rounded-2xl border border-line bg-card p-5">
          <p className="font-display text-xl font-semibold">{r.label}</p>
          <p className="mt-1 text-sm text-ink-soft">Cho đơn từ {r.minOrder.toLocaleString('vi-VN')}₫, dùng trong 30 ngày</p>
          <div aria-hidden className="mt-4 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-star transition-[width] duration-700" style={{ width: `${Math.min(100, balance / r.stars * 100)}%` }} /></div>
          <p className="mt-1.5 text-sm">{enough ? 'Bạn đủ sao để đổi' : `Còn thiếu ${(r.stars - balance).toLocaleString('vi-VN')} sao`}</p>
          <ActionForm action={redeemAction} confirm={`Đổi ${r.stars} sao lấy mã “${r.label}”?`} onSuccess={() => starBurst()} className="mt-auto pt-4"><input type="hidden" name="reward" value={r.key} /><SubmitButton className={`w-full ${enough ? 'btn-star' : 'btn-line'}`} disabled={!enough}>Đổi {r.stars} sao</SubmitButton></ActionForm>
        </li>
      );
    })}</ul>
  );
}
