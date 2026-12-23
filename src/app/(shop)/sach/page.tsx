import type { Metadata } from 'next';
import Link from 'next/link';
import { BookGrid } from '@/components/book-card';
import { SearchBox } from '@/components/search-box';
import { SortSelect } from '@/components/sort-select';
import { Empty, PageTitle, Pager } from '@/components/ui';
import { getUser } from '@/lib/auth';
import { findBooks, getCategories, PRICES, SORTS, wishlistIds, type PriceKey, type SortKey } from '@/lib/queries';

type Search = Promise<Record<string, string | string[] | undefined>>;
export const metadata: Metadata = { title: 'Tất cả sách' };

export default async function CatalogPage({ searchParams }: { searchParams: Search }) {
  const raw = await searchParams;
  const one = (key: string) => { const v = raw[key]; return (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined; };
  const [categories, user] = await Promise.all([getCategories(), getUser()]);
  const category = categories.find(c => c.slug === one('the-loai'));
  const price = Object.hasOwn(PRICES, one('gia') ?? '') ? one('gia') as PriceKey : undefined;
  const sort = Object.hasOwn(SORTS, one('sap-xep') ?? '') ? one('sap-xep') as SortKey : 'moi';
  const q = one('q')?.trim();
  const inStock = one('con-hang') === '1';
  const [result, saved] = await Promise.all([
    findBooks({ q, category: category?.slug, price, sort, inStock, page: Number.parseInt(one('trang') ?? '1') || 1 }), user ? wishlistIds(user.id) : [] as number[],
  ]);

  const current: Record<string, string | undefined> = { q, 'the-loai': category?.slug, gia: price, 'con-hang': inStock ? '1' : undefined, 'sap-xep': sort === 'moi' ? undefined : sort };
  const href = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...current, ...changes })) if (value) params.set(key, value);
    return `/sach${params.size ? `?${params}` : ''}`;
  };
  const filtered = Boolean(q || category || price || inStock);
  const option = (label: string, active: boolean, to: string, note?: number) => (
    <li key={label}><Link href={to} aria-current={active ? 'true' : undefined} className={`flex justify-between gap-2 border-l-[3px] py-1.5 pl-3 ${active ? 'border-berry font-semibold' : 'border-transparent hover:border-star'}`}>{label}{note !== undefined && <span className="text-cocoa-soft">{note}</span>}</Link></li>
  );
  const filters = (
    <div className="space-y-7">
      <div><h2 className="mb-2 font-sans text-base font-semibold tracking-normal">Thể loại</h2>
        <ul>{option('Tất cả', !category, href({ 'the-loai': undefined }))}{categories.filter(c => c.total).map(c => option(c.name, c.id === category?.id, href({ 'the-loai': c.slug }), c.total))}</ul></div>
      <div><h2 className="mb-2 font-sans text-base font-semibold tracking-normal">Giá bán</h2>
        <ul>{option('Mọi mức giá', !price, href({ gia: undefined }))}{(Object.keys(PRICES) as PriceKey[]).map(k => option(PRICES[k][0], price === k, href({ gia: k })))}</ul></div>
      <div><h2 className="mb-2 font-sans text-base font-semibold tracking-normal">Tình trạng</h2>
        <ul>{option('Tất cả sách', !inStock, href({ 'con-hang': undefined }))}{option('Chỉ sách còn hàng', inStock, href({ 'con-hang': '1' }))}</ul></div>
    </div>
  );

  return (
    <div className="wrap pt-8">
      <div className="mb-6 md:hidden"><SearchBox /></div>
      <PageTitle note={q && category ? `Trong ${category.name}` : undefined}>{q ? `Kết quả cho “${q}”` : category?.name ?? 'Tất cả sách'}</PageTitle>
      <div className="grid gap-x-10 lg:grid-cols-[14rem_1fr]">
        <aside aria-label="Bộ lọc" className="hidden lg:block">{filters}</aside>
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <p>{result.total.toLocaleString('vi-VN')} cuốn sách{filtered && <> <Link href="/sach" className="link ml-2">Bỏ lọc</Link></>}</p>
            <SortSelect value={sort} options={(Object.keys(SORTS) as SortKey[]).map(k => ({ label: SORTS[k][0], value: k, href: href({ 'sap-xep': k === 'moi' ? undefined : k }) }))} />
          </div>
          <details className="mb-6 border border-line lg:hidden"><summary className="px-4 py-3 font-semibold">Lọc sách</summary><div className="px-4 pb-4">{filters}</div></details>
          {result.items.length ? <BookGrid books={result.items} saved={saved} /> : <Empty title="Không tìm thấy sách phù hợp">Thử từ khóa ngắn hơn, hoặc <Link href="/sach" className="link">xem tất cả sách</Link>.</Empty>}
          <Pager page={result.page} pages={result.pages} href={p => href({ trang: p > 1 ? String(p) : undefined })} />
        </div>
      </div>
    </div>
  );
}
