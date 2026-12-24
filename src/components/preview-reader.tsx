'use client';

import { ArrowLeft, ArrowRight, BookOpenText, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { pageSound } from '@/lib/sound';

export type PreviewPage = { text: string; image: string };
type Props = { pages: PreviewPage[]; title: string; author: string; cover: string; children?: ReactNode };

/** Đọc thử: mở ra một cuốn sách có trang lật thật. Màn hình rộng xem hai trang, điện thoại xem từng trang. */
export function PreviewReader(props: Props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  return (
    <>
      <button type="button" className="btn btn-dark" onClick={() => setOpen(true)}><BookOpenText size={18} aria-hidden />Đọc thử</button>
      <dialog ref={dialog} aria-label={`Đọc thử ${props.title}`} onClose={() => setOpen(false)} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-night text-white backdrop:bg-night open:animate-mo-dan">
        {open && <Reader {...props} close={() => setOpen(false)} />}
      </dialog>
    </>
  );
}

function Page({ page, number }: { page: PreviewPage; number: number }) {
  if (page.image) return <img src={page.image} alt={`Trang đọc thử ${number}`} className="size-full bg-white object-contain" />;
  return (
    <div className="flex h-full flex-col px-[8%] pt-[8%] pb-3 font-display text-[clamp(.86rem,1.9vh,1.06rem)] leading-[1.65]">
      <div className="no-bar grow overflow-y-auto" tabIndex={0} role="region" aria-label={`Trang ${number}`}>{page.text.split(/\n{2,}/).map((p, i) => p.startsWith('# ') ? <h3 key={i} className="mb-4 text-[1.35em] leading-tight">{p.slice(2)}</h3>
        : p.startsWith('> ') ? <p key={i} className="mb-4 border-l-2 border-[#b98a00] pl-3 font-sans text-[.82em] leading-relaxed text-[#5b5237]">{p.slice(2)}</p> : <p key={i} className="indent-6 text-pretty hyphens-auto">{p}</p>)}</div>
      <p className="pt-2 text-center font-sans text-xs text-[#6d6550]">{number}</p>
    </div>
  );
}

function Reader({ pages, title, author, cover, children, close }: Props & { close: () => void }) {
  const [wide, setWide] = useState(true);
  const [at, setAt] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 56rem) and (min-aspect-ratio: 11/10)');
    const check = () => { setWide(query.matches); setAt(0); };
    check();
    query.addEventListener('change', check);
    return () => query.removeEventListener('change', check);
  }, []);
  const front = <img src={cover} alt={`Bìa sách ${title}`} className="size-full object-cover" />;
  const end = (
    <div className="grid h-full place-content-center justify-items-center gap-4 px-8 text-center"><img src="/star.png" alt="" className="h-16" /><p className="font-display text-2xl font-semibold">Bạn vừa đọc hết phần thử</p><p className="font-sans text-sm text-[#5b5237]">{title}, {author}</p><div className="[&>div]:justify-center">{children}</div></div>
  );
  const faces: ReactNode[] = [front, <div key="ruot" className="grid h-full place-content-center justify-items-center gap-3 px-8 text-center"><img src="/star.png" alt="" className="mb-3 h-12" /><p className="font-display text-2xl font-semibold text-balance">{title}</p><p className="font-sans text-sm text-[#5b5237]">{author}</p></div>, ...pages.map((p, i) => <Page key={i} page={p} number={i + 1} />)];
  if (wide && faces.length % 2) faces.push(<div key="trang" />);
  faces.push(end);
  // Mỗi tờ giấy có hai mặt khi xem hai trang, một mặt khi xem trên điện thoại
  const leaves = wide ? Array.from({ length: Math.ceil(faces.length / 2) }, (_, i) => [faces[i * 2], faces[i * 2 + 1]]) : faces.map(f => [f, null]);
  const last = leaves.length - 1;
  const go = useCallback((step: number) => { pageSound(); setAt(i => Math.max(0, Math.min(last, i + step))); }, [last]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1); if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1); };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [go]);

  return (
    <div className="relative flex h-full flex-col bg-[radial-gradient(60rem_36rem_at_50%_38%,#0f6a5b,#062b27_72%)]"
      onPointerDown={e => { start.current = e.clientX; }} onPointerUp={e => { if (start.current !== null && Math.abs(e.clientX - start.current) > 45) go(e.clientX < start.current ? 1 : -1); start.current = null; }}>
      <div className="flex items-center gap-3 px-4 py-3"><p className="min-w-0 grow truncate"><b>{title}</b> <span className="text-white/70">đọc thử</span></p><button type="button" onClick={close} className="btn-icon hover:bg-white/10" aria-label="Đóng phần đọc thử" autoFocus><X /></button></div>
      <div className="grid min-h-0 grow place-items-center px-4 pb-2">
        <div className="flip-book relative" data-wide={wide} style={{ '--shift': wide && at === 0 ? '-25%' : '0%' } as CSSProperties}>
          {leaves.map(([a, b], i) => {
            const turned = i < at;
            const near = Math.abs(i - at) <= 1 || i === at - 2;
            return (
              <div key={i} className="flip-leaf" data-turned={turned} style={{ zIndex: turned ? i + 1 : leaves.length - i + 1, visibility: near ? 'visible' : 'hidden' }}>
                <div className="flip-face" data-cover={i === 0} inert={turned || i > at}>{near && a}</div>
                <div className="flip-face flip-back" inert={i !== at - 1}>{near && b}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-center gap-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button type="button" className="btn-icon border border-white/30 enabled:hover:border-star enabled:hover:text-star disabled:opacity-35" disabled={at === 0} onClick={() => go(-1)} aria-label="Lật về trước"><ArrowLeft size={20} /></button>
        <p className="w-28 text-center text-sm tabular-nums" aria-live="polite">{at === 0 ? 'Bìa trước' : at === last ? 'Hết phần thử' : `${at} / ${last - 1}`}</p>
        <button type="button" className="btn-icon bg-star text-night enabled:hover:bg-[#ffe45c] disabled:opacity-35" disabled={at === last} onClick={() => go(1)} aria-label="Lật trang sau"><ArrowRight size={20} /></button>
      </div>
    </div>
  );
}
