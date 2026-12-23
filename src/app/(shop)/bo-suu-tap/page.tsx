import type { Metadata } from 'next';
import { CollectionCard } from '@/components/home-bits';
import { Empty, PageTitle } from '@/components/ui';
import { getCollections } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Bộ sưu tập' };

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="wrap pt-12">
      <PageTitle note="Sách được xếp theo chủ đề, để bạn tìm được cuốn hợp với mình mà không phải lướt cả kệ.">Bộ sưu tập</PageTitle>
      <h2 className="sr-only">Danh sách bộ sưu tập</h2>
      {collections.length ? <ul className="grid gap-5 md:grid-cols-2">{collections.map(c => <CollectionCard key={c.id} collection={c} large />)}</ul> : <Empty title="Chưa có bộ sưu tập nào" />}
    </div>
  );
}
