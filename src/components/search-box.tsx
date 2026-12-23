'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { money } from '@/lib/text';

type Hit = { slug: string; title: string; author: string; image: string; price: number };

export function SearchBox() {
  const router = useRouter();
  const path = usePathname();
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(false); }

  useEffect(() => {
    const query = text.trim();
    if (query.length < 2) return;
    const control = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/goi-y?q=${encodeURIComponent(query)}`, { signal: control.signal });
        if (!response.ok) return;
        setHits(await response.json());
        setActive(-1);
        setOpen(true);
      } catch { /* gõ tiếp nên yêu cầu cũ bị hủy */ }
    }, 200);
    return () => { clearTimeout(timer); control.abort(); };
  }, [text]);

  useEffect(() => {
    const close = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const shown = open && text.trim().length >= 2;
  return (
    <div ref={box} className="relative w-full">
      <form
        role="search" action="/sach" className="flex"
        onSubmit={event => {
          event.preventDefault();
          setOpen(false);
          const hit = hits[active];
          router.push(shown && hit ? `/sach/${hit.slug}` : `/sach${text.trim() ? `?q=${encodeURIComponent(text.trim())}` : ''}`);
        }}
      >
        <input
          type="search" name="q" value={text} autoComplete="off" placeholder="Tìm tên sách hoặc tác giả" aria-label="Tìm sách"
          role="combobox" aria-expanded={shown} aria-controls="goi-y" aria-activedescendant={active >= 0 ? `goi-y-${active}` : undefined}
          className="input rounded-r-none border-r-0" onChange={e => { setText(e.target.value); if (e.target.value.trim().length < 2) setHits([]); }}
          onFocus={() => hits.length && setOpen(true)}
          onKeyDown={event => {
            if (event.key === 'Escape') setOpen(false);
            if (!shown || !hits.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
            event.preventDefault();
            setActive(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + hits.length + (i < 0 && event.key === 'ArrowUp' ? 1 : 0)) % hits.length);
          }}
        />
        <button type="submit" className="btn btn-dark rounded-l-none px-4" aria-label="Tìm kiếm"><Search size={20} /></button>
      </form>
      {shown && (
        <ul id="goi-y" role="listbox" aria-label="Gợi ý sách" className="absolute inset-x-0 top-full z-40 mt-1 max-h-96 overflow-auto rounded-lg border border-line bg-white py-1 shadow-xl">
          {hits.map((hit, i) => (
            <li key={hit.slug} id={`goi-y-${i}`} role="option" aria-selected={i === active}>
              <Link href={`/sach/${hit.slug}`} tabIndex={-1} onClick={() => setOpen(false)} className={`flex items-center gap-3 px-3 py-2 hover:bg-sand ${i === active ? 'bg-sand' : ''}`}>
                <img src={hit.image} alt="" width={36} height={54} className="h-[54px] w-9 object-cover" />
                <span className="min-w-0 grow"><span className="block truncate font-semibold">{hit.title}</span><span className="block truncate text-sm text-cocoa-soft">{hit.author}</span></span>
                <span className="text-sm font-semibold text-berry">{money(hit.price)}</span>
              </Link>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-3 text-cocoa-soft">Không có sách nào khớp với “{text.trim()}”.</li>}
        </ul>
      )}
    </div>
  );
}
