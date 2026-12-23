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
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">
      {item && (
        <div className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-lg px-4 py-3 text-white shadow-xl ${item.tone === 'ok' ? 'bg-cocoa' : 'bg-berry-deep'}`}>
          <span>{item.text}</span>
          {item.link && <Link href={item.link.href} className="font-semibold whitespace-nowrap text-star underline" onClick={() => setItem(null)}>{item.link.label}</Link>}
          <button type="button" aria-label="Đóng thông báo" onClick={() => setItem(null)} className="-mr-1 p-1"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
