'use client';

import { BookCheck, BookOpen, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { readingAction } from '@/actions/play';
import { smallCover } from '@/lib/cover';
import { starBurst } from '@/lib/effects';
import { toast } from '@/lib/toast';
import type { ShelfBook } from '@/lib/services/reading';
import { Shelf } from './book-wall';
import type { DecorKind } from './shelf-decor';

type Status = ShelfBook['status'];
const ROWS: [Status, string, string, [number, DecorKind][]][] = [
  ['dang-doc', 'Đang đọc', 'Bấm vào một cuốn trên kệ rồi chọn “Bắt đầu đọc”.', [[99, 'dong-ho']]], ['cho', 'Chưa đọc', 'Sách bạn nhận từ đơn hàng sẽ tự đứng ở đây.', [[99, 'meo']]], ['xong', 'Đã đọc xong', 'Cuốn đầu tiên đọc xong sẽ nằm ở tầng này.', [[99, 'sao']]],
];

function Card({ book, close }: { book: ShelfBook; close: () => void }) {
  const [page, setPage] = useState(book.page);
  const [pending, start] = useTransition();
  const save = (status: Status | 'bo', to?: number) => start(async () => {
    const result = await readingAction(book.id, status, to).catch(() => ({ error: 'Chưa lưu được. Kiểm tra mạng rồi thử lại.' }));
    if ('error' in result && result.error) return toast(result.error, 'error');
    if (status === 'xong' || (book.pages > 0 && to === book.pages)) starBurst();
    toast('ok' in result && result.ok ? result.ok : 'Đã lưu.');
  });
  return (
    <div className="animate-hien-len flex min-h-24 flex-wrap items-center gap-x-5 gap-y-4">
      <img src={smallCover(book.image)} alt="" className="h-20 w-[3.4rem] rounded-[2px_4px_4px_2px] object-cover" />
      <div className="min-w-0 grow basis-60"><Link href={`/sach/${book.slug}`} className="line-clamp-1 font-display text-lg font-semibold hover:text-star">{book.title}</Link><p className="truncate text-sm text-white/75">{book.author}</p>
        {book.status === 'dang-doc' && book.pages > 0 && <label className="mt-2 flex items-center gap-3 text-sm"><span className="w-32 shrink-0 tabular-nums">Trang {page} / {book.pages}</span><input type="range" min={0} max={book.pages} value={page} disabled={pending} aria-label="Đang đọc đến trang" aria-valuetext={`Trang ${page} trên ${book.pages}`} onChange={e => setPage(Number(e.target.value))} onPointerUp={() => page !== book.page && save('dang-doc', page)} onKeyUp={() => page !== book.page && save('dang-doc', page)} className="h-6 min-w-0 grow accent-[#ffd91f]" /></label>}</div>
      <div className="flex flex-wrap items-center gap-2">
        {book.status !== 'dang-doc' && <button type="button" disabled={pending} onClick={() => save('dang-doc')} className="btn btn-small btn-star">{book.status === 'xong' ? <RotateCcw size={16} aria-hidden /> : <BookOpen size={16} aria-hidden />}{book.status === 'xong' ? 'Đọc lại' : 'Bắt đầu đọc'}</button>}
        {book.status !== 'xong' && <button type="button" disabled={pending} onClick={() => save('xong')} className={`btn btn-small ${book.status === 'cho' ? 'btn-ghost' : 'btn-star'}`}><BookCheck size={16} aria-hidden />Đã đọc xong</button>}
        {book.bought && book.status === 'xong' && <Link href={`/sach/${book.slug}#danh-gia`} className="btn btn-small btn-ghost">Viết đánh giá</Link>}
        {book.status !== 'cho' && <button type="button" disabled={pending} onClick={() => save('cho')} className="btn btn-small btn-ghost">Về kệ chưa đọc</button>}
        {!book.bought && <button type="button" disabled={pending} onClick={() => save('bo')} className="btn btn-small btn-ghost">Bỏ khỏi kệ</button>}
        <button type="button" onClick={close} className="btn-icon size-9 hover:bg-white/10" aria-label="Cất sách vào kệ"><X size={18} /></button>
      </div>
    </div>
  );
}

/** Kệ sách riêng của thành viên: đang đọc, chưa đọc, đã đọc xong. Dải ruy băng trên gáy cho biết đã đọc đến đâu. */
export function MyShelf({ books }: { books: ShelfBook[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="wall-room overflow-hidden rounded-3xl pt-2 pb-6 text-white">{ROWS.map(([status, label, empty, decor]) => {
      const list = books.filter(b => b.status === status).map(b => ({ ...b, ribbon: status === 'dang-doc' && b.pages ? b.page / b.pages : undefined }));
      return <Shelf key={status} label={label} books={list} open={open} onOpen={setOpen} decor={decor}>{book => book ? <Card key={`${book.id}-${book.status}-${book.page}`} book={book} close={() => setOpen(null)} /> : <p className="flex min-h-12 flex-wrap items-baseline gap-x-3"><b className="font-display text-lg">{label}</b><span className="text-sm text-white/75">{list.length ? `${list.length} cuốn` : empty}</span></p>}</Shelf>;
    })}</div>
  );
}

/** Vòng mục tiêu đọc sách trong năm */
export function GoalRing({ done, goal }: { done: number; goal: number }) {
  const part = goal ? Math.min(1, done / goal) : 0;
  return (
    <div className="relative size-40 shrink-0"><svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img" aria-label={goal ? `Đã đọc ${done} trên ${goal} cuốn` : 'Chưa đặt mục tiêu'}><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" strokeWidth="11" /><circle cx="60" cy="60" r="52" fill="none" stroke="#ffd91f" strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray={`${part * 100} 100`} className="transition-[stroke-dasharray] duration-1000" opacity={part ? 1 : 0} /></svg>
      <p aria-hidden className="absolute inset-0 grid place-content-center text-center"><b className="font-display text-4xl leading-none">{done}</b><span className="mt-1 text-sm text-ink-soft">{goal ? `trên ${goal} cuốn` : 'cuốn'}</span></p></div>
  );
}
