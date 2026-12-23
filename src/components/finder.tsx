'use client';

import { ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { finderAction } from '@/actions/shop';
import { starBurst } from '@/lib/effects';
import type { BookCardData, FinderAnswers } from '@/lib/queries';
import { Book3D } from './book-3d';
import { Price } from './book-card';
import { AddButton } from './book-bits';

type Choice = { label: string; note?: string; value: Partial<FinderAnswers> };

/** Ba câu hỏi, mỗi câu một màn, rồi ba cuốn sách lật mở */
export function Finder({ categories }: { categories: { slug: string; name: string; total: number }[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<FinderAnswers>({});
  const [result, setResult] = useState<{ books: BookCardData[]; relaxed: boolean; round: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  const steps: { question: string; choices: Choice[] }[] = [
    { question: 'Bạn đang muốn đọc gì?', choices: [...categories.map(c => ({ label: c.name, note: `${c.total} cuốn`, value: { category: c.slug } })), { label: 'Gì cũng được', note: 'Để nhà sách chọn', value: { category: undefined } }] },
    { question: 'Bạn có bao nhiêu thời gian?', choices: [{ label: 'Một buổi tối', note: 'Dưới 160 trang', value: { length: 'ngan' } }, { label: 'Vài buổi trong tuần', note: 'Từ 160 đến 300 trang', value: { length: 'vua' } }, { label: 'Cả một kỳ nghỉ', note: 'Trên 300 trang', value: { length: 'dai' } }, { label: 'Không quan trọng', value: { length: undefined } }] },
    { question: 'Mỗi cuốn khoảng bao nhiêu?', choices: [{ label: 'Dưới 30.000₫', value: { budget: 30_000 } }, { label: 'Dưới 60.000₫', value: { budget: 60_000 } }, { label: 'Dưới 100.000₫', value: { budget: 100_000 } }, { label: 'Bao nhiêu cũng được', value: { budget: undefined } }] },
  ];
  const ask = (input: FinderAnswers) => start(async () => {
    setFailed(false);
    try {
      const found = await finderAction(input);
      setResult(r => ({ ...found, round: (r?.round ?? 0) + 1 }));
      setStep(3);
      if (found.books.length) starBurst(window.innerWidth / 2, 260, 22);
    } catch { setFailed(true); }
  });
  const choose = (value: Partial<FinderAnswers>) => {
    const next = { ...answers, ...value };
    setAnswers(next);
    if (step < 2) setStep(step + 1); else ask(next);
  };
  const again = () => { setStep(0); setAnswers({}); setResult(null); };
  const current = steps[step];

  return (
    <div className="mx-auto max-w-4xl text-center" aria-live="polite">
      <div aria-hidden className="mx-auto mb-10 flex max-w-xs gap-2">{[0, 1, 2].map(i => <span key={i} className="h-1.5 grow overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-star transition-[width] duration-500" style={{ width: step > i ? '100%' : step === i ? '35%' : 0 }} /></span>)}</div>
      {current && (
        <div key={step} className="animate-hien-len">
          <h2 className="text-3xl sm:text-5xl">{current.question}</h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">{current.choices.map(c => (
            <li key={c.label}><button type="button" disabled={pending} onClick={() => choose(c.value)} className="group flex min-h-20 w-full items-center justify-between gap-4 rounded-2xl border border-white/25 bg-white/5 px-6 text-left transition duration-300 hover:-translate-y-1 hover:border-star hover:bg-star hover:text-night disabled:opacity-60">
              <span className="font-display text-xl font-semibold">{c.label}</span>{c.note && <span className="text-sm opacity-80">{c.note}</span>}</button></li>
          ))}</ul>
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn mt-6 hover:text-star"><ArrowLeft size={18} aria-hidden />Quay lại</button>}
          {pending && <p className="mt-6">Đang tìm trên kệ…</p>}
          {failed && <p role="alert" className="mt-6 text-star">Chưa tìm được sách. Kiểm tra kết nối mạng rồi thử lại.</p>}
        </div>
      )}
      {step === 3 && result && (
        <div key={`kq-${result.round}`}>
          <h2 className="text-3xl sm:text-5xl">{result.books.length ? 'Ba cuốn này hợp với bạn' : 'Chưa có cuốn nào khớp'}</h2>
          {result.relaxed && <p className="mt-3 text-white/80">Không đủ sách đúng số trang bạn chọn, nên nhà sách thêm vài cuốn dài ngắn khác nhau.</p>}
          <ul className="mt-10 grid gap-8 sm:grid-cols-3">{result.books.map((b, i) => (
            <li key={b.id} className="group animate-hien-len mx-auto w-full max-w-56" style={{ animationDelay: `${i * 160}ms` }} data-book={b.id}>
              <Link href={`/sach/${b.slug}`} className="book"><Book3D image={b.image} title={b.title} className="book-tilt" eager /></Link>
              <div className="mt-5 rounded-2xl bg-card p-4 text-left text-ink"><Link href={`/sach/${b.slug}`} className="line-clamp-2 min-h-[3em] font-semibold hover:text-ruby">{b.title}</Link><p className="mt-1 text-sm text-ink-soft">{b.pages ? `${b.pages} trang` : b.author}</p><Price book={b} /><AddButton id={b.id} stock={b.stock} title={b.title} className="mt-3 w-full" /></div>
            </li>
          ))}</ul>
          <p className="mt-10 flex flex-wrap justify-center gap-3">{result.books.length > 0 && <button type="button" className="btn btn-star" disabled={pending} onClick={() => ask(answers)}><RefreshCw size={18} aria-hidden className={pending ? 'animate-spin' : ''} />Rút ba cuốn khác</button>}<button type="button" className="btn btn-ghost" onClick={again}>Trả lời lại</button></p>
        </div>
      )}
    </div>
  );
}
