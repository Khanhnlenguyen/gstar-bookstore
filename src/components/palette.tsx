'use client';

import { BookOpen, Compass, CornerDownLeft, Search, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { toggleLamp } from '@/lib/effects';
import { install, useCanInstall } from '@/lib/install';
import { quiet, setLevel, useLevels } from '@/lib/sound';
import { fold, money } from '@/lib/text';
import { toast } from '@/lib/toast';

type Hit = { slug: string; title: string; author: string; image: string; price: number };
type Item = { key: string; group: string; label: string; note?: string; image?: string; run: () => void };
export const openPalette = () => window.dispatchEvent(new Event('gstar-lenh'));

/** Bảng lệnh nhanh: Ctrl K hoặc ⌘ K để tìm sách, mở trang và chạy vài thao tác mà không cần chuột */
export function Palette({ pages }: { pages: [string, string, string?][] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ q: string; hits: Hit[] }>({ q: '', hits: [] });
  const [active, setActive] = useState(0);
  const canInstall = useCanInstall();
  const sounding = Object.values(useLevels()).some(Boolean);
  const query = text.trim();

  useEffect(() => {
    // Vẽ ô nhập xong rồi mới mở, để người gõ nhanh không mất chữ đầu
    const show = () => { flushSync(() => { setText(''); setActive(0); setOpen(true); }); dialog.current?.showModal(); };
    const press = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (dialog.current?.open) dialog.current.close(); else if (!document.querySelector('dialog[open]')) show();
    };
    window.addEventListener('keydown', press);
    window.addEventListener('gstar-lenh', show);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('gstar-lenh', show); };
  }, []);
  useEffect(() => {
    if (query.length < 2) return;
    const control = new AbortController();
    const timer = setTimeout(async () => {
      try { const r = await fetch(`/api/goi-y?q=${encodeURIComponent(query)}`, { signal: control.signal }); if (r.ok) setFound({ q: query, hits: await r.json() }); } catch { /* gõ tiếp nên yêu cầu cũ bị hủy */ }
    }, 160);
    return () => { clearTimeout(timer); control.abort(); };
  }, [query]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href);
    const words = fold(query).split(' ').filter(Boolean);
    const match = (label: string) => { const plain = fold(label); return words.every(w => plain.includes(w)); };
    const actions: Item[] = [
      { key: 'den', label: 'Bật hoặc tắt đèn', note: 'Đổi giao diện sáng, tối', run: () => toggleLamp() },
      { key: 'am', label: sounding ? 'Tắt âm thanh phòng đọc' : 'Bật tiếng mưa và lò sưởi', note: 'Âm thanh phòng đọc', run: () => { if (sounding) quiet(); else { setLevel('mua', .5); setLevel('lua', .45); } } },
      { key: 'chep', label: 'Sao chép liên kết trang này', run: () => { navigator.clipboard.writeText(window.location.href).then(() => toast('Đã sao chép liên kết.'), () => toast('Trình duyệt không cho sao chép.', 'error')); } },
      ...(canInstall ? [{ key: 'cai', label: 'Cài G-STAR vào máy', note: 'Mở như một ứng dụng', run: () => void install() }] : []),
    ].map(a => ({ group: 'Thao tác', ...a }));
    return [
      ...(query.length >= 2 ? found.hits.slice(0, 5).map(h => ({ key: h.slug, group: 'Sách', label: h.title, note: `${h.author}, ${money(h.price)}`, image: h.image, run: go(`/sach/${h.slug}`) })) : []),
      ...pages.filter(([, label, more]) => match(`${label} ${more ?? ''}`)).slice(0, query ? 7 : 8).map(([href, label]) => ({ key: href, group: 'Trang', label, run: go(href) })),
      ...actions.filter(a => match(`${a.label} ${a.note ?? ''}`)),
      ...(query.length >= 2 ? [{ key: 'tim', group: 'Tìm', label: `Tìm “${query}” trong tất cả sách`, run: go(`/sach?q=${encodeURIComponent(query)}`) }] : []),
    ];
  }, [query, found, pages, router, canInstall, sounding]);
  const at = Math.min(active, items.length - 1);
  const run = (item?: Item) => { if (!item) return; dialog.current?.close(); item.run(); };
  const move = (step: number) => { const next = (at + step + items.length) % items.length; setActive(next); list.current?.querySelector(`[data-n="${next}"]`)?.scrollIntoView({ block: 'nearest' }); };

  return (
    <dialog ref={dialog} aria-label="Bảng lệnh nhanh" onClose={() => setOpen(false)} onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}
      className="mx-auto mt-[12dvh] w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-card p-0 text-ink shadow-2xl backdrop:bg-night/65 backdrop:backdrop-blur-sm open:animate-hien-len">
      {open && (
        <div>
          <div className="flex items-center gap-3 border-b border-line px-5"><Search size={20} aria-hidden className="shrink-0 text-ink-soft" />
            <input autoFocus value={text} onChange={e => { setText(e.target.value); setActive(0); }} role="combobox" aria-expanded aria-controls="lenh" aria-activedescendant={items[at] ? `lenh-${at}` : undefined} aria-label="Tìm sách, trang hoặc thao tác" placeholder="Tìm sách, trang hoặc thao tác" autoComplete="off"
              className="h-16 min-w-0 grow bg-transparent text-lg outline-none focus-visible:shadow-none focus-visible:outline-none" onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } if (e.key === 'Enter') { e.preventDefault(); run(items[at]); } }} />
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-line px-2 py-1 text-xs text-ink-soft hover:text-ink">Esc</button></div>
          <ul id="lenh" ref={list} role="listbox" aria-label="Kết quả" className="max-h-[56dvh] overflow-y-auto p-2">
            {items.map((item, i) => {
              const Icon = item.group === 'Trang' ? Compass : item.group === 'Thao tác' ? Zap : item.group === 'Tìm' ? Search : BookOpen;
              return (
                <li key={`${item.group}-${item.key}`} id={`lenh-${i}`} data-n={i} role="option" aria-selected={i === at} onPointerMove={() => setActive(i)} onClick={() => run(item)} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 aria-selected:bg-mist">
                  {item.image ? <img src={item.image} alt="" className="h-12 w-8 rounded-sm object-cover" /> : <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${i === at ? 'bg-star text-night' : 'bg-mist'}`}><Icon size={17} aria-hidden /></span>}
                  <span className="min-w-0 grow"><span className="block truncate font-medium">{item.label}</span>{item.note && <span className="block truncate text-sm text-ink-soft">{item.note}</span>}</span>
                  <span className="hidden text-xs text-ink-soft sm:block">{item.group}</span>{i === at && <CornerDownLeft size={16} aria-hidden className="text-ink-soft" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </dialog>
  );
}
