'use client';

import { House, Store } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** Xe chở sách chạy từ nhà sách đến nhà khách, dừng ở đúng chặng mà hãng vận chuyển báo */
export function TruckRoad({ progress, label }: { progress: number; label: string }) {
  const road = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!road.current) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setMoving(true); setAt(progress); watch.disconnect(); } }, { threshold: 0.4 });
    watch.observe(road.current);
    return () => watch.disconnect();
  }, [progress]);
  return (
    <div ref={road} role="img" aria-label={`Hành trình đơn hàng: ${label}`} className="relative h-44 overflow-hidden rounded-3xl bg-[linear-gradient(180deg,#0b4f45,#062b27_70%)]">
      {[[12, 22, 0], [28, 40, .8], [46, 18, 1.6], [63, 34, .4], [82, 20, 1.2], [92, 46, 2]].map(([x, y, d]) => <span key={x} aria-hidden className="animate-lap-lanh absolute size-1.5 rounded-full bg-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
      <svg aria-hidden viewBox="0 0 1200 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-14 h-16 w-full fill-[#0d6154]"><path d="M0 90V52h70V30h60v28h40V18h70v40h60V38h50v20h80V24h60v34h90V44h40V26h70v32h60V14h80v44h50V34h60v24h80V46h60v44z" /></svg>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-14 bg-[#04201d]"><div className={`mt-6 h-1 bg-[repeating-linear-gradient(90deg,#ffd91f_0_28px,transparent_28px_56px)] opacity-70 ${moving && at < 1 ? 'animate-duong-chay' : ''}`} /></div>
      <Store aria-hidden size={30} className="absolute bottom-16 left-4 text-star" /><House aria-hidden size={30} className="absolute right-4 bottom-16 text-star" />
      <div aria-hidden className="absolute right-24 bottom-6 left-14"><div className="relative transition-[left] duration-[2600ms] ease-[cubic-bezier(.3,.1,.2,1)]" style={{ left: `${at * 100}%` }} onTransitionEnd={() => setMoving(false)}>
        <svg viewBox="0 0 120 64" className={`h-14 w-auto -translate-x-1/4 ${moving ? 'animate-xoc-nhe' : ''}`}>
          <rect x="2" y="8" width="72" height="40" rx="5" fill="#d4144f" /><path d="M38 15l3.6 8.3 9 .8-6.8 6 2 8.9-7.8-4.7-7.8 4.7 2-8.9-6.8-6 9-.8z" fill="#ffd91f" />
          <path d="M76 18h20l18 18v12H76z" fill="#ffd91f" /><path d="M82 23h12l11 12H82z" fill="#062b27" /><rect x="110" y="38" width="7" height="5" rx="2" fill="#fff7c2" />
          {[24, 94].map(x => <g key={x} className={moving ? 'animate-banh-xe' : ''} style={{ transformOrigin: `${x}px 50px` }}><circle cx={x} cy="50" r="10" fill="#0f2622" /><circle cx={x} cy="50" r="4" fill="#d3e3dc" /><path d={`M${x} 42v16M${x - 8} 50h16`} stroke="#d3e3dc" strokeWidth="1.6" /></g>)}
        </svg>
      </div></div>
    </div>
  );
}
