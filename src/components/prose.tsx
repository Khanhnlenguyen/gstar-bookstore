import type { ReactNode } from 'react';

/** Vẽ văn bản thường thành đoạn, tiêu đề và danh sách. Không nhận HTML nên không thể chèn mã độc. */
export function Prose({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  text.split(/\n{2,}/).forEach((block, i) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return;
    if (lines[0]!.startsWith('## ')) {
      blocks.push(<h2 key={`h${i}`} className="pt-4 text-2xl sm:text-3xl">{lines.shift()!.slice(3)}</h2>);
      if (!lines.length) return;
    }
    if (lines.every(l => l.startsWith('- '))) blocks.push(<ul key={i} className="space-y-2">{lines.map((l, k) => <li key={k} className="flex gap-3"><svg viewBox="0 0 20 20" aria-hidden className="mt-2 size-3.5 shrink-0 fill-[#d4144f]"><path d="M10 0Q10 10 20 10 10 10 10 20 10 10 0 10 10 10 10 0Z" /></svg>{l.slice(2)}</li>)}</ul>);
    else blocks.push(<p key={i} className="whitespace-pre-line">{lines.join('\n')}</p>);
  });
  return <div className="space-y-5 text-[1.12rem] leading-[1.8]">{blocks}</div>;
}
