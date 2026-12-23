'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const SHORT = 340;

/** Thu gọn phần chữ dài. Nội dung luôn nằm trong trang nên máy tìm kiếm vẫn đọc được. */
export function Expand({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setFull(Math.ceil(entry!.contentRect.height)));
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const long = full > SHORT + 120;
  return (
    <>
      <div className={`overflow-hidden transition-[max-height] duration-500 ease-out-soft ${long && !open ? '[mask-image:linear-gradient(#000_70%,transparent)]' : ''}`} style={{ maxHeight: long ? (open ? full : SHORT) : undefined }}><div ref={box}>{children}</div></div>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="link mt-3 inline-flex items-center gap-1.5">{open ? 'Thu gọn' : 'Đọc tiếp phần giới thiệu'}<ChevronDown size={18} aria-hidden className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} /></button>}
    </>
  );
}
