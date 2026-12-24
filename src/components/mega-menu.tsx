'use client';

import { ChevronDown, LayoutGrid } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { smallCover } from '@/lib/cover';
import { useEffect, useRef, useState } from 'react';

export type MenuGroup = { slug: string; name: string; total: number; books: { slug: string; title: string; image: string }[] };

/** Bảng danh mục lớn trên máy tính: rê vào thể loại nào thì hiện sách của thể loại đó */
export function MegaMenu({ groups, collections, more }: { groups: MenuGroup[]; collections: { slug: string; name: string }[]; more: [string, string][] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(false); }

  useEffect(() => {
    const close = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => { document.removeEventListener('pointerdown', close); clearTimeout(timer.current); };
  }, []);
  const later = (value: boolean, wait: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(value), wait); };
  const group = groups[active] ?? groups[0];

  return (
    <div ref={box} onPointerEnter={e => e.pointerType === 'mouse' && later(true, 90)} onPointerLeave={e => e.pointerType === 'mouse' && later(false, 180)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-controls="bang-danh-muc" onClick={() => { clearTimeout(timer.current); setOpen(o => !o); }} className="flex h-12 items-center gap-2 rounded-t-xl bg-emerald px-4 font-semibold text-white transition-colors hover:text-star aria-expanded:bg-card aria-expanded:text-ink">
        <LayoutGrid size={18} aria-hidden />Danh mục<ChevronDown size={16} aria-hidden className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && group && (
        <div id="bang-danh-muc" className="animate-mo-dan absolute inset-x-6 top-full z-40 grid grid-cols-[17rem_1fr_13rem] overflow-hidden rounded-b-3xl bg-card text-ink shadow-2xl">
          <ul className="border-r border-line py-4">
            {groups.map((g, i) => (
              <li key={g.slug}><Link href={`/sach?the-loai=${g.slug}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setOpen(false)}
                className={`flex justify-between border-l-4 px-5 py-3 font-medium transition-colors ${i === active ? 'border-star bg-mist' : 'border-transparent'}`}>{g.name}<span className="text-ink-soft">{g.total}</span></Link></li>
            ))}
            <li><Link href="/sach" onClick={() => setOpen(false)} className="block border-l-4 border-transparent px-5 py-3 font-semibold text-ruby">Xem tất cả sách</Link></li>
          </ul>
          <ul key={group.slug} className="grid grid-cols-5 gap-5 p-6">
            {group.books.map((b, i) => <li key={b.slug} className="animate-hien-len group" style={{ animationDelay: `${i * 40}ms` }}><Link href={`/sach/${b.slug}`} onClick={() => setOpen(false)}><span className="cover transition-transform duration-300 group-hover:-translate-y-1.5"><img src={smallCover(b.image)} alt="" width={560} height={840} className="aspect-[2/3] w-full object-cover" /></span><span className="mt-2 line-clamp-2 text-sm font-medium group-hover:text-ruby">{b.title}</span></Link></li>)}
          </ul>
          <div className="bg-mist p-6"><p className="font-display font-semibold">Bộ sưu tập</p><ul className="mt-3 space-y-2.5 text-[0.95rem]">{collections.map(c => <li key={c.slug}><Link href={`/bo-suu-tap/${c.slug}`} onClick={() => setOpen(false)} className="underline-grow pb-0.5">{c.name}</Link></li>)}</ul><p className="mt-6 font-display font-semibold">Khám phá</p><ul className="mt-3 space-y-2.5 text-[0.95rem]">{more.map(([href, label]) => <li key={href}><Link href={href} onClick={() => setOpen(false)} className="underline-grow pb-0.5">{label}</Link></li>)}</ul></div>
        </div>
      )}
    </div>
  );
}
