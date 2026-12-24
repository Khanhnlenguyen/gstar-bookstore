'use client';

import { ArrowDown, ArrowUp, Check, Share2, X } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, useTransition, type CSSProperties } from 'react';
import { guessAction } from '@/actions/play';
import { smallCover } from '@/lib/cover';
import { calm, starBurst } from '@/lib/effects';
import { fold } from '@/lib/text';
import { toast } from '@/lib/toast';
import type { Clue, GameView, GuessView } from '@/lib/services/game';
import { Countdown } from './countdown';

type Title = { id: number; title: string; author: string; category: string };
const COLUMNS = [['category', 'Thể loại', '', ''], ['author', 'Tác giả', '', ''], ['pages', 'Số trang', 'nhiều trang hơn', 'ít trang hơn'], ['price', 'Giá bìa', 'giá cao hơn', 'giá thấp hơn']] as const;
const EMOJI: Record<Clue, string> = { dung: '🟩', sai: '⬛', hon: '🔼', kem: '🔽' };

/** Ô gợi ý: đúng, sai, hoặc đáp án lớn hơn hay nhỏ hơn cuốn vừa đoán */
function Tile({ clue, name, more, less, index }: { clue: Clue; name: string; more: string; less: string; index: number }) {
  const Icon = clue === 'dung' ? Check : clue === 'sai' ? X : clue === 'hon' ? ArrowUp : ArrowDown;
  return (
    <span className={`tile-flip flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-xs font-medium ${clue === 'dung' ? 'bg-[#0b7a55] text-white' : clue === 'sai' ? 'bg-white/12 text-white/80' : 'bg-star text-night'}`} style={{ '--i': index } as CSSProperties}>
      <Icon size={17} strokeWidth={3} aria-hidden /><span>{name}</span><span className="sr-only">{clue === 'dung' ? 'đúng' : clue === 'sai' ? 'khác' : `, đáp án ${clue === 'hon' ? more : less}`}</span>
    </span>
  );
}

const Row = ({ guess }: { guess: GuessView }) => (
  <li className="grid grid-cols-[2.4rem_1fr] items-center gap-3 rounded-2xl bg-white/6 p-3">
    <img src={smallCover(guess.image)} alt="" className="h-14 w-[2.4rem] rounded-[2px_4px_4px_2px] object-cover" />
    <div className="min-w-0"><p className="mb-2 truncate font-semibold">{guess.title}</p><div className="grid grid-cols-4 gap-1.5">{COLUMNS.map(([key, name, more, less], i) => <Tile key={key} clue={guess[key]} name={name} more={more} less={less} index={i} />)}</div></div>
  </li>
);

/** Bìa sách sau các ô vuông. Khi đoán xong, từng ô lật ra thành ảnh thật. */
function Frame({ view }: { view: GameView }) {
  const [cols, rows] = [8, 12];
  return (
    <div className="mx-auto w-full max-w-[13rem] rounded-2xl sm:max-w-[19rem] bg-[linear-gradient(135deg,#ffe97a,#c99a1c_45%,#fff1b0_60%,#a9790d)] p-3 shadow-[0_30px_60px_-18px_rgb(0_0_0/.8)]">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-night">
        {!view.answer ? <img key={view.level} src={`/api/doan-sach?n=${view.day}-${view.level}`} alt={`Bìa sách bí ẩn, đã rõ ${view.level + 1} trên 6 mức`} className="pixel animate-mo-dan size-full [animation-duration:.7s]" /> : (
          <><img src={view.answer.image} alt={`Bìa sách ${view.answer.title}`} className="absolute inset-0 size-full object-cover motion-safe:animate-[mo-dan_.3s_2.6s_both]" />
            <span aria-hidden className="absolute inset-0 grid motion-reduce:hidden" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>{Array.from({ length: cols * rows }, (_, i) => {
              const [x, y] = [i % cols, Math.floor(i / cols)];
              return <span key={i} className="cover-tile" style={{ '--i': Math.hypot(x - 3.5, y - 5.5) * 9, backgroundImage: `url(${view.answer!.image})`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${x / (cols - 1) * 100}% ${y / (rows - 1) * 100}%` } as CSSProperties} />;
            })}</span></>
        )}
      </div>
    </div>
  );
}

export function GuessGame({ initial, titles, signedIn, prizes }: { initial: GameView; titles: Title[]; signedIn: boolean; prizes: readonly number[] }) {
  const [view, setView] = useState(initial);
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const frame = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const used = new Set(view.guesses.map(g => g.id));
  const words = fold(text).split(' ').filter(Boolean);
  const hits = open && words.length ? titles.filter(t => !used.has(t.id) && words.every(w => fold(`${t.title} ${t.author}`).includes(w))).slice(0, 7) : [];
  const left = prizes.length - view.guesses.length;

  const guess = (book?: Title) => {
    if (!book || pending) { if (!book) setError(words.length ? 'Không có cuốn nào khớp. Hãy chọn trong danh sách.' : 'Gõ tên sách rồi chọn một cuốn.'); return; }
    setText(''); setOpen(false); setError('');
    start(async () => {
      const result = await guessAction(book.id).catch(() => ({ view: undefined, error: 'Chưa gửi được. Kiểm tra mạng rồi thử lại.' }));
      if (!result.view) { setError(result.error ?? 'Có trục trặc nhỏ. Hãy thử lại.'); return; }
      setView(result.view);
      if (result.view.won) setTimeout(() => { const box = frame.current?.getBoundingClientRect(); if (box) starBurst(box.left + box.width / 2, box.top + box.height / 2, 44); }, calm() ? 0 : 1500);
      else if (!result.view.over) input.current?.focus();
    });
  };
  const share = async () => {
    const grid = view.guesses.map(g => COLUMNS.map(([key]) => EMOJI[g[key]]).join('')).join('\n');
    const message = `Đoán sách G-STAR ${view.day.split('-').reverse().join('/')}: ${view.won ? view.guesses.length : 'X'}/${prizes.length}\n${grid}\n${window.location.origin}/doan-sach`;
    try { if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ text: message }); else { await navigator.clipboard.writeText(message); toast('Đã sao chép kết quả. Dán vào nơi bạn muốn khoe.'); } } catch { /* khách bấm hủy */ }
  };
  const best = Math.max(1, ...view.wins);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[22rem_1fr] lg:gap-16">
      <div ref={frame} className="lg:sticky lg:top-28">
        <Frame view={view} />
        <ol aria-label={`Đã dùng ${view.guesses.length} trên ${prizes.length} lượt`} className="mt-6 flex justify-center gap-2">{prizes.map((p, i) => {
          const g = view.guesses[i];
          const hit = view.won && i === view.guesses.length - 1;
          return <li key={i} className={`grid size-10 place-items-center rounded-full text-sm font-bold ${hit ? 'bg-star text-night' : g ? 'bg-white/15 text-white/80 line-through' : 'border border-white/35'}`}><span className="sr-only">Lượt {i + 1}, {p} sao</span><span aria-hidden>+{p}</span></li>;
        })}</ol>
      </div>
      <div className="min-w-0">
        {view.over && view.answer ? (
          <div className="animate-hien-len rounded-3xl bg-white/8 p-6 sm:p-8" role="status">
            <h2 className="text-3xl sm:text-4xl">{view.won ? view.guesses.length === 1 ? 'Trúng ngay lượt đầu!' : `Đúng rồi, sau ${view.guesses.length} lượt` : 'Hôm nay chưa đoán được'}</h2>
            <p className="mt-2 text-lg text-white/85">Đó là “{view.answer.title}” của {view.answer.author}.</p>
            {view.won && <p className="mt-3 flex items-center gap-2 font-semibold text-star"><img src="/star.png" alt="" className="h-7" />{signedIn ? `Bạn nhận được ${view.prize} sao${view.streak > 1 ? `, chuỗi ${view.streak} ngày` : ''}.` : `${view.prize} sao đang chờ bạn.`}</p>}
            <div className="mt-6 flex flex-wrap gap-3">{view.won && !signedIn && <Link href="/dang-nhap?tiep=/doan-sach" className="btn btn-star">Đăng nhập để nhận sao</Link>}<Link href={`/sach/${view.answer.slug}`} className={view.won && !signedIn ? 'btn btn-ghost' : 'btn btn-star'}>Xem cuốn sách</Link><button type="button" className="btn btn-ghost" onClick={() => void share()}><Share2 size={17} aria-hidden />Khoe kết quả</button></div>
            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/15 pt-5 text-sm"><span>Cuốn tiếp theo sau</span><Countdown to={view.nextAt} label="Cuốn tiếp theo sau" small /></div>
          </div>
        ) : (
          <form onSubmit={e => { e.preventDefault(); guess(hits[active]); }} className="relative">
            <label htmlFor="doan" className="mb-2 block text-lg font-semibold">Bạn đoán là cuốn nào? <span className="font-normal text-white/75">Còn {left} lượt.</span></label>
            <div className="flex gap-2"><input ref={input} id="doan" value={text} disabled={pending} autoComplete="off" role="combobox" aria-expanded={hits.length > 0} aria-controls="doan-goi-y" aria-activedescendant={hits.length ? `doan-${active}` : undefined} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'doan-loi' : undefined} placeholder="Gõ tên sách hoặc tác giả" className="input"
              onChange={e => { setText(e.target.value); setOpen(true); setActive(0); setError(''); }} onKeyDown={e => { if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); setActive((active + 1) % hits.length); } if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); setActive((active - 1 + hits.length) % hits.length); } if (e.key === 'Escape') setOpen(false); }} />
              <button className="btn btn-star min-h-12" disabled={pending}>{pending ? 'Đang xem' : 'Đoán'}</button></div>
            {error && <p id="doan-loi" role="alert" className="mt-2 font-medium text-star">{error}</p>}
            {hits.length > 0 && <ul id="doan-goi-y" role="listbox" aria-label="Sách khớp với chữ vừa gõ" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-card p-2 text-ink shadow-2xl">{hits.map((h, i) => <li key={h.id} id={`doan-${i}`} role="option" aria-selected={i === active} onPointerMove={() => setActive(i)} onClick={() => guess(h)} className="cursor-pointer rounded-xl px-3 py-2 aria-selected:bg-mist"><span className="block font-medium">{h.title}</span><span className="block text-sm text-ink-soft">{h.author}, {h.category}</span></li>)}</ul>}
          </form>
        )}
        {view.guesses.length > 0 ? <ol className="mt-6 space-y-3" aria-label="Các lượt đã đoán">{[...view.guesses].reverse().map(g => <Row key={g.id} guess={g} />)}</ol> : (
          <ul className="mt-8 space-y-3 text-white/85">
            <li className="flex gap-3"><i className="mt-2 size-2.5 shrink-0 bg-star" />Mỗi lượt đoán sai, bìa sách rõ thêm một chút.</li>
            <li className="flex gap-3"><i className="mt-2 size-2.5 shrink-0 bg-star" />Bốn ô gợi ý cho biết thể loại, tác giả, số trang và giá bìa đúng hay lệch. Mũi tên lên nghĩa là đáp án lớn hơn.</li>
            <li className="flex gap-3"><i className="mt-2 size-2.5 shrink-0 bg-star" />Đoán càng sớm càng nhiều sao, từ {prizes[0]} xuống {prizes.at(-1)} sao.</li>
          </ul>
        )}
        {view.wins.some(Boolean) && <section className="mt-10" aria-label="Thành tích của bạn"><h2 className="text-xl">Thành tích của bạn</h2><dl className="mt-3 max-w-md space-y-1.5 text-sm">{view.wins.map((n, i) => <div key={i} className="flex items-center gap-3"><dt className="w-14 text-white/75">{i + 1} lượt</dt><dd className="flex grow items-center gap-2"><span aria-hidden className="h-5 origin-left rounded-r-md bg-star motion-safe:animate-[thanh-chay_.7s_both]" style={{ width: `${Math.max(2, n / best * 80)}%` }} /><b>{n}</b></dd></div>)}</dl></section>}
      </div>
    </div>
  );
}
