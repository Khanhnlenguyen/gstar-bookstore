'use client';

import { useSyncExternalStore } from 'react';

const minute = (listener: () => void) => { const timer = setInterval(listener, 20_000); return () => clearInterval(timer); };
/** Đồng hồ trên kệ chạy đúng giờ trên máy của khách */
function Clock() {
  const now = useSyncExternalStore(minute, () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }, () => 610);
  return (
    <svg viewBox="0 0 90 100" className="h-24 w-auto">
      <path d="M22 88 16 98M68 88l6 10" stroke="#c99a1c" strokeWidth="5" strokeLinecap="round" /><circle cx="45" cy="50" r="42" fill="#d4144f" /><circle cx="45" cy="50" r="34" fill="#fffdf4" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M45 19v5" stroke="#0a201c" strokeWidth={i % 3 ? 1.5 : 3} transform={`rotate(${i * 30} 45 50)`} />)}
      <path d="M45 50V33" stroke="#0a201c" strokeWidth="4.5" strokeLinecap="round" transform={`rotate(${now / 2} 45 50)`} /><path d="M45 50V25" stroke="#0a201c" strokeWidth="3" strokeLinecap="round" transform={`rotate(${(now % 60) * 6} 45 50)`} /><circle cx="45" cy="50" r="3.6" fill="#ffd91f" />
    </svg>
  );
}
const Plant = () => (
  <svg viewBox="0 0 100 130" className="h-32 w-auto">
    <g className="lamp-sway" style={{ transformOrigin: '50px 90px' }}><path d="M50 88C48 60 40 40 22 26c-4 24 6 46 28 62ZM50 88c0-32 6-56 20-76 12 26 4 56-20 76ZM50 90C34 74 20 66 4 66c6 18 22 28 46 24ZM52 90c14-18 28-26 46-26-6 20-22 30-46 26Z" fill="#4fbf8f" /><path d="M50 88C44 62 36 44 24 30M50 88c4-30 10-52 19-70M50 90C36 78 22 70 8 68M52 90c14-14 28-20 42-23" stroke="#1f7a58" strokeWidth="1.6" fill="none" /></g>
    <path d="M24 88h52l-6 38a5 5 0 0 1-5 4H35a5 5 0 0 1-5-4Z" fill="#ffd91f" /><path d="M20 82h60v11H20z" fill="#ffe97a" />
  </svg>
);
/** Con mèo ngủ trên kệ, thở nhẹ và thỉnh thoảng vẫy đuôi */
const Cat = () => (
  <svg viewBox="0 0 170 84" className="h-20 w-auto overflow-visible">
    <path d="M140 66c24 6 30-16 16-26" stroke="#2c3b38" strokeWidth="11" strokeLinecap="round" fill="none" style={{ transformOrigin: '140px 66px', animation: 've-duoi 4s ease-in-out infinite' }} />
    <g style={{ transformOrigin: '90px 84px', animation: 'tho 3.6s ease-in-out infinite' }}><path d="M44 84c-8-34 18-58 54-56 34 2 56 24 52 56Z" fill="#2c3b38" /><path d="M96 30c8 6 10 16 6 24M116 34c8 6 10 16 6 24" stroke="#43564f" strokeWidth="5" strokeLinecap="round" fill="none" /></g>
    <path d="m14 40 4-22 18 12h14l18-12 2 24c4 8 4 18 0 26-6 12-20 16-30 16-14 0-26-6-30-18-2-10 0-20 4-26Z" fill="#2c3b38" /><path d="m20 34 2-9 8 7ZM64 34l-1-9-8 7Z" fill="#ff9db4" />
    <path d="M22 56q6 5 12 0M48 56q6 5 12 0" stroke="#ffd91f" strokeWidth="2.6" strokeLinecap="round" fill="none" /><path d="m38 62 4 3 4-3" fill="#ff9db4" /><path d="M14 62H2M14 67 4 71M70 62h12M70 67l10 4" stroke="#8aa39b" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M52 84c-2-8 4-12 12-12h20c8 0 10 6 8 12Z" fill="#43564f" />
  </svg>
);
export type DecorKind = 'dong-ho' | 'cay' | 'meo' | 'sao';
export function Decor({ kind }: { kind: DecorKind }) {
  return <li aria-hidden className="pointer-events-none flex shrink-0 items-end px-4 drop-shadow-[0_10px_8px_rgb(0_0_0/.45)]">{kind === 'dong-ho' ? <Clock /> : kind === 'cay' ? <Plant /> : kind === 'meo' ? <Cat /> : <img src="/star.png" alt="" width={196} height={196} className="h-20 w-auto" />}</li>;
}
