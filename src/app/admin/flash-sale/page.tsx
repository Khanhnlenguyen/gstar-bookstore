import type { Metadata } from 'next';
import { deleteFlashItemAction, deleteFlashSaleAction } from '@/actions/admin';
import { FlashItemForm, FlashSaleForm } from '@/components/admin-forms';
import { ActionForm, SubmitButton } from '@/components/form';
import { bookOptions, listFlashSales } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Flash sale' };

export default async function AdminFlashSales() {
  await requireStaff('khuyen-mai');
  const [sales, options] = await Promise.all([listFlashSales(), bookOptions()]);
  const now = new Date();
  const start = new Date(Math.ceil(now.getTime() / 3600_000) * 3600_000);
  const state = (s: (typeof sales)[number]['sale']) => !s.active ? 'Đang tắt' : s.endsAt <= now ? 'Đã kết thúc' : s.startsAt > now ? 'Sắp mở' : 'Đang chạy';
  return (
    <>
      <h1 className="mb-2 text-3xl">Flash sale</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Mỗi cuốn có số suất riêng. Hết suất, sách trở về giá thường. Đơn bị hủy thì suất được trả lại.</p>
      <div className="space-y-4">{sales.map(({ sale, items }) => {
        const label = state(sale);
        return (
          <details key={sale.id} className="panel" open={label === 'Đang chạy' || label === 'Sắp mở'}>
            <summary className="flex flex-wrap items-center gap-x-4 gap-y-1"><b className="font-display text-xl">{sale.name}</b><span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${label === 'Đang chạy' ? 'bg-ruby text-white' : 'bg-mist text-ink-soft'}`}>{label}</span><span className="text-sm text-ink-soft">{formatDateTime(sale.startsAt)} đến {formatDateTime(sale.endsAt)}, {items.length} sách</span></summary>
            <div className="mt-5 space-y-6 border-t border-line pt-5">
              <FlashSaleForm key={JSON.stringify(sale)} sale={sale} />
              {items.length > 0 && <ul className="divide-y divide-line">{items.map(({ item, ...book }) => (
                <li key={item.id} className="flex flex-wrap items-center gap-4 py-3"><img src={book.image} alt="" className="h-14 w-10 rounded-sm object-cover" />
                  <span className="min-w-48 grow">{book.title}<span className="block text-sm text-ink-soft">{money(item.price)}, giá thường {money(book.price)}, kho còn {book.stock}</span></span>
                  <span className="w-36 text-sm">Đã bán {item.sold}/{item.quota}<span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-ruby" style={{ width: `${item.sold / item.quota * 100}%` }} /></span></span>
                  <ActionForm action={deleteFlashItemAction} confirm={`Bỏ “${book.title}” khỏi đợt này?`}><input type="hidden" name="id" value={item.id} /><SubmitButton className="btn-line btn-small">Bỏ</SubmitButton></ActionForm></li>
              ))}</ul>}
              <FlashItemForm saleId={sale.id} options={options} />
              <ActionForm action={deleteFlashSaleAction} confirm={`Xóa đợt “${sale.name}”? Các đơn đã đặt giữ nguyên giá.`}><input type="hidden" name="id" value={sale.id} /><SubmitButton className="btn-line btn-small">Xóa đợt này</SubmitButton></ActionForm>
            </div>
          </details>
        );
      })}</div>
      <h2 className="mt-10 mb-3 text-xl">Tạo đợt mới</h2>
      <div className="panel"><FlashSaleForm key={sales.length} defaults={{ startsAt: start, endsAt: new Date(start.getTime() + 3 * 86400_000) }} /></div>
    </>
  );
}
