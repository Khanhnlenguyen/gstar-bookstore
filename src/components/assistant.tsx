'use client';

import { SendHorizontal, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { askAssistant } from '@/actions/shop';
import type { ChatReply } from '@/lib/assistant';
import { smallCover } from '@/lib/cover';
import { isPreorder } from '@/lib/pricing';
import { AddButton } from './book-bits';
import { Price } from './book-card';

type Turn = { role: 'user' | 'assistant'; text: string; books?: ChatReply['books']; links?: ChatReply['links']; hints?: string[] };
const HELLO: Turn = { role: 'assistant', text: 'Chào bạn, mình là Sao Nhỏ. Mình tìm sách theo ý bạn, xem tình trạng đơn hàng và trả lời về giao hàng, đổi trả.', hints: ['Sách dưới 50.000₫', 'Manga cho người mới', 'Đơn của tôi đang ở đâu?', 'Đổi trả thế nào?'] };
const KEY = 'gstar-tro-ly';

/** Sao Nhỏ: ngôi sao tròn trịa, biết chớp mắt và vẫy tay. Suy nghĩ thì xoay nhẹ. */
export function Mascot({ thinking, className = '' }: { thinking?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`${thinking ? 'animate-sao-nghi' : ''} ${className}`}>
      <path d="M50 8c4 0 6 3 8 7l7 15c1 2 2 3 5 3l16 2c8 1 11 8 5 13L79 60c-2 2-2 3-2 6l3 16c1 8-5 12-12 8l-14-8c-3-1-5-1-8 0l-14 8c-7 4-13 0-12-8l3-16c0-3 0-4-2-6L9 48c-6-5-3-12 5-13l16-2c3 0 4-1 5-3l7-15c2-4 4-7 8-7z" fill="#ffd91f" stroke="#e0b400" strokeWidth="2" />
      <g className="animate-chop-mat" style={{ transformOrigin: '50px 50px' }}><circle cx="38" cy="50" r="5.4" fill="#062b27" /><circle cx="62" cy="50" r="5.4" fill="#062b27" /><circle cx="40" cy="48" r="1.8" fill="#fff" /><circle cx="64" cy="48" r="1.8" fill="#fff" /></g>
      <path d="M42 60q8 8 16 0" fill="none" stroke="#062b27" strokeWidth="3.4" strokeLinecap="round" /><circle cx="29" cy="59" r="4.5" fill="#ff9db4" opacity=".8" /><circle cx="71" cy="59" r="4.5" fill="#ff9db4" opacity=".8" />
    </svg>
  );
}

export function Assistant({ smart }: { smart: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([HELLO]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const corner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Lời mời chỉ hiện một lần cho mỗi khách
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = setTimeout(() => {
      try {
        const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
        if (Array.isArray(saved) && saved.length) setTurns(saved as Turn[]);
        if (!localStorage.getItem(`${KEY}-moi`) && window.matchMedia('(min-width: 48rem)').matches) timer = setTimeout(() => { setHint(true); try { localStorage.setItem(`${KEY}-moi`, '1'); } catch { /* bỏ qua */ } }, 9000);
      } catch { /* trình duyệt chặn lưu trữ */ }
    }, 0);
    return () => { clearTimeout(load); clearTimeout(timer); };
  }, []);
  useEffect(() => {
    // Trên điện thoại, Sao Nhỏ nhường chỗ cho hai nút đầu trang chủ và cho ô đoán sách
    const check = () => { if (corner.current) corner.current.dataset.on = String(path === '/' ? window.scrollY > 160 : path !== '/doan-sach'); };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [path, open]);
  useEffect(() => { if (hint) { const timer = setTimeout(() => setHint(false), 9000); return () => clearTimeout(timer); } }, [hint]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [turns, busy, open]);
  useEffect(() => { if (open && window.matchMedia('(pointer: fine)').matches) input.current?.focus(); }, [open]);

  async function ask(question: string) {
    const q = question.trim().slice(0, 500);
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: 'user', text: q }];
    setTurns(next); setText(''); setBusy(true);
    const { reply, error } = await askAssistant(next.slice(-9).map(t => ({ role: t.role, text: t.text.slice(0, 1000) }))).catch(() => ({ reply: undefined, error: 'Mình chưa kết nối được. Bạn kiểm tra mạng rồi hỏi lại nhé.' }));
    const all: Turn[] = [...next, reply ? { role: 'assistant', ...reply } : { role: 'assistant', text: error ?? 'Mình gặp trục trặc nhỏ. Bạn thử lại nhé.' }];
    setTurns(all); setBusy(false);
    try { sessionStorage.setItem(KEY, JSON.stringify(all.slice(-16))); } catch { /* bỏ qua */ }
  }
  const close = () => { setOpen(false); opener.current?.focus(); };
  if (path === '/thanh-toan') return null;

  return (
    <div className="no-print">
      {!open && (
        <div ref={corner} data-on={path !== '/' && path !== '/doan-sach'} className="fixed right-4 bottom-20 z-30 flex items-center gap-3 transition duration-300 max-md:data-[on=false]:invisible max-md:data-[on=false]:translate-y-6 max-md:data-[on=false]:opacity-0 md:bottom-6">
          {hint && <p className="animate-hien-len rounded-3xl rounded-br-md bg-card px-4 py-3 text-sm font-medium shadow-2xl ring-1 ring-line">Cần tìm sách? Hỏi mình nhé!</p>}
          <button ref={opener} type="button" onClick={() => { setOpen(true); setHint(false); }} aria-label="Hỏi trợ lý sách Sao Nhỏ" className="group grid size-14 place-items-center rounded-full bg-night md:size-16 shadow-xl ring-2 ring-star transition-transform duration-300 hover:scale-110"><Mascot className="size-10 transition-transform duration-500 md:size-12 group-hover:rotate-[18deg]" /></button>
        </div>
      )}
      {open && (
        <section role="dialog" aria-label="Trợ lý sách Sao Nhỏ" onKeyDown={e => { if (e.key === 'Escape') close(); }}
          className="animate-hien-len fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-3xl bg-page shadow-2xl ring-1 ring-line sm:inset-x-auto sm:right-5 sm:bottom-5 sm:h-[38rem] sm:max-h-[calc(100dvh-2.5rem)] sm:w-96 sm:rounded-3xl">
          <header className="flex items-center gap-3 bg-night px-4 py-3 text-white"><Mascot thinking={busy} className="size-11" /><div className="grow"><h2 className="text-lg leading-tight">Sao Nhỏ</h2><p className="text-xs text-white/75">{busy ? 'Đang tìm trong kho sách' : 'Trợ lý sách tự động'}</p></div>
            {turns.length > 1 && <button type="button" onClick={() => { setTurns([HELLO]); try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ } }} className="btn-icon hover:bg-white/10" aria-label="Xóa cuộc trò chuyện"><Trash2 size={18} /></button>}
            <button type="button" onClick={close} className="btn-icon hover:bg-white/10" aria-label="Đóng trợ lý"><X size={21} /></button></header>
          <div ref={list} className="relative grow space-y-4 overflow-y-auto px-4 py-5" role="log" aria-live="polite" tabIndex={0} aria-label="Nội dung trò chuyện">
            {turns.map((t, i) => (
              <div key={i} className={`animate-hien-len flex flex-col gap-2.5 ${t.role === 'user' ? 'items-end' : 'items-start'}`}>
                <p className={`max-w-[88%] rounded-3xl px-4 py-2.5 text-[0.95rem] leading-relaxed break-words whitespace-pre-line ${t.role === 'user' ? 'rounded-br-md bg-emerald text-white' : 'rounded-bl-md bg-mist'}`}>{t.text}</p>
                {t.books?.map(b => (
                  <article key={b.id} data-book={b.id} className="flex w-full gap-3 rounded-2xl border border-line bg-card p-3"><Link href={`/sach/${b.slug}`} onClick={() => { if (window.innerWidth < 640) setOpen(false); }} className="cover h-24 w-16 shrink-0" tabIndex={-1} aria-hidden><img src={smallCover(b.image)} alt="" className="size-full object-cover" /></Link>
                    <div className="min-w-0 grow"><h3 className="line-clamp-2 font-sans text-sm leading-snug font-semibold tracking-normal"><Link href={`/sach/${b.slug}`} className="hover:text-ruby">{b.title}</Link></h3><p className="truncate text-xs text-ink-soft">{b.author}</p><Price book={b} /><AddButton id={b.id} stock={b.stock} title={b.title} preorder={isPreorder(b.releaseAt)} className="mt-1.5" /></div></article>
                ))}
                {Boolean(t.links?.length) && <p className="flex flex-wrap gap-2">{t.links!.map(l => <Link key={l.href} href={l.href} onClick={() => { if (window.innerWidth < 640) setOpen(false); }} className="btn btn-small btn-line">{l.label}</Link>)}</p>}
                {i === turns.length - 1 && !busy && Boolean(t.hints?.length) && <ul className="flex flex-wrap gap-2">{t.hints!.map(h => <li key={h}><button type="button" onClick={() => void ask(h)} className="rounded-full border border-emerald/40 px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-star hover:bg-star hover:text-night dark:border-star/50">{h}</button></li>)}</ul>}
              </div>
            ))}
            {busy && <p className="flex w-fit gap-1.5 rounded-3xl rounded-bl-md bg-mist px-4 py-4"><span className="sr-only">Sao Nhỏ đang trả lời</span>{[0, 1, 2].map(i => <span key={i} aria-hidden className="animate-lap-lanh size-2 rounded-full bg-ink-soft" style={{ animationDuration: '1s', animationDelay: `${i * .18}s` }} />)}</p>}
          </div>
          <form onSubmit={e => { e.preventDefault(); void ask(text); }} className="border-t border-line px-3 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
            <div className="flex gap-2"><label htmlFor="hoi-sao-nho" className="sr-only">Câu hỏi cho Sao Nhỏ</label><input ref={input} id="hoi-sao-nho" value={text} onChange={e => setText(e.target.value)} maxLength={500} autoComplete="off" placeholder="Bạn muốn tìm sách gì?" className="input" /><button type="submit" disabled={!text.trim() || busy} aria-label="Gửi" className="btn-icon size-12 bg-ruby text-white hover:bg-ruby-deep disabled:opacity-40"><SendHorizontal size={19} /></button></div>
            <p className="mt-2 text-center text-xs text-ink-soft">{smart ? 'Câu hỏi được gửi tới dịch vụ AI. ' : ''}Đừng gửi mật khẩu hay số thẻ. Sao Nhỏ có thể nhầm.</p>
          </form>
        </section>
      )}
    </div>
  );
}
