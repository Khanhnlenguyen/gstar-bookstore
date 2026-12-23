import type { Metadata } from 'next';
import { BookCard } from '@/components/book-card';
import { Empty } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { wishlistBooks } from '@/lib/queries';

export const metadata: Metadata = { title: 'Sách yêu thích' };

export default async function WishlistPage() {
  const books = await wishlistBooks((await requireUser('/tai-khoan/yeu-thich')).id);
  return (
    <>
      <h1 className="mb-6 text-3xl">Sách yêu thích</h1>
      {books.length ? <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">{books.map(b => <BookCard key={b.id} book={b} saved />)}</ul> : <Empty title="Chưa có sách yêu thích">Bấm hình trái tim ở cuốn sách bạn muốn để dành.</Empty>}
    </>
  );
}
