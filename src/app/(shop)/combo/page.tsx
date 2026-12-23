import type { Metadata } from 'next';
import Link from 'next/link';
import { BundleCard } from '@/components/bundle-bits';
import { Empty, PageTitle } from '@/components/ui';
import { getBundles } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Combo trọn bộ', description: 'Mua trọn bộ sách tại G-STAR Bookstore để được giảm giá.' };

export default async function BundlesPage() {
  const list = await getBundles();
  return (
    <div className="wrap pt-12">
      <PageTitle note="Đủ các cuốn trong bộ thì giỏ hàng tự giảm giá, không cần nhập mã. Bạn thêm từng cuốn riêng cũng được tính.">Combo trọn bộ</PageTitle>
      {list.length ? <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{list.map(b => <BundleCard key={b.id} bundle={b} heading="h2" />)}</ul>
        : <Empty title="Hiện chưa có combo nào"><Link href="/sach" className="btn btn-primary mt-3">Xem tất cả sách</Link></Empty>}
    </div>
  );
}
