'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Toast } from '@/lib/toast';

export function Toaster() {
  const [item, setItem] = useState<Toast | null>(null);

  useEffect(() => {
    const show = (event: Event) => setItem((event as CustomEvent<Toast>).detail);
    window.addEventListener('gstar-toast', show);
    return () => window.removeEventListener('gstar-toast', show);
  }, []);

  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(() => setItem(null), 5000);
    return () => clearTimeout(timer);
  }, [item]);

  return (
    <div role="status" aria-live="polite" style={{ viewTransitionName: 'loi-nhan' }} className="pointer-events-none fixed inset-x-4 bottom-[5.25rem] z-[60] md:bottom-6 md:inset-x-6 flex justify-center sm:justify-end">
      {item && (
        <div key={item.id ?? item.text} className={`pointer-events-auto animate-hien-len flex max-w-md items-center gap-3 rounded-2xl px-5 py-3.5 text-white shadow-2xl ${item.tone === 'ok' ? 'bg-night ring-1 ring-white/15' : 'bg-[#a30d3a]'}`}>
          <span>{item.text}</span>
          {item.link && <Link href={item.link.href} className="font-semibold whitespace-nowrap text-star underline" onClick={() => setItem(null)}>{item.link.label}</Link>}
          <button type="button" aria-label="Đóng thông báo" onClick={() => setItem(null)} className="-mr-1 p-1"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
