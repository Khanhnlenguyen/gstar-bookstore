'use client';

import { useEffect, useRef, useState } from 'react';
import { forYouAction } from '@/actions/shop';
import type { BookCardData } from '@/lib/queries';
import { BookGrid } from './book-card';
import { readSeen } from './recent';

/** Gợi ý riêng theo sách đã mua, đã thích và đã xem. Chỉ tính khi khách cuộn gần tới. */
export function ForYou({ saved }: { saved: number[] }) {
  const [state, setState] = useState<{ books: BookCardData[]; because: string | null }>();
  const mark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      watch.disconnect();
      forYouAction(readSeen()).then(result => { if (alive) setState(result); }).catch(() => {});
    }, { rootMargin: '700px' });
    if (mark.current) watch.observe(mark.current);
    return () => { alive = false; watch.disconnect(); };
  }, []);
  return (
    <div ref={mark}>
      {state && state.books.length >= 3 && (
        <section className="wrap animate-hien-len mt-24">
          <h2 className="text-3xl sm:text-4xl">Dành cho bạn</h2>
          {state.because && <p className="mt-2 mb-8 text-ink-soft">Vì bạn quan tâm đến “{state.because}”</p>}
          <BookGrid books={state.books} saved={saved} />
        </section>
      )}
    </div>
  );
}
