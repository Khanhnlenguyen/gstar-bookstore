'use client';

import { useId, useRef, useState, type ReactNode } from 'react';

/** Các thẻ chuyển nhanh, vạch chân trượt theo thẻ đang chọn. Dùng được bằng phím mũi tên. */
export function Tabs({ tabs, title }: { title: string; tabs: { label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const move = (step: number) => {
    const next = (active + step + tabs.length) % tabs.length;
    setActive(next);
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        <div ref={list} role="tablist" aria-label={title} className="flex max-w-full gap-1 rounded-full bg-mist p-1 max-xs:w-full" onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
          {tabs.map((t, i) => (
            <button key={t.label} type="button" role="tab" id={`${id}-${i}`} aria-selected={i === active} aria-controls={`${id}-noi-dung`} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
              className={`rounded-full px-4 py-2 text-[0.95rem] max-xs:grow max-xs:px-2 max-xs:text-sm font-semibold whitespace-nowrap transition duration-300 ${i === active ? 'bg-night text-white shadow-md dark:bg-star dark:text-night' : 'text-ink-soft hover:text-ink'}`}>{t.label}</button>
          ))}
        </div>
      </div>
      <div key={active} id={`${id}-noi-dung`} role="tabpanel" aria-labelledby={`${id}-${active}`} className="animate-hien-len">{tabs[active]?.content}</div>
    </div>
  );
}
