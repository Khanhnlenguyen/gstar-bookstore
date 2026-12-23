import type { Metadata } from 'next';
import { Finder } from '@/components/finder';
import { Stardust } from '@/components/stardust';
import { getCategories } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tìm sách hợp bạn', description: 'Trả lời ba câu hỏi, nhà sách gợi ý ba cuốn.' };

export default async function FinderPage() {
  const categories = (await getCategories()).filter(c => c.total > 0).map(({ slug, name, total }) => ({ slug, name, total }));
  return (
    <div className="relative -mb-24 min-h-[44rem] overflow-hidden bg-[radial-gradient(60rem_36rem_at_50%_0,#11695c,#062b27_75%)] pt-14 pb-28 text-white">
      <Stardust count={60} />
      <div className="wrap relative"><h1 className="mb-8 text-center font-sans text-lg font-medium tracking-normal text-star">Tìm sách hợp bạn</h1><Finder categories={categories} /></div>
    </div>
  );
}
