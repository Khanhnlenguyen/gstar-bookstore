import type { Metadata } from 'next';
import Link from 'next/link';
import { assignTransferAction, ignoreTransferAction } from '@/actions/ops';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { Empty } from '@/components/ui';
import { listTransfers } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { sepayConfig } from '@/lib/env';
import { OUTCOME } from '@/lib/services/bank';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Chuyển khoản' };
const TONE = { paid: 'bg-leaf-soft text-leaf', partial: 'bg-star-soft', extra: 'bg-star-soft', late: 'bg-ruby-soft text-ruby-deep', unknown: 'bg-ruby-soft text-ruby-deep', ignored: 'bg-mist text-ink-soft' } as const;

export default async function AdminTransfers() {
  await requireStaff('don-hang');
  const list = await listTransfers();
  return (
    <>
      <h1 className="mb-2 text-3xl">Chuyển khoản</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Tiền vào tài khoản ngân hàng được SePay báo về và tự khớp với đơn theo mã đơn trong nội dung chuyển khoản.</p>
      {!sepayConfig() && <p className="mb-6 rounded-2xl border-l-8 border-star bg-card p-4">Chưa nối SePay nên nhân viên vẫn phải tự kiểm tra và xác nhận tiền ở từng đơn. <Link href="/admin/ket-noi" className="link">Xem cách bật</Link></p>}
      {list.length ? <ul className="space-y-3">{list.map(({ row: t, code }) => (
        <li key={t.id} className="panel"><div className="flex flex-wrap items-center gap-x-5 gap-y-2"><b className="font-display text-2xl tabular-nums">{money(t.amount)}</b><span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${TONE[t.outcome]}`}>{OUTCOME[t.outcome]}</span>{code && <Link href={`/admin/don-hang/${t.orderId}`} className="link">{code}</Link>}<span className="text-sm text-ink-soft sm:ml-auto">{t.bank}, {formatDateTime(t.paidAt)}</span></div>
          <p className="mt-2 text-sm break-all"><span className="text-ink-soft">Nội dung:</span> {t.content || 'Không có'}</p>
          {t.outcome === 'unknown' && <div className="mt-4 flex flex-wrap items-start gap-3"><ActionForm action={assignTransferAction} className="flex flex-wrap items-start gap-3"><input type="hidden" name="id" value={t.id} /><Field name="code" label="Gắn vào đơn" placeholder="GS…" maxLength={20} className="uppercase" /><SubmitButton className="btn-dark mt-7">Gắn</SubmitButton></ActionForm><ActionForm action={ignoreTransferAction} confirm="Bỏ qua khoản tiền này? Dùng khi tiền không liên quan đến đơn hàng."><input type="hidden" name="id" value={t.id} /><SubmitButton className="btn-line mt-7">Không phải tiền đơn hàng</SubmitButton></ActionForm></div>}</li>
      ))}</ul> : <Empty title="Chưa có giao dịch nào" />}
    </>
  );
}
