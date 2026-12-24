'use client';

import { ArrowUp, X } from 'lucide-react';
import { useState } from 'react';
import type { BookOption } from '@/lib/admin-queries';
import { smallCover } from '@/lib/cover';
import { fold } from '@/lib/text';

/** Chọn nhiều sách theo thứ tự. Thứ tự này là thứ tự hiện ngoài cửa hàng. */
export function BookPicker({ options, defaultValue = [], label }: { options: BookOption[]; defaultValue?: number[]; label: string }) {
  const [chosen, setChosen] = useState(defaultValue.filter(id => options.some(o => o.id === id)));
  const [q, setQ] = useState('');
  const matches = q.trim() ? options.filter(o => !chosen.includes(o.id) && fold(o.title).includes(fold(q))).slice(0, 6) : [];
  const add = (id: number) => { setChosen(c => [...c, id]); setQ(''); };
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label} ({chosen.length})</legend>
      {chosen.map(id => <input key={id} type="hidden" name="books" value={id} />)}
      <div className="relative">
        <input className="input" type="search" aria-label="Tìm sách để thêm" placeholder="Gõ tên sách để thêm" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (matches[0]) add(matches[0].id); } }} />
        {matches.length > 0 && <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">{matches.map(m => <li key={m.id}><button type="button" onClick={() => add(m.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-mist"><img src={smallCover(m.image)} alt="" className="h-10 w-7 rounded-sm object-cover" />{m.title}</button></li>)}</ul>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-3">{chosen.map((id, i) => {
        const book = options.find(o => o.id === id)!;
        return <li key={id} className="group relative w-16" title={book.title}><img src={smallCover(book.image)} alt={book.title} className="aspect-[2/3] w-full rounded-[2px_5px_5px_2px] object-cover shadow-md" />
          <button type="button" aria-label={`Bỏ ${book.title}`} onClick={() => setChosen(c => c.filter(x => x !== id))} className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-night text-white"><X size={14} /></button>
          {i > 0 && <button type="button" aria-label={`Đưa ${book.title} lên trước`} onClick={() => setChosen(c => { const next = [...c]; next.splice(i - 1, 2, c[i]!, c[i - 1]!); return next; })} className="absolute -bottom-2 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full bg-star text-night"><ArrowUp size={14} className="-rotate-90" /></button>}
        </li>;
      })}</ul>
    </fieldset>
  );
}
