import { money } from '@/lib/text';

/** Biểu đồ cột vẽ ở máy chủ, không cần thư viện. Số liệu đầy đủ có trong bảng ẩn cho trình đọc màn hình. */
export function RevenueChart({ days }: { days: { date: string; revenue: number }[] }) {
  const top = Math.max(...days.map(d => d.revenue), 1);
  const magnitude = 10 ** Math.floor(Math.log10(top));
  const max = [1, 2, 2.5, 5, 10].map(m => m * magnitude).find(m => m >= top) ?? top;
  const short = (v: number) => v >= 1e6 ? `${(v / 1e6).toLocaleString('vi-VN')} tr` : v >= 1000 ? `${(v / 1000).toLocaleString('vi-VN')}k` : v.toLocaleString('vi-VN');
  const label = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
  if (days.every(d => d.revenue === 0)) return <p className="py-16 text-center text-ink-soft">Chưa có doanh thu trong 30 ngày qua.</p>;
  return (
    <figure>
      <svg viewBox="0 0 736 236" className="w-full" aria-hidden>
        {[0, 0.5, 1].map(p => <g key={p}><line x1="52" x2="716" y1={200 - p * 180} y2={200 - p * 180} className="stroke-line" /><text x="46" y={204 - p * 180} textAnchor="end" fontSize="12" className="fill-ink-soft">{p ? short(max * p) : '0'}</text></g>)}
        {days.map((d, i) => {
          const height = d.revenue / max * 180;
          const x = 56 + i * 22;
          return <g key={d.date}><rect x={x} y="20" width="22" height="180" fill="transparent"><title>{`${label(d.date)}: ${money(d.revenue)}`}</title></rect>{d.revenue > 0 && <rect x={x + 3} y={200 - height} width="16" height={height} rx="4" className="fill-emerald dark:fill-star" pointerEvents="none" />}{i % 5 === 4 && <text x={x + 11} y="220" textAnchor="middle" fontSize="12" className="fill-ink-soft">{label(d.date)}</text>}</g>;
        })}
      </svg>
      <table className="sr-only"><caption>Doanh thu 30 ngày qua</caption><tbody>{days.filter(d => d.revenue).map(d => <tr key={d.date}><th scope="row">{label(d.date)}</th><td>{money(d.revenue)}</td></tr>)}</tbody></table>
    </figure>
  );
}
