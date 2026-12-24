'use client';

import { Download, Pause, Play, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { smallCover } from '@/lib/cover';
import { calm, starBurst } from '@/lib/effects';
import { spineInk } from '@/lib/spine';
import { money } from '@/lib/text';
import { toast } from '@/lib/toast';
import { toneOf } from '@/lib/tone';
import type { YearRecap } from '@/lib/services/reading';
import { Stardust } from './stardust';

const SECONDS = 6.5;
const n = (v: number) => v.toLocaleString('vi-VN');
/** Bề dày chồng sách: một tờ giấy ruột khoảng 0,1 mm */
const stackCm = (pages: number) => Math.max(1, Math.round(pages / 2 * 0.01));

/** Số chạy từ 0 lên khi trang hiện ra */
function Count({ to, className }: { to: number; className?: string }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const quick = calm();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = quick ? 1 : Math.min(1, (now - start) / 1300);
      setValue(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span className={className}><span aria-hidden className="tabular-nums">{n(value)}</span><span className="sr-only">{n(to)}</span></span>;
}

const In = ({ i, children, className = '' }: { i: number; children: ReactNode; className?: string }) => <div className={`animate-hien-len ${className}`} style={{ animationDelay: `${0.15 + i * 0.35}s`, animationDuration: '.8s' }}>{children}</div>;
type Slide = { key: string; tone: string; body: ReactNode };

function slidesOf(r: YearRecap): Slide[] {
  const big = 'font-display text-[clamp(4.5rem,22vw,8.5rem)] leading-none font-semibold text-star';
  const first = r.name.split(' ').at(-1);
  const list: Slide[] = [
    { key: 'mo-dau', tone: '#0b4f45', body: <><In i={0}><img src="/star.png" alt="" className="mx-auto h-28 motion-safe:animate-bounce motion-safe:[animation-duration:3s]" /></In><In i={1}><h2 className="mt-8 text-4xl sm:text-5xl">Chào {first}, đây là năm {r.year} của bạn với sách</h2></In><In i={2}><p className="mt-5 text-lg text-white/85">Chạm bên phải để đi tiếp, giữ để dừng lại.</p></In></> },
  ];
  if (r.copies) list.push(
    { key: 'so-cuon', tone: '#a3243f', body: <><In i={0}><p className="text-2xl">Bạn đã mang về nhà</p></In><In i={1}><Count to={r.copies} className={big} /></In><In i={2}><p className="text-2xl">cuốn sách, thuộc {n(r.titles)} đầu sách</p></In>
      <div aria-hidden className="mt-10 flex h-36 items-end justify-center gap-1.5">{r.covers.map((c, i) => <span key={c} className="w-6 origin-bottom rounded-t-[3px] motion-safe:animate-[vuon-len_.7s_both] sm:w-8" style={{ height: `${70 + (i * 37) % 30}%`, background: `linear-gradient(90deg,rgb(0 0 0/.3),transparent 40% 60%,rgb(0 0 0/.25)),${toneOf(c)}`, animationDelay: `${.9 + i * .08}s` }} />)}</div><div aria-hidden className="wall-board mx-auto max-w-md" /></> },
    { key: 'trang', tone: '#2a5a8c', body: <><In i={0}><p className="text-2xl">Tổng cộng</p></In><In i={1}><Count to={r.pages} className={big} /></In><In i={2}><p className="text-2xl">trang giấy</p></In><In i={4}><p className="mt-8 text-lg text-white/85">Xếp chồng lên nhau, số sách này cao khoảng {n(stackCm(r.pages))} cm.{r.longest && ` Dày nhất là “${r.longest.title}”, ${n(r.longest.pages)} trang.`}</p></In></> },
  );
  if (r.topCategory && r.topAuthor) list.push({ key: 'gu', tone: '#5a3d7a', body: <><In i={0}><p className="text-2xl">Góc quen của bạn trên kệ</p></In><In i={1}><h2 className="mt-4 text-5xl text-star sm:text-6xl">{r.topCategory.name}</h2></In><In i={2}><div aria-hidden className="mx-auto mt-8 h-4 max-w-sm overflow-hidden rounded-full bg-white/20"><div className="h-full origin-left rounded-full bg-star motion-safe:animate-[thanh-chay_1.2s_.9s_both]" style={{ width: `${r.topCategory.share}%` }} /></div><p className="mt-3 text-lg">{r.topCategory.share}% số sách của bạn</p></In><In i={3}><p className="mt-8 text-lg text-white/85">Tác giả bạn chọn nhiều nhất: <b className="text-white">{r.topAuthor.name}</b></p></In></> });
  if (r.hour !== null && r.busyMonth) list.push({ key: 'gio', tone: '#1d3a5f', body: <><In i={0}><p className="text-2xl">Bạn hay chọn sách lúc</p></In><In i={1}><p className={big}>{r.hour}:00</p></In>
    <svg aria-hidden viewBox="0 0 200 200" className="mx-auto mt-8 size-40"><circle cx="100" cy="100" r="92" fill="rgb(255 255 255/.08)" stroke="#fff" strokeOpacity=".5" strokeWidth="4" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M100 16v12" stroke="#fff" strokeWidth="4" transform={`rotate(${i * 30} 100 100)`} />)}<path d="M100 100V48" stroke="#ffd91f" strokeWidth="9" strokeLinecap="round" style={{ transform: `rotate(${r.hour % 12 * 30}deg)`, transformOrigin: '100px 100px' }} /><path d="M100 100V30" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></svg><In i={3}><p className="mt-6 text-lg text-white/85">Tháng {r.busyMonth} là tháng bạn đặt sách nhiều nhất.</p></In></> });
  if (r.finished || r.reviews || r.checkins || r.wins) list.push({ key: 'thoi-quen', tone: '#3f6b2a', body: <><In i={0}><h2 className="text-4xl sm:text-5xl">Những thói quen đẹp</h2></In><dl className="mx-auto mt-10 grid max-w-md grid-cols-2 gap-4">{([[r.finished, 'cuốn đọc xong'], [r.reviews, 'đánh giá đã viết'], [r.checkins, 'ngày điểm danh'], [r.wins, 'lần đoán đúng sách']] as const).map(([v, label], i) => <In key={label} i={i + 1} className="rounded-3xl bg-white/12 p-5"><dd className="font-display text-5xl font-semibold text-star"><Count to={v} /></dd><dt className="mt-1">{label}</dt></In>)}</dl></> });
  if (r.saved > 0 || r.stars > 0) list.push({ key: 'tien', tone: '#9a5212', body: <>{r.saved > 0 && <><In i={0}><p className="text-2xl">So với giá bìa, bạn tiết kiệm được</p></In><In i={1}><p className="mt-3 font-display text-[clamp(3rem,13vw,5.5rem)] leading-none font-semibold text-star">{money(r.saved)}</p></In></>}{r.stars > 0 && <In i={2}><p className="mt-8 text-2xl">và gom được <b className="text-star">{n(r.stars)}</b> sao</p></In>}</> });
  list.push({ key: 'kieu', tone: '#8f0a35', body: <>{r.covers.length > 2 && <div aria-hidden className="mb-9 flex h-40 items-end justify-center">{r.covers.slice(0, 5).map((c, i, all) => { const d = i - (all.length - 1) / 2; return <img key={c} src={smallCover(c)} alt="" className="animate-hien-len -mx-2.5 h-32 rounded-[2px_5px_5px_2px] object-cover shadow-2xl sm:h-36" style={{ rotate: `${d * 7}deg`, translate: `0 ${Math.abs(d) * 9}px`, animationDelay: `${i * .09}s` }} />; })}</div>}<In i={0}><p className="text-2xl">Năm {r.year}, bạn là</p></In><In i={1}><h2 className="mt-3 text-5xl text-star sm:text-7xl">{r.persona.name}</h2></In><In i={2}><p className="mx-auto mt-6 max-w-md text-xl text-white/90">{r.persona.note}</p></In></> });
  return list;
}

/** Vẽ tấm ảnh tổng kết ngay trên máy khách, không gửi đi đâu */
async function drawCard(r: YearRecap): Promise<Blob> {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 });
  const pen = canvas.getContext('2d')!;
  const [serif, sans] = ["'Literata Variable', serif", "'Be Vietnam Pro', sans-serif"];
  await Promise.all([document.fonts.load(`600 80px ${serif}`, 'Người đọc ₫'), document.fonts.load(`600 34px ${sans}`, 'cuốn sách ệ'), document.fonts.load(`400 34px ${sans}`, 'cuốn sách ệ')]);
  const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
  const [star, ...covers] = await Promise.all([load('/star.png'), ...r.covers.slice(0, 5).map(c => load(smallCover(c)))]);
  const back = pen.createRadialGradient(540, 420, 60, 540, 520, 980);
  back.addColorStop(0, '#17806e'); back.addColorStop(1, '#062b27');
  pen.fillStyle = back; pen.fillRect(0, 0, 1080, 1350);
  pen.textAlign = 'center';
  const write = (text: string, y: number, size: number, color: string, family = sans, weight = 600) => {
    pen.fillStyle = color;
    let s = size;
    do { pen.font = `${weight} ${s}px ${family}`; s -= 4; } while (pen.measureText(text).width > 940 && s > 20);
    pen.fillText(text, 540, y);
  };
  if (star) pen.drawImage(star, 480, 62, 120, 120 * star.height / star.width);
  write(`Năm ${r.year} của ${r.name}`, 258, 44, '#ffffff');
  write(r.persona.name, 372, 96, '#ffd91f', serif);
  const shown = covers.filter((c): c is HTMLImageElement => c !== null);
  shown.forEach((c, i) => { const d = i - (shown.length - 1) / 2; pen.save(); pen.translate(540 + d * 158, 640 + Math.abs(d) * 16); pen.rotate(d * 0.07); pen.shadowColor = 'rgba(0,0,0,.6)'; pen.shadowBlur = 34; pen.shadowOffsetY = 18; pen.drawImage(c, -112, -168, 224, 336); pen.restore(); });
  const facts = ([[n(r.copies), 'cuốn sách'], [n(r.pages), 'trang giấy'], [n(r.finished), 'cuốn đọc xong'], [n(r.stars), 'sao gom được']] as const);
  facts.forEach(([value, label], i) => {
    const [x, y] = [70 + (i % 2) * 480, 900 + Math.floor(i / 2) * 172];
    pen.fillStyle = 'rgba(255,255,255,.1)'; pen.beginPath(); pen.roundRect(x, y, 460, 152, 30); pen.fill();
    pen.fillStyle = '#ffd91f'; pen.font = `600 66px ${serif}`; pen.fillText(value, x + 230, y + 76);
    pen.fillStyle = '#ffffff'; pen.font = `400 30px ${sans}`; pen.fillText(label, x + 230, y + 122);
  });
  write('gstar-bookstore.vercel.app', 1300, 28, 'rgba(255,255,255,.8)', sans, 400);
  return new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(new Error('Không vẽ được ảnh')), 'image/png'));
}

/** Tổng kết năm kể theo từng màn, tự chuyển sau vài giây */
export function RecapStory({ recap }: { recap: YearRecap }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const spines = recap.covers.length ? recap.covers : ['/a', '/b', '/c', '/d', '/e'];
  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(30rem_20rem_at_80%_10%,#c2184a,#5d0a26_85%)] p-7 text-white sm:p-10">
        <Stardust count={26} />
        <div aria-hidden className="absolute right-6 bottom-0 hidden items-end gap-1.5 sm:flex">{spines.slice(0, 9).map((c, i) => <span key={c} className="w-8 rounded-t-[3px]" style={{ height: `${7 + (i * 5) % 5}rem`, background: `linear-gradient(90deg,rgb(0 0 0/.3),transparent 40% 60%,rgb(0 0 0/.25)),${toneOf(c)}`, color: spineInk(toneOf(c)) } as CSSProperties} />)}</div>
        <h2 className="relative max-w-sm text-3xl sm:text-4xl">Năm {recap.year} của bạn, kể trong một phút</h2>
        <button type="button" onClick={() => { setOpen(true); dialog.current?.showModal(); }} className="btn btn-star relative mt-6 min-h-12 px-7"><Play size={18} aria-hidden className="fill-current" />Mở tổng kết</button>
      </div>
      <dialog ref={dialog} aria-label={`Tổng kết năm ${recap.year}`} onClose={() => setOpen(false)} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-night p-0 text-white open:animate-mo-dan">{open && <Player recap={recap} close={() => dialog.current?.close()} />}</dialog>
    </>
  );
}

function Player({ recap, close }: { recap: YearRecap; close: () => void }) {
  const [slides] = useState(() => slidesOf(recap));
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const last = slides.length - 1;
  const still = held || paused;
  const go = useCallback((step: number) => { setAt(i => Math.max(0, Math.min(last, i + step))); }, [last]);
  useEffect(() => { if (at === last) { const timer = setTimeout(() => starBurst(window.innerWidth / 2, window.innerHeight * .4, 46), 700); return () => clearTimeout(timer); } }, [at, last]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === ' ' && (e.target as Element).tagName !== 'BUTTON') { e.preventDefault(); setPaused(p => !p); } };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [go]);
  const slide = slides[at]!;
  const save = async () => {
    setBusy(true);
    try {
      const file = new File([await drawCard(recap)], `gstar-nam-${recap.year}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ files: [file] });
      else { const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 4000); toast('Đã lưu ảnh tổng kết vào máy.'); }
    } catch (error) { if ((error as Error).name !== 'AbortError') toast('Chưa tạo được ảnh. Bạn thử lại nhé.', 'error'); }
    setBusy(false);
  };
  return (
    <div className="relative flex h-full flex-col transition-[background-color] duration-700" style={{ backgroundColor: `color-mix(in oklab, ${slide.tone} 62%, #03110f)` }}>
      <div key={`nen-${slide.key}`} aria-hidden className="animate-mo-dan absolute inset-0 [animation-duration:1.2s]" style={{ background: `radial-gradient(70vmax 46vmax at 50% 42%, color-mix(in oklab, ${slide.tone} 88%, #fff 12%), transparent 72%)` }} />
      <svg aria-hidden viewBox="0 0 200 200" className="absolute top-1/2 left-1/2 size-[150vmin] -translate-1/2 opacity-[.07] motion-safe:animate-[spin_90s_linear_infinite]"><path d="M100 0q8 92 100 100-92 8-100 100-8-92-100-100 92-8 100-100Z" fill="#fff" /><path d="M100 34q5 61 66 66-61 5-66 66-5-61-66-66 61-5 66-66Z" fill="#fff" transform="rotate(45 100 100)" /></svg>
      <Stardust count={50} className="opacity-70" />
      <div className="relative z-10 mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-4">
        <ol aria-hidden className="flex grow gap-1.5">{slides.map((s, i) => <li key={s.key} className="h-1 grow overflow-hidden rounded-full bg-white/25"><span key={`${at}`} className="block h-full origin-left bg-white" style={i < at ? undefined : i > at ? { transform: 'scaleX(0)' } : at === last ? undefined : { animation: `thanh-chay ${SECONDS}s linear both`, animationPlayState: still ? 'paused' : 'running' }} onAnimationEnd={() => { if (i === at && !calm()) go(1); }} /></li>)}</ol>
        <button type="button" onClick={() => setPaused(p => !p)} aria-label={paused ? 'Chạy tiếp' : 'Dừng lại'} className="btn-icon hover:bg-white/15">{paused ? <Play size={18} /> : <Pause size={18} />}</button><button type="button" onClick={close} aria-label="Đóng tổng kết" className="btn-icon hover:bg-white/15"><X size={20} /></button>
      </div>
      <div className="relative grid grow place-items-center overflow-y-auto px-6 text-center select-none" onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
        onClick={e => { if ((e.target as Element).closest('a,button')) return; go(e.clientX < window.innerWidth * .3 ? -1 : 1); }}>
        <div key={slide.key} className="w-full max-w-2xl py-6" aria-live="polite">{slide.body}
          {at === last && <In i={3} className="mt-10 flex flex-wrap justify-center gap-3"><button type="button" disabled={busy} onClick={() => void save()} className="btn btn-star min-h-12 px-7"><Download size={18} aria-hidden />{busy ? 'Đang vẽ ảnh' : 'Lưu ảnh để chia sẻ'}</button><button type="button" onClick={() => setAt(0)} className="btn btn-ghost min-h-12 px-7"><RotateCcw size={17} aria-hidden />Xem lại</button>{!recap.copies && <Link href="/tuong-sach" onClick={close} className="btn btn-ghost min-h-12 px-7">Chọn cuốn đầu tiên</Link>}</In>}
        </div>
      </div>
      <div className="relative z-10 flex justify-center gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]"><button type="button" onClick={() => go(-1)} disabled={at === 0} className="btn btn-small btn-ghost disabled:opacity-30">Trước</button><button type="button" onClick={() => go(1)} disabled={at === last} className="btn btn-small btn-ghost disabled:opacity-30">Tiếp</button></div>
    </div>
  );
}
