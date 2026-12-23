import type { Metadata } from 'next';
import Link from 'next/link';
import { returnAction } from '@/actions/ops';
import { ActionForm, Field, SubmitButton, TextField } from '@/components/form';
import { Empty } from '@/components/ui';
import { listReturns } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { RETURN_REASON, RETURN_STATUS } from '@/lib/order-status';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Đổi trả' };

export default async function AdminReturns({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('don-hang');
  const query = await searchParams;
  const all = query.xem === 'tat-ca';
  const list = await listReturns({ open: !all, code: query.ma?.slice(0, 20) });
  const hidden = (id: number, step: string) => <><input type="hidden" name="id" value={id} /><input type="hidden" name="step" value={step} /></>;
  return (
    <>
      <h1 className="mb-6 text-3xl">Đổi trả</h1>
      <nav aria-label="Lọc yêu cầu" className="mb-6 flex gap-1">{[['/admin/doi-tra', 'Đang xử lý', !all && !query.ma], ['/admin/doi-tra?xem=tat-ca', 'Tất cả', all]].map(([href, label, on]) => <Link key={String(label)} href={String(href)} aria-current={on ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${on ? 'bg-night text-white dark:bg-star dark:text-night' : 'bg-card hover:bg-star-soft'}`}>{label}</Link>)}</nav>
      {list.length ? <ul className="space-y-5">{list.map(r => (
        <li key={r.id} className="panel grid gap-6 xl:grid-cols-[1fr_24rem]">
          <div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1"><b className="font-display text-xl">{r.code}</b><span className="rounded-full bg-star-soft px-3 py-0.5 text-sm font-semibold">{RETURN_STATUS[r.status]}</span><span className="text-sm text-ink-soft">{formatDateTime(r.createdAt)}</span></p>
            <p className="mt-2">{r.kind === 'refund' ? 'Trả sách, hoàn tiền' : 'Đổi sách'}, {RETURN_REASON[r.reason].toLowerCase()}. Đơn <Link href={`/admin/don-hang/${r.orderId}`} className="link">{r.order.code}</Link> của {r.order.receiver}, {r.order.phone}</p>
            <p className="mt-3 rounded-2xl bg-mist px-4 py-3 whitespace-pre-line">{r.detail}</p>
            <ul className="mt-4 space-y-2">{r.items.map(i => <li key={i.bookId} className="flex items-center gap-3 text-sm"><img src={i.image} alt="" className="h-12 w-8 rounded-sm object-cover" /><span className="grow">{i.title} x {i.quantity}</span><span className="tabular-nums">{money(i.amount)}</span></li>)}</ul>
            {r.pictures.length > 0 && <p className="mt-4 flex flex-wrap gap-2">{r.pictures.map((id, i) => <a key={id} href={`/api/anh-doi-tra/${id}`} target="_blank" rel="noreferrer"><img src={`/api/anh-doi-tra/${id}`} alt={`Ảnh ${i + 1} khách gửi`} loading="lazy" className="size-24 rounded-xl object-cover" /></a>)}</p>}
          </div>
          <div className="space-y-4">
            {r.kind === 'refund' && <p>Dự kiến hoàn <b className="font-display text-xl text-ruby">{money(r.refundAmount)}</b>{r.refundTo && <span className="mt-1 block text-sm break-words">Chuyển đến: {r.refundTo}</span>}</p>}
            {r.reply && <p className="text-sm text-ink-soft">Đã nhắn khách: {r.reply}</p>}
            {r.status === 'requested' && <><ActionForm action={returnAction} className="space-y-3">{hidden(r.id, 'duyet')}<TextField name="reply" label="Hướng dẫn gửi sách về" rows={3} maxLength={500} defaultValue="Bạn đóng gói sách và gửi về địa chỉ nhà sách, ghi mã đổi trả lên gói hàng." /><SubmitButton>Đồng ý</SubmitButton></ActionForm>
              <details><summary className="text-sm text-ink-soft">Từ chối yêu cầu</summary><ActionForm action={returnAction} className="mt-3 space-y-3">{hidden(r.id, 'tu-choi')}<TextField name="reply" label="Lý do từ chối" rows={2} maxLength={500} /><SubmitButton className="btn-line">Từ chối</SubmitButton></ActionForm></details></>}
            {r.status === 'approved' && <ActionForm action={returnAction} className="space-y-3">{hidden(r.id, 'nhan')}<label className="flex items-start gap-2.5"><input type="checkbox" name="restock" defaultChecked={r.reason === 'doi-y' || r.reason === 'giao-sai'} className="mt-0.5 size-5 accent-emerald dark:accent-star" /><span>Sách còn bán được, cộng lại vào kho</span></label><SubmitButton>Đã nhận lại sách</SubmitButton></ActionForm>}
            {r.status === 'received' && (r.kind === 'refund'
              ? <ActionForm action={returnAction} confirm="Bạn đã chuyển tiền cho khách?" className="space-y-3">{hidden(r.id, 'xong')}<Field name="amount" label="Số tiền đã hoàn (₫)" type="number" min={0} defaultValue={r.refundAmount} /><SubmitButton>Đã hoàn tiền</SubmitButton></ActionForm>
              : <ActionForm action={returnAction} confirm="Xuất kho cuốn sách thay thế?">{hidden(r.id, 'xong')}<SubmitButton>Đã gửi sách thay thế</SubmitButton></ActionForm>)}
            {r.status === 'done' && r.kind === 'refund' && <p className="text-leaf">Đã hoàn {money(r.refundAmount)}</p>}
          </div>
        </li>
      ))}</ul> : <Empty title={all ? 'Chưa có yêu cầu đổi trả nào' : 'Không có yêu cầu nào đang chờ'} />}
    </>
  );
}
