import type { Voucher } from '@/lib/db/schema';
import { formatDate, money } from '@/lib/text';
import { CopyCode } from './copy-code';

export function VoucherTicket({ voucher: v, category }: { voucher: Voucher; category: string | null }) {
  const left = Math.max(0, v.quota - v.used);
  const amount = v.kind === 'fixed' ? money(v.value) : `${v.value}%`;
  return (
    <li className="flex border border-cocoa/25 bg-white">
      <div className="grid w-28 shrink-0 place-items-center border-r-2 border-dashed border-cocoa/30 bg-star-soft px-2 text-center">
        <p><span className="block text-sm">{v.kind === 'ship' ? 'Phí giao' : 'Giảm'}</span><span className="font-display text-xl font-bold">{v.kind === 'ship' ? `-${amount}` : amount}</span></p>
      </div>
      <div className="min-w-0 grow p-4">
        <p className="font-semibold">{v.label}</p>
        <p className="mt-1 text-sm text-cocoa-soft">
          Đơn {category ? `${category} ` : ''}từ {money(v.minOrder)}{v.maxDiscount ? `, giảm tối đa ${money(v.maxDiscount)}` : ''}.
          {' '}{left ? `Còn ${left.toLocaleString('vi-VN')} lượt` : 'Đã hết lượt'}{v.endsAt ? `, hạn ${formatDate(v.endsAt)}` : ''}.
        </p>
        <CopyCode code={v.code} disabled={!left} />
      </div>
    </li>
  );
}
