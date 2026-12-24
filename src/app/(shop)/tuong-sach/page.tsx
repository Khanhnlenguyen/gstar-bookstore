import type { Metadata } from 'next';
import { BookWall } from '@/components/book-wall';
import { wallBooks } from '@/lib/queries';

export const metadata: Metadata = { title: 'Tường sách', description: 'Toàn bộ sách của G-STAR đứng trên kệ, cao thấp dày mỏng đúng theo khổ thật. Rút một cuốn ra để xem bìa.' };

export default async function WallPage() {
  const books = await wallBooks();
  return (
    <div className="-mb-24">
      <div className="bg-night text-white"><div className="wrap max-w-[76rem] pt-12 pb-8"><h1 className="text-4xl sm:text-6xl">Tường sách</h1><p className="mt-3 max-w-xl text-lg text-white/85">{books.length} cuốn đứng cạnh nhau, cao thấp dày mỏng theo đúng khổ sách thật. Chạm vào một gáy sách để rút nó ra.</p></div></div>
      <BookWall books={books} />
    </div>
  );
}
