import type { Metadata } from 'next';
import Link from 'next/link';
import { RecapStory } from '@/components/recap';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { thisYear, yearInBooks } from '@/lib/services/reading';
import { money } from '@/lib/text';

export const metadata: Metadata = { title: 'Năm đọc sách' };

export default async function RecapPage({ searchParams }: { searchParams: Promise<{ nam?: string | string[] }> }) {
  const user = await requireUser('/tai-khoan/nam-doc-sach');
  const now = thisYear();
  const [first, asked] = [Number(user.createdAt.getFullYear()), Number((await searchParams).nam)];
  const year = Number.isInteger(asked) && asked >= first && asked <= now ? asked : now;
  const recap = await yearInBooks(await getDb(), user, year);
  const facts: [string, string][] = [
    ['Sách đã nhận', `${recap.copies} cuốn`], ['Số trang', recap.pages.toLocaleString('vi-VN')], ['Đọc xong', `${recap.finished} cuốn`], ['Thể loại đọc nhiều', recap.topCategory?.name ?? 'Chưa có'],
    ['Tác giả chọn nhiều', recap.topAuthor?.name ?? 'Chưa có'], ['Tiết kiệm so với giá bìa', money(recap.saved)], ['Sao gom được', recap.stars.toLocaleString('vi-VN')], ['Kiểu người đọc', recap.persona.name],
  ];
  return (
    <>
      <h1 className="mb-6 text-3xl">Năm {year} với sách</h1>
      <RecapStory key={year} recap={recap} />
      <dl className="mt-8 grid gap-x-8 sm:grid-cols-2">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3"><dt className="text-ink-soft">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
      <p className="mt-5 text-sm text-ink-soft">Tính từ các đơn đã giao trong năm và kệ sách của bạn. Chỉ mình bạn xem được trang này.</p>
      {first < now && <p className="mt-4 flex flex-wrap gap-2">{Array.from({ length: Math.min(6, now - first + 1) }, (_, i) => now - i).map(y => <Link key={y} href={`/tai-khoan/nam-doc-sach?nam=${y}`} aria-current={y === year ? 'page' : undefined} className="btn btn-small btn-line aria-[current]:bg-star aria-[current]:text-night">{y}</Link>)}</p>}
    </>
  );
}
