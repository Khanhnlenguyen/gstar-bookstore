'use client';

import { Clock, Search, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { smallCover } from '@/lib/cover';
import { money } from '@/lib/text';

import { openPalette } from './palette';

const still = () => () => {};
type Hit = { slug: string; title: string; author: string; image: string; price: number };
const HISTORY = 'gstar-da-tim';
const readHistory = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(HISTORY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 6) : []; } catch { return []; } };
const writeHistory = (list: string[]) => { try { localStorage.setItem(HISTORY, JSON.stringify(list)); } catch { /* trình duyệt chặn lưu trữ */ } };

export function SearchBox({ ideas = [] }: { ideas?: { label: string; href: string }[] }) {
  const router = useRouter();
  const path = usePathname();
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const mac = useSyncExternalStore(still, () => /Mac|iPhone|iPad/.test(navigator.userAgent), () => false);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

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
    // Phím / đưa con trỏ vào ô tìm kiếm
    const slash = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !field.current?.offsetParent) return;
      event.preventDefault();
      field.current.focus();
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', slash);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', slash); };
  }, []);

  function search(value: string) {
    const query = value.trim();
    setOpen(false);
    if (query) writeHistory([query, ...readHistory().filter(h => h !== query)].slice(0, 6));
    router.push(`/sach${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  }

  const typed = text.trim().length >= 2;
  const showHits = open && typed;
  const showIdeas = open && !typed && (history.length > 0 || ideas.length > 0);
  return (
    <div ref={box} className="relative w-full">
      <form role="search" action="/sach" className="relative flex" onSubmit={event => { event.preventDefault(); const hit = hits[active]; if (showHits && hit) { setOpen(false); router.push(`/sach/${hit.slug}`); } else search(text); }}>
        <input
          ref={field} type="search" name="q" value={text} autoComplete="off" placeholder="Tìm tên sách hoặc tác giả" aria-label="Tìm sách"
          role="combobox" aria-expanded={showHits} aria-controls="goi-y" aria-activedescendant={active >= 0 ? `goi-y-${active}` : undefined}
          className="input rounded-l-full rounded-r-none border-r-0 border-transparent pl-5 shadow-inner" onChange={e => { setText(e.target.value); if (e.target.value.trim().length < 2) setHits([]); }}
          onFocus={() => { setHistory(readHistory()); setOpen(true); }}
          onKeyDown={event => {
            if (event.key === 'Escape') setOpen(false);
            if (!showHits || !hits.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
            event.preventDefault();
            setActive(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + hits.length + (i < 0 && event.key === 'ArrowUp' ? 1 : 0)) % hits.length);
          }}
        />
        {!text && <button type="button" onClick={openPalette} aria-label="Mở bảng lệnh nhanh" title="Bảng lệnh nhanh" className="absolute inset-y-2.5 right-17 hidden items-center rounded-lg border border-line px-2 font-sans text-xs font-medium text-ink-soft hover:border-ink-soft hover:text-ink xl:flex">{mac ? '⌘ K' : 'Ctrl K'}</button>}
        <button type="submit" className="btn btn-star min-h-12 rounded-l-none px-5 shadow-none" aria-label="Tìm kiếm"><Search size={20} /></button>
      </form>
      {showHits && (
        <ul id="goi-y" role="listbox" aria-label="Gợi ý sách" className="animate-hien-len absolute inset-x-0 top-full z-50 mt-2 max-h-[28rem] overflow-auto rounded-2xl border border-line bg-card p-2 text-ink shadow-2xl">
          {hits.map((hit, i) => (
            <li key={hit.slug} id={`goi-y-${i}`} role="option" aria-selected={i === active}>
              <Link href={`/sach/${hit.slug}`} tabIndex={-1} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-mist ${i === active ? 'bg-mist' : ''}`}>
                <img src={smallCover(hit.image)} alt="" width={40} height={60} className="h-[60px] w-10 rounded-[2px_4px_4px_2px] object-cover shadow" />
                <span className="min-w-0 grow"><span className="block truncate font-semibold">{hit.title}</span><span className="block truncate text-sm text-ink-soft">{hit.author}</span></span>
                <span className="text-sm font-semibold text-ruby">{money(hit.price)}</span>
              </Link>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-3 text-ink-soft">Không có sách nào khớp với “{text.trim()}”.</li>}
        </ul>
      )}
      {showIdeas && (
        <div className="animate-hien-len absolute inset-x-0 top-full z-50 mt-2 space-y-4 rounded-2xl border border-line bg-card p-4 text-ink shadow-2xl">
          {history.length > 0 && (
            <div>
              <p className="flex items-center justify-between text-sm font-semibold"><span>Bạn đã tìm</span><button type="button" className="inline-flex items-center gap-1 font-normal text-ink-soft hover:text-ruby" onClick={() => { writeHistory([]); setHistory([]); }}><X size={14} aria-hidden />Xóa</button></p>
              <ul className="mt-2">{history.map(h => <li key={h}><button type="button" onClick={() => { setText(h); search(h); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-mist"><Clock size={15} aria-hidden className="text-ink-soft" />{h}</button></li>)}</ul>
            </div>
          )}
          {ideas.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles size={15} aria-hidden className="text-ruby" />Có thể bạn muốn xem</p>
              <ul className="mt-2 flex flex-wrap gap-2">{ideas.map(i => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} className="inline-block rounded-full bg-mist px-3 py-1.5 text-sm transition-colors hover:bg-star hover:text-night">{i.label}</Link></li>)}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
