import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CountForm } from '@/components/ops-forms';
import { stockCard } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { books } from '@/lib/db/schema';
import { MOVE_KIND } from '@/lib/services/stock';
import { formatDateTime, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Thẻ kho' };

export default async function StockCardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('kho');
  const id = Number.parseInt((await params).id);
  const [book] = id > 0 && id < 2 ** 31 ? await (await getDb()).select().from(books).where(eq(books.id, id)) : [];
  if (!book) notFound();
  const moves = await stockCard(id);
  return (
    <>
      <Link href="/admin/kho" className="link text-sm">Kho hàng</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-5"><img src={book.image} alt="" className="h-28 rounded-[2px_5px_5px_2px] shadow-lg" /><div><h1 className="text-3xl">{book.title}</h1><p className="mt-1 text-ink-soft">Còn {book.stock} cuốn, giá vốn {book.cost ? money(book.cost) : 'chưa có'}, giá bán {money(book.price)}</p><p className="mt-3 flex flex-wrap gap-3"><Link href={`/admin/kho/phieu-nhap/moi?sach=${id}`} className="btn btn-dark btn-small">Nhập thêm</Link><Link href={`/admin/sach/${id}`} className="btn btn-line btn-small">Sửa sách</Link></p></div></div>
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <section className="panel min-w-0"><h2 className="mb-3 text-xl">Thẻ kho</h2>
          {moves.length ? <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Thẻ kho"><table className="table-admin"><thead><tr><th>Thời gian</th><th>Loại</th><th className="text-right">Thay đổi</th><th className="text-right">Còn lại</th><th>Ghi chú</th><th>Người làm</th></tr></thead><tbody>{moves.map(({ move: m, who }) => <tr key={m.id}><td className="whitespace-nowrap">{formatDateTime(m.createdAt)}</td><td className="whitespace-nowrap">{MOVE_KIND[m.kind]}</td><td className={`text-right font-semibold tabular-nums ${m.change > 0 ? 'text-leaf' : 'text-ruby'}`}>{m.change > 0 ? '+' : ''}{m.change}</td><td className="text-right tabular-nums">{m.after}</td><td>{m.note}</td><td className="whitespace-nowrap">{who ?? 'Tự động'}</td></tr>)}</tbody></table></div> : <p className="text-ink-soft">Chưa có thay đổi nào.</p>}</section>
        <section className="panel"><h2 className="mb-4 text-xl">Kiểm kho</h2><CountForm key={book.stock} bookId={id} stock={book.stock} /></section>
      </div>
    </>
  );
}
