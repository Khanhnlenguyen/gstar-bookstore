'use client';

import { useRouter } from 'next/navigation';

export function SortSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm"><span className="whitespace-nowrap">Sắp xếp</span>
      <select className="input w-auto" value={value} onChange={e => { const next = options.find(o => o.value === e.target.value); if (next) router.push(next.href, { scroll: false }); }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
