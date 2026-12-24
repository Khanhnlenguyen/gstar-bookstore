'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { smallCover } from '@/lib/cover';
import { calm, starBurst } from '@/lib/effects';

/** Vừa đặt hàng xong: sách rơi vào hộp, hộp đóng nắp, dán keo rồi đóng dấu sao. Tải lại trang thì chỉ hiện hộp đã gói. */
export function PackingBox({ code, covers, gift }: { code: string; covers: string[]; gift: boolean }) {
  const [play, setPlay] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Càng nhiều sách thì hộp càng đóng muộn
  const shut = 0.75 + Math.min(4, covers.length) * 0.28;
  useEffect(() => {
    const key = `gstar-mung-${code}`;
    let burst: ReturnType<typeof setTimeout> | undefined;
    const start = setTimeout(() => {
      try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* vẫn chạy một lần */ }
      if (calm()) return;
      setPlay(true);
      burst = setTimeout(() => { const at = box.current?.getBoundingClientRect(); if (at) starBurst(at.left + at.width / 2, at.top + at.height * 0.55, 42); }, (shut + 1.5) * 1000);
    }, 60);
    return () => { clearTimeout(start); clearTimeout(burst); };
  }, [code, shut]);
  const anim = (name: string, seconds: number, delay: number, ease = 'cubic-bezier(.4,0,.2,1)'): CSSProperties | undefined => play ? { animation: `${name} ${seconds}s ${ease} ${delay}s both` } : undefined;
  const side = gift ? 'bg-[linear-gradient(180deg,#d4144f,#8f0a35)]' : 'bg-[linear-gradient(180deg,#d9a868,#b98447)]';
  const flap = gift ? '#e8456f' : '#e6bd83';
  return (
    <div ref={box} aria-hidden className="no-print relative mx-auto mb-8 h-52 w-72 sm:float-right sm:mr-4 sm:ml-8">
      <div className="absolute inset-x-6 bottom-3 h-5 rounded-[50%] bg-night/35 blur-md" />
      <div className={`absolute inset-x-8 bottom-6 h-28 rounded-md ${gift ? 'bg-[#5d0a26]' : 'bg-[#7b5426]'}`} />
      {play && <div className="absolute inset-x-8 bottom-6 h-60 overflow-hidden">{covers.slice(0, 4).map((c, i, all) => <img key={c + i} src={smallCover(c)} alt="" className="absolute bottom-0 w-16 rounded-[2px_4px_4px_2px] object-cover shadow-lg" style={{ left: `calc(50% + ${(i - (all.length - 1) / 2) * 42}px - 2rem)`, '--r': `${(i % 2 ? 1 : -1) * 16}deg`, ...anim('roi-hop', 1, 0.1 + i * 0.28) } as CSSProperties} />)}</div>}
      <div className={`absolute inset-x-8 bottom-6 h-28 rounded-md shadow-xl ${side}`}>
        {gift ? <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-star" /> : <span className="absolute right-3 bottom-3 flex gap-1.5 text-night/60"><svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2"><path d="M12 21V4M6 9l6-6 6 6M5 21h14" /></svg></span>}
      </div>
      <div className="absolute inset-x-8 bottom-[8.4rem] flex h-9 [perspective:420px]">
        {[0, 1].map(n => <span key={n} className="h-full flex-1 origin-bottom" style={{ '--mo': '-118deg', background: flap, transform: 'rotateX(58deg)', boxShadow: 'inset 0 -6px 10px rgb(0 0 0/.14)', borderRadius: n ? '0 6px 0 0' : '6px 0 0 0', ...(play ? { animation: `dong-hop .55s cubic-bezier(.4,0,.2,1) ${shut + n * 0.12}s both` } : {}) } as CSSProperties} />)}
      </div>
      {!gift && <span className="absolute bottom-[4.7rem] left-1/2 h-[4.2rem] w-9 -translate-x-1/2 bg-[#ffe9b8]/90 shadow-sm" style={{ clipPath: 'polygon(0 0,100% 0,100% 100%,88% 95%,75% 100%,62% 95%,50% 100%,38% 95%,25% 100%,12% 95%,0 100%)', ...(play ? { animation: `vuon-tu .4s ease-out ${shut + 0.75}s both` } : {}) }} />}
      {gift && <svg viewBox="0 0 120 60" className="absolute bottom-[8.2rem] left-1/2 h-14 -translate-x-1/2" style={anim('dong-dau', 0.5, shut + 0.7)}><path d="M60 48C30 6 6 12 10 32s34 18 50 16ZM60 48c30-42 54-36 50-16S76 50 60 48Z" fill="#ffd91f" stroke="#c99a1c" strokeWidth="2" /><circle cx="60" cy="47" r="8" fill="#ffd91f" stroke="#c99a1c" strokeWidth="2" /></svg>}
      <span className="absolute bottom-8 left-11 grid size-16 -rotate-12 place-items-center rounded-full border-[3px] border-star bg-night shadow-lg" style={anim('dong-dau', 0.42, shut + 1.15)}><img src="/star.png" alt="" className="h-8" /></span>
    </div>
  );
}
