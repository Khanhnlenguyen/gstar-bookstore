'use client';

import { Lightbulb, LightbulbOff } from 'lucide-react';
import { useRef, useSyncExternalStore } from 'react';
import { toggleLamp } from '@/lib/effects';

const subscribe = (listener: () => void) => { window.addEventListener('gstar-den', listener); return () => window.removeEventListener('gstar-den', listener); };
const useDark = () => useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'toi', () => false);

/** Nút bật tắt đèn trên đầu trang, có ở mọi trang */
export function LampButton() {
  const dark = useDark();
  return (
    <button type="button" aria-pressed={dark} aria-label="Giao diện tối" title={dark ? 'Bật đèn' : 'Tắt đèn'} onClick={e => toggleLamp(e.currentTarget)} className="btn-icon text-white hover:bg-white/10 hover:text-star">
      {dark ? <LightbulbOff size={21} aria-hidden /> : <Lightbulb size={21} aria-hidden className="text-star" />}
    </button>
  );
}

/** Đèn thả ở trang chủ. Kéo dây để bật hoặc tắt. */
export function Lamp() {
  const dark = useDark();
  const bulb = useRef<SVGEllipseElement>(null);
  return (
    <div className="lamp-sway pointer-events-none absolute top-0 left-[var(--lamp-x)] z-20 w-40 -translate-x-1/2 sm:w-52">
      <svg viewBox="0 0 208 170" className="w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="chao-den" x1="0" x2="1"><stop offset="0" stopColor="#07332d" /><stop offset=".38" stopColor="#1d8f7b" /><stop offset=".52" stopColor="#3fbfa6" /><stop offset=".7" stopColor="#0f5e51" /><stop offset="1" stopColor="#052824" /></linearGradient>
          <linearGradient id="dong" x1="0" x2="1"><stop offset="0" stopColor="#8a6412" /><stop offset=".45" stopColor="#ffe99a" /><stop offset="1" stopColor="#9c7318" /></linearGradient>
        </defs>
        <path d="M104 0V46" stroke="url(#dong)" strokeWidth="4" />
        <path d="M94 42h20l5 14H89z" fill="url(#dong)" />
        <path d="M89 55h30c38 8 66 32 76 66H13C23 87 51 63 89 55z" fill="url(#chao-den)" />
        <path d="M11 119h186v7H11z" fill="url(#dong)" />
        <ellipse ref={bulb} cx="104" cy="128" rx="30" ry="11" fill={dark ? '#57705f' : '#fff6c9'} />
      </svg>
      <button type="button" onClick={() => toggleLamp(bulb.current)} aria-pressed={dark} aria-label={dark ? 'Kéo dây để bật đèn, dùng giao diện sáng' : 'Kéo dây để tắt đèn, dùng giao diện tối'} title="Kéo dây đèn" className="lamp-pull pointer-events-auto absolute top-[73%] left-[72%] grid w-11 justify-items-center pb-3 focus-visible:outline-offset-0">
        <svg viewBox="0 0 24 84" className="lamp-cord h-20 overflow-visible" aria-hidden>
          <path d="M12 0V58" stroke="#ffe99a" strokeWidth="1.6" strokeDasharray="2.5 2" />
          <path d="m12 56 3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1L12 74.4l-7.2 3.9 1.4-8.1L.3 64.5l8.1-1.1z" fill="#ffd91f" stroke="#7a5200" strokeWidth="1" />
        </svg>
      </button>
    </div>
  );
}
