import type { Voucher } from '@/lib/db/schema';
import { formatDate, money } from '@/lib/text';
import { CopyCode } from './copy-code';

export function VoucherTicket({ voucher: v, category }: { voucher: Voucher; category?: string | null }) {
  const left = Math.max(0, v.quota - v.used);
  const amount = v.kind === 'fixed' ? (v.value % 1000 ? money(v.value) : `${(v.value / 1000).toLocaleString('vi-VN')}K`) : `${v.value}%`;
  return (
    <li className="min-w-0 transition-transform duration-300 [filter:drop-shadow(0_6px_14px_rgb(6_43_39/0.16))] hover:-translate-y-1 dark:[filter:none]"><div className="ticket flex h-full overflow-hidden rounded-xl bg-card dark:bg-page">
      <div className={`relative grid w-24 shrink-0 xs:w-30 place-items-center px-2 text-center ${v.kind === 'ship' ? 'bg-emerald text-white' : 'bg-star text-night'}`}>
        <p><span className="block text-sm font-medium">{v.kind === 'ship' ? 'Phí giao' : 'Giảm'}</span><span className="font-display text-[1.7rem] leading-tight font-bold">{v.kind === 'ship' ? `-${amount}` : amount}</span></p>
        <span aria-hidden className="absolute inset-y-3 right-0 border-r-2 border-dashed border-current opacity-35" />
      </div>
      <div className="min-w-0 grow p-4 pl-5">
        <p className="font-semibold">{v.label}</p>
        <p className="mt-1 text-sm text-ink-soft">
          Đơn {category ? `${category} ` : ''}từ {money(v.minOrder)}{v.maxDiscount ? `, giảm tối đa ${money(v.maxDiscount)}` : ''}.
          {' '}{v.userId ? 'Dùng một lần' : left ? `Còn ${left.toLocaleString('vi-VN')} lượt` : 'Đã hết lượt'}{v.endsAt ? `, hạn ${formatDate(v.endsAt)}` : ''}.
        </p>
        <CopyCode code={v.code} disabled={!left} />
      </div>
    </div></li>
  );
}
