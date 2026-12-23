'use client';

import { useState } from 'react';

export type Trend = { name: string; values: number[]; /** Lớp màu nét vẽ, có sẵn cho cả giao diện sáng và tối */ tone: 'green' | 'orange' };
const TONE = { green: 'text-[#0b7a55] dark:text-[#1c9c76]', orange: 'text-[#c4420f] dark:text-[#e0703a]' };
const [W, H, LEFT, RIGHT, TOP, BOTTOM] = [760, 250, 58, 16, 14, 30];
const short = (v: number) => Math.abs(v) >= 1e6 ? `${(v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr` : Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}k` : v.toLocaleString('vi-VN');
const nice = (v: number) => { const m = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= v) ?? v; };
const day = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

/** Biểu đồ đường theo ngày. Rê chuột hoặc dùng phím mũi tên để xem số của từng ngày, số liệu đầy đủ nằm trong bảng. */
export function TrendChart({ title, days, series, unit }: { title: string; days: string[]; series: Trend[]; unit: 'tien' | 'nguoi' }) {
  const [at, setAt] = useState<number | null>(null);
  const all = series.flatMap(s => s.values);
  const max = nice(Math.max(1, ...all));
  const min = Math.min(0, ...all) < 0 ? -nice(-Math.min(...all)) : 0;
  const x = (i: number) => LEFT + (days.length > 1 ? i / (days.length - 1) : .5) * (W - LEFT - RIGHT);
  const y = (v: number) => TOP + (max - v) / (max - min) * (H - TOP - BOTTOM);
  const full = (v: number) => unit === 'tien' ? `${v.toLocaleString('vi-VN')}₫` : `${v.toLocaleString('vi-VN')} khách`;
  const every = Math.ceil(days.length / 7);
  const ticks = min < 0 ? [min, 0, max] : [0, max / 2, max];
  if (all.every(v => v === 0)) return <p className="py-14 text-center text-ink-soft">Chưa có số liệu trong khoảng này.</p>;
  const find = (clientX: number, box: DOMRect) => Math.max(0, Math.min(days.length - 1, Math.round(((clientX - box.left) / box.width * W - LEFT) / (W - LEFT - RIGHT) * (days.length - 1))));
  return (
    <figure>
      {series.length > 1 && <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">{series.map(s => <li key={s.name} className="flex items-center gap-2"><span aria-hidden className={`h-0.5 w-5 rounded-full bg-current ${TONE[s.tone]}`} />{s.name}</li>)}</ul>}
      <div className="relative" onPointerLeave={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y rounded-lg" role="slider" tabIndex={0} aria-label={`${title}, dùng phím mũi tên để xem từng ngày`} aria-valuemin={0} aria-valuemax={days.length - 1} aria-valuenow={at ?? days.length - 1} aria-valuetext={`${day(days[at ?? days.length - 1]!)}: ${series.map(s => `${s.name} ${full(s.values[at ?? days.length - 1]!)}`).join(', ')}`}
          onPointerMove={e => setAt(find(e.clientX, e.currentTarget.getBoundingClientRect()))} onPointerDown={e => setAt(find(e.clientX, e.currentTarget.getBoundingClientRect()))} onBlur={() => setAt(null)}
          onKeyDown={e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); setAt(i => Math.max(0, Math.min(days.length - 1, (i ?? days.length - 1) + step))); } }}>
          {ticks.map(t => <g key={t}><line x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} className="stroke-line" /><text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize="12" className="fill-ink-soft">{short(t)}</text></g>)}
          {days.map((d, i) => (days.length - 1 - i) % every === 0 && <text key={d} x={x(i)} y={H - 8} textAnchor={i === days.length - 1 ? 'end' : 'middle'} fontSize="12" className="fill-ink-soft">{day(d)}</text>)}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={TOP} y2={H - BOTTOM} className="stroke-ink-soft" strokeWidth="1" />}
          {series.map((s, k) => <g key={s.name} className={TONE[s.tone]}>
            {k === 0 && <path d={`M${x(0)} ${y(0)}${s.values.map((v, i) => `L${x(i)} ${y(v)}`).join('')}L${x(days.length - 1)} ${y(0)}Z`} fill="currentColor" opacity=".1" />}
            <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {at !== null && <circle cx={x(at)} cy={y(s.values[at]!)} r="5" fill="currentColor" className="stroke-card" strokeWidth="2" />}</g>)}
        </svg>
        {at !== null && (
          <div aria-hidden className="pointer-events-none absolute top-0 z-10 w-max rounded-xl bg-night px-3 py-2 text-sm text-white shadow-xl" style={{ left: `${x(at) / W * 100}%`, transform: `translateX(${at > days.length / 2 ? 'calc(-100% - 12px)' : '12px'})` }}>
            <p className="text-white/75">{day(days[at]!)}</p>{series.map(s => <p key={s.name} className="flex items-center gap-2"><span className={`h-0.5 w-3.5 rounded-full ${s.tone === 'green' ? 'bg-[#6fdcae]' : 'bg-[#ff9d6b]'}`} /><b className="tabular-nums">{full(s.values[at]!)}</b><span className="text-white/75">{s.name}</span></p>)}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm"><summary className="link w-fit">Xem bảng số liệu</summary><div className="relative mt-2 max-h-72 overflow-auto"><table className="table-admin"><thead><tr><th>Ngày</th>{series.map(s => <th key={s.name} className="text-right">{s.name}</th>)}</tr></thead><tbody>{days.map((d, i) => series.some(s => s.values[i]) && <tr key={d}><td>{day(d)}</td>{series.map(s => <td key={s.name} className="text-right tabular-nums">{full(s.values[i]!)}</td>)}</tr>)}</tbody></table></div></details>
    </figure>
  );
}
