import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, Pager } from '@/components/ui';
import { listBooks } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { money } from '@/lib/text';

export const metadata: Metadata = { title: 'Sách' };

export default async function AdminBooks({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff('kho');
  const query = await searchParams;
  const q = query.q?.slice(0, 80);
  const data = await listBooks({ q, page: Number.parseInt(query.trang ?? '1') || 1 });
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Sách</h1><span className="flex flex-wrap gap-3"><Link href="/admin/sach/nhap" className="btn btn-line">Nhập từ Excel</Link><Link href="/admin/sach/moi" className="btn btn-primary">Thêm sách</Link></span></div>
      {query['da-luu'] && <p role="status" className="mb-4 bg-leaf-soft px-4 py-3 text-leaf">Đã lưu sách.</p>}
      <form className="mb-5 flex max-w-md gap-2"><input type="search" name="q" defaultValue={q} placeholder="Tên sách hoặc tác giả" aria-label="Tìm sách" className="input" /><button className="btn btn-dark">Tìm</button></form>
      {data.items.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin">
        <thead><tr><th>Sách</th><th>Thể loại</th><th className="text-right">Giá bán</th><th className="text-right">Kho</th><th className="text-right">Đã bán</th><th>Tình trạng</th></tr></thead>
        <tbody>{data.items.map(({ book: b, category }) => <tr key={b.id} className={b.active ? 'hover:bg-star-soft/50' : 'bg-mist [&_img]:opacity-50'}>
          <td><Link href={`/admin/sach/${b.id}`} className="flex min-w-56 items-center gap-3 hover:text-ruby"><img src={b.image} alt="" className="h-14 w-[2.4rem] shrink-0 object-cover" /><span><b>{b.title}</b><span className="block text-ink-soft">{b.author}</span></span></Link></td>
          <td className="whitespace-nowrap">{category}</td><td className="text-right whitespace-nowrap tabular-nums">{money(b.price)}</td><td className={`text-right tabular-nums ${b.stock <= b.lowStock ? 'font-bold text-ruby' : ''}`}>{b.stock}</td><td className="text-right tabular-nums">{b.sold}</td><td className="whitespace-nowrap">{b.active ? 'Đang bán' : 'Đã ẩn'}</td></tr>)}</tbody>
      </table></div> : <Empty title="Không tìm thấy sách" />}
      <Pager page={data.page} pages={data.pages} href={p => `/admin/sach?${new URLSearchParams({ ...(q ? { q } : {}), trang: String(p) })}`} />
    </>
  );
}
