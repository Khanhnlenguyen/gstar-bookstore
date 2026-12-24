'use client';

import { useEffect, useRef } from 'react';
import { calm, whenIdle } from '@/lib/effects';
import type { Season } from '@/lib/season';

/** Tuyết rơi dịp Giáng sinh, cánh hoa đào và hoa mai dịp Tết. Chỉ rơi ở đầu trang chủ, dừng khi cuộn qua. */
export function SeasonFall({ season }: { season: Exclude<Season, null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen || calm()) return;
    let [frame, width, height, last] = [0, 0, 0, 0];
    let visible = false;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const snow = season === 'noel';
    let bits: { x: number; y: number; near: number; phase: number; turn: number; pink: boolean }[] = [];
    const scatter = () => Array.from({ length: Math.round(Math.min(90, width / (snow ? 14 : 26))) }, (_, i) => ({ x: Math.random(), y: Math.random(), near: 0.35 + Math.random() * 0.65, phase: Math.random() * 6.3, turn: Math.random() * 6.3, pink: i % 3 > 0 }));
    const draw = (time: number) => {
      frame = visible ? requestAnimationFrame(draw) : 0;
      if (width < 640 && time - last < 30) return;
      const step = Math.min(50, time - last) / 1000;
      last = time;
      pen.clearRect(0, 0, width, height);
      for (const b of bits) {
        b.y += step * b.near * (snow ? 46 : 38) / height;
        b.x += step * Math.sin(time / 1700 + b.phase) * b.near * 16 / width;
        if (b.y > 1.03) { b.y = -0.03; b.x = Math.random(); }
        const [x, y] = [b.x * width, b.y * height];
        // Mờ dần khi gần chạm đáy để không bị cắt ngang
        pen.globalAlpha = b.near * 0.9 * Math.min(1, (1 - b.y) * 5);
        if (snow) { pen.fillStyle = '#fff'; pen.beginPath(); pen.arc(x, y, b.near * 3.1, 0, 6.3); pen.fill(); continue; }
        const size = 5 + b.near * 6;
        pen.save();
        pen.translate(x, y); pen.rotate(b.turn + Math.sin(time / 900 + b.phase) * 0.9); pen.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(time / 1300 + b.phase)));
        pen.fillStyle = b.pink ? '#ff9db8' : '#ffd91f';
        pen.beginPath(); pen.moveTo(0, -size); pen.bezierCurveTo(size, -size * .7, size * .8, size * .7, 0, size); pen.bezierCurveTo(-size * .8, size * .7, -size, -size * .7, 0, -size); pen.fill();
        pen.restore();
      }
      pen.globalAlpha = 1;
    };
    const watch = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); } });
    const cancel = whenIdle(() => { resize(); bits = scatter(); watch.observe(canvas); });
    window.addEventListener('resize', resize);
    return () => { visible = false; cancelAnimationFrame(frame); watch.disconnect(); cancel(); window.removeEventListener('resize', resize); };
  }, [season]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />;
}

const BULBS = ['#ffd91f', '#ff5d85', '#6fdcae', '#fff1c4', '#ff8a4c'];
/** Dây đèn treo dưới menu dịp Giáng sinh, đèn lồng dịp Tết */
export function Garland({ season }: { season: Exclude<Season, null> }) {
  if (season === 'tet') return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full hidden justify-between px-[4%] lg:flex">
      {[0, 1].map(side => <span key={side} className="flex gap-4">{[0, 1].map(i => <svg key={i} viewBox="0 0 40 96" className="lamp-sway h-20" style={{ animationDelay: `${(side + i) * -1.7}s` }}><path d="M20 0v18M20 62v10" stroke="#ffd91f" strokeWidth="1.6" /><rect x="11" y="16" width="18" height="5" rx="2" fill="#ffd91f" /><ellipse cx="20" cy="40" rx="18" ry="20" fill="#d4144f" /><path d="M20 20v40M10 23q-6 17 0 34M30 23q6 17 0 34" stroke="#ffb14a" strokeWidth="1.4" fill="none" /><rect x="11" y="58" width="18" height="5" rx="2" fill="#ffd91f" /><path d="M15 72v18M20 72v22M25 72v18" stroke="#ff7d9f" strokeWidth="2" strokeLinecap="round" /></svg>)}</span>)}
    </div>
  );
  return (
    <svg aria-hidden viewBox="0 0 1200 34" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-full hidden h-8 w-full lg:block">
      <path d={`M0 0${Array.from({ length: 12 }, () => 'q50 26 100 0').join('')}`} fill="none" stroke="#1c6a5c" strokeWidth="2" />
      {Array.from({ length: 36 }, (_, i) => { const t = ((i % 3) + 0.7) / 3.4; const y = 4 * 13 * t * (1 - t); return <ellipse key={i} cx={Math.floor(i / 3) * 100 + t * 100} cy={y + 6} rx="4" ry="6" fill={BULBS[i % BULBS.length]} className="animate-den-nhay" style={{ animationDelay: `${(i % 5) * -0.55}s` }} />; })}
    </svg>
  );
}
