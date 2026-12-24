import type { Metadata } from 'next';
import Link from 'next/link';
import { goalAction } from '@/actions/play';
import { ActionForm, SubmitButton } from '@/components/form';
import { GoalRing, MyShelf } from '@/components/my-shelf';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { shelfOf, thisYear } from '@/lib/services/reading';
import { vnDay } from '@/lib/services/stars';

export const metadata: Metadata = { title: 'Kệ sách của tôi' };

export default async function MyShelfPage() {
  const user = await requireUser('/tai-khoan/ke-sach');
  const books = await shelfOf(await getDb(), user.id);
  const year = thisYear();
  const done = books.filter(b => b.finishedAt && vnDay(b.finishedAt).startsWith(String(year))).length;
  return (
    <>
      <h1 className="mb-6 text-3xl">Kệ sách của tôi</h1>
      <section className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-5">
        <GoalRing done={done} goal={user.readingGoal} />
        <div className="max-w-md grow basis-64">
          <h2 className="text-2xl">{user.readingGoal ? done >= user.readingGoal ? `Bạn đã đạt mục tiêu năm ${year}` : `Còn ${user.readingGoal - done} cuốn nữa trong năm ${year}` : `Năm ${year} bạn muốn đọc mấy cuốn?`}</h2>
          <ActionForm action={goalAction} className="mt-4 flex flex-wrap items-end gap-3"><label className="grid gap-1 text-sm font-semibold">Mục tiêu trong năm<input name="goal" type="number" min={1} max={365} required defaultValue={user.readingGoal || 12} className="input !w-28" /></label><SubmitButton className="btn-line">Lưu mục tiêu</SubmitButton></ActionForm>
          <p className="mt-4"><Link href="/tai-khoan/nam-doc-sach" className="link">Xem năm {year} của bạn với sách</Link></p>
        </div>
      </section>
      <MyShelf books={books} />
      {!books.length && <p className="mt-6 text-ink-soft">Kệ còn trống. Sách trong các đơn đã giao sẽ tự đứng vào kệ. <Link href="/tuong-sach" className="link">Dạo một vòng tường sách</Link></p>}
    </>
  );
}
