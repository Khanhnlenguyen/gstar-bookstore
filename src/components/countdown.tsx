'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Đồng hồ đếm ngược. Hết giờ thì tải lại dữ liệu để giá trở về đúng. */
export function Countdown({ to, label, small }: { to: string; label: string; small?: boolean }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = new Date(to).getTime();
    let done = false;
    const tick = () => {
      const rest = Math.max(0, end - Date.now());
      setLeft(rest);
      if (!rest && !done) { done = true; clearInterval(timer); router.refresh(); }
    };
    const timer = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(timer); clearTimeout(first); };
  }, [to, router]);
  const seconds = Math.floor((left ?? 0) / 1000);
  const parts: [string, string][] = [['ngày', String(Math.floor(seconds / 86400))], ['giờ', String(Math.floor(seconds / 3600) % 24)], ['phút', String(Math.floor(seconds / 60) % 60)], ['giây', String(seconds % 60)]];
  const spoken = `${label} ${parts.slice(0, 3).map(([u, v]) => `${v} ${u}`).join(' ')}`;
  return (
    <div role="timer" aria-label={left === null ? label : spoken} className={`flex items-center ${small ? 'gap-1' : 'gap-1.5'}`}>
      {parts.map(([unit, value]) => (
        <span key={unit} aria-hidden className={`grid justify-items-center overflow-hidden rounded-lg bg-night text-star ${small ? 'min-w-9 px-1 py-0.5' : 'min-w-12 px-1.5 py-1.5'}`}>
          <b key={value} className={`animate-lat-so font-sans tabular-nums ${small ? 'text-sm' : 'text-xl leading-tight'}`}>{left === null ? '--' : value.padStart(2, '0')}</b>
          <span className={`text-white/75 ${small ? 'text-[0.6rem]' : 'text-[0.68rem]'}`}>{unit}</span>
        </span>
      ))}
    </div>
  );
}
