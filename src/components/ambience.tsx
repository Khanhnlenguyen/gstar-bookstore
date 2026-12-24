'use client';

import { CloudRain, Flame, Headphones, MoonStar, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { quiet, setLevel, setPageSound, useLevels, usePageSound, type Sound } from '@/lib/sound';

const SOUNDS: [Sound, string, typeof Flame][] = [['mua', 'Mưa ngoài cửa sổ', CloudRain], ['lua', 'Lò sưởi', Flame], ['de', 'Dế kêu ban đêm', MoonStar]];

/** Ba âm thanh trộn được với nhau, mỗi âm một thanh kéo */
export function AmbiencePanel() {
  const levels = useLevels();
  const pages = usePageSound();
  const on = Object.values(levels).some(Boolean);
  return (
    <div>
      <p className="font-display text-lg font-semibold">Âm thanh phòng đọc</p>
      <ul className="mt-3 space-y-3">{SOUNDS.map(([key, label, Icon]) => (
        <li key={key} className="flex items-center gap-3">
          <button type="button" aria-pressed={levels[key] > 0} aria-label={label} onClick={() => setLevel(key, levels[key] ? 0 : 0.6)} className="btn-icon bg-mist aria-pressed:bg-star aria-pressed:text-night"><Icon size={20} aria-hidden /></button>
          <label className="min-w-0 grow text-sm font-medium">{label}<input type="range" min={0} max={100} value={Math.round(levels[key] * 100)} onChange={e => setLevel(key, Number(e.target.value) / 100)} className="mt-1 block h-5 w-full accent-[#0b7a55] dark:accent-[#ffd91f]" /></label>
        </li>
      ))}</ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
        <label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={pages} onChange={e => setPageSound(e.target.checked)} className="size-4 accent-[#0b7a55]" />Tiếng lật trang</label>
        <button type="button" disabled={!on} onClick={quiet} className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-ruby disabled:opacity-40"><VolumeX size={16} aria-hidden />Tắt hết</button>
      </div>
    </div>
  );
}

export function AmbienceButton() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const on = Object.values(useLevels()).some(Boolean);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  return (
    <div ref={box} className="relative hidden sm:block" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-label="Âm thanh phòng đọc" title="Âm thanh phòng đọc" onClick={() => setOpen(o => !o)} className={`btn-icon hover:bg-white/10 hover:text-star ${on ? 'text-star' : ''}`}>
        {on ? <span aria-hidden className="flex h-5 items-end gap-[3px]">{[.55, 1, .7, .85].map((h, i) => <i key={i} className="w-[3px] rounded-full bg-star motion-safe:animate-[den-nhay_1s_ease-in-out_infinite]" style={{ height: `${h * 100}%`, animationDelay: `${i * -.27}s` }} />)}</span> : <Headphones size={21} aria-hidden />}
      </button>
      {open && <div className="animate-hien-len absolute top-full right-0 z-50 mt-2 w-80 rounded-2xl border border-line bg-card p-5 text-ink shadow-2xl"><AmbiencePanel /></div>}
    </div>
  );
}
