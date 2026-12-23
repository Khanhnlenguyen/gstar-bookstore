'use client';

import { KeyRound, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { disableTwoFactorAction, enableTwoFactorAction } from '@/actions/account';
import type { ActionState } from '@/lib/action';
import { starBurst } from '@/lib/effects';
import { CopyCode } from './copy-code';
import { ActionForm, Field, SubmitButton } from './form';

export function TwoFactorSetup({ secret, qr }: { secret: string; qr: string }) {
  const router = useRouter();
  const [codes, setCodes] = useState<string[]>();
  async function enable(state: ActionState, form: FormData) {
    const result = await enableTwoFactorAction(state, form);
    if (!result.error && result.ok) { setCodes(result.ok.split(' ')); starBurst(); return { ...result, ok: '' }; }
    return result;
  }
  if (codes) return (
    <div className="animate-hien-len max-w-lg rounded-3xl bg-leaf-soft p-6">
      <h2 className="flex items-center gap-2 text-2xl"><ShieldCheck aria-hidden className="text-leaf" />Đã bật xác thực hai lớp</h2>
      <p className="mt-2">Lưu 8 mã dự phòng này ở nơi an toàn. Mỗi mã dùng được một lần khi bạn không mở được ứng dụng. Trang này không hiện lại các mã.</p>
      <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-lg font-semibold">{codes.map(c => <li key={c} className="rounded-lg bg-card px-3 py-1.5 text-center">{c}</li>)}</ul>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="btn btn-dark" onClick={() => { const url = URL.createObjectURL(new Blob([`Mã dự phòng G-STAR Bookstore\n\n${codes.join('\n')}\n`], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = 'ma-du-phong-gstar.txt'; a.click(); URL.revokeObjectURL(url); }}>Tải về</button><button type="button" className="btn btn-line" onClick={() => router.refresh()}>Tôi đã lưu</button></div>
    </div>
  );
  return (
    <ol className="max-w-2xl space-y-8">
      <Step n={1} title="Cài ứng dụng xác thực"><p className="text-ink-soft">Dùng Google Authenticator, Microsoft Authenticator hoặc ứng dụng tương tự trên điện thoại.</p></Step>
      <Step n={2} title="Quét mã này"><div className="flex flex-wrap items-center gap-5"><div role="img" aria-label="Mã QR để thêm tài khoản vào ứng dụng xác thực" className="size-44 rounded-2xl bg-white p-3 shadow-lg [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /><div className="max-w-xs"><p className="text-sm text-ink-soft">Không quét được thì nhập khóa này vào ứng dụng:</p><p className="mt-1 font-mono text-sm break-all">{secret.match(/.{4}/g)!.join(' ')}</p><CopyCode code={secret} note="Dán vào ứng dụng xác thực." label="Sao chép khóa" className="mt-3" /></div></div></Step>
      <Step n={3} title="Nhập mã 6 số đang hiện trong ứng dụng">
        <ActionForm action={enable} className="flex max-w-sm flex-wrap items-start gap-3"><input type="hidden" name="secret" value={secret} /><Field name="code" label="Mã 6 số" inputMode="numeric" autoComplete="one-time-code" maxLength={7} wrapClass="w-40" className="text-center text-xl tracking-[.25em]" /><SubmitButton className="btn-primary mt-7">Bật</SubmitButton></ActionForm>
      </Step>
    </ol>
  );
}

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <li className="flex gap-4"><span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-star font-bold text-night">{n}</span><div className="grow"><h2 className="mb-2 text-xl">{title}</h2>{children}</div></li>
);

export const TwoFactorOff = ({ since, left }: { since: string; left: number }) => (
  <div className="max-w-lg rounded-3xl border border-line bg-card p-6">
    <p className="flex items-center gap-2 text-lg font-semibold text-leaf"><ShieldCheck aria-hidden />Đang bật từ {since}</p>
    <p className="mt-2 text-ink-soft">Mỗi lần đăng nhập, bạn nhập thêm mã 6 số từ ứng dụng. Bạn còn {left} mã dự phòng.</p>
    <ActionForm action={disableTwoFactorAction} confirm="Tắt xác thực hai lớp?" className="mt-5 flex flex-wrap items-start gap-3"><Field name="code" label="Nhập mã hiện tại để tắt" autoComplete="one-time-code" maxLength={12} wrapClass="grow" /><SubmitButton className="btn-line mt-7"><KeyRound size={17} aria-hidden />Tắt</SubmitButton></ActionForm>
  </div>
);
