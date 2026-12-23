import type { Metadata } from 'next';
import { Empty, PageTitle } from '@/components/ui';
import { VoucherTicket } from '@/components/voucher-ticket';
import { activeVouchers } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Mã giảm giá' };

export default async function VoucherPage() {
  const vouchers = await activeVouchers();
  return (
    <div className="wrap pt-12">
      <PageTitle note="Sao chép mã rồi dán ở bước thanh toán. Mỗi đơn dùng được một mã, mỗi khách dùng mỗi mã một lần.">Mã giảm giá</PageTitle>
      {vouchers.length ? <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{vouchers.map(v => <VoucherTicket key={v.voucher.code} {...v} />)}</ul> : <Empty title="Hiện chưa có mã giảm giá">Hãy quay lại sau.</Empty>}
    </div>
  );
}
