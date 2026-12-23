'use client';

import { useEffect, useState } from 'react';
import { cartBooks } from '@/actions/shop';
import type { BookCardData } from '@/lib/queries';
import { BookGrid } from './book-card';
import { trackBook } from './track';

const KEY = 'gstar-da-xem';
export const readSeen = (): number[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x)).slice(0, 12) : []; } catch { return []; } };

/** Sách khách đã mở gần đây, chỉ lưu trên máy của khách */
export function RecentBooks({ current }: { current?: number }) {
  const [books, setBooks] = useState<BookCardData[]>([]);
  useEffect(() => {
    const seen = readSeen();
    if (current) trackBook(current);
    if (current) { try { localStorage.setItem(KEY, JSON.stringify([current, ...seen.filter(i => i !== current)].slice(0, 12))); } catch { /* bỏ qua */ } }
    const wanted = seen.filter(i => i !== current).slice(0, 5);
    if (!wanted.length) return;
    let alive = true;
    cartBooks(wanted).then(found => { if (alive) setBooks(wanted.flatMap(id => found.find(b => b.id === id) ?? [])); }).catch(() => {});
    return () => { alive = false; };
  }, [current]);
  if (!books.length) return null;
  return <section className="wrap mt-20"><h2 className="mb-8 text-3xl sm:text-4xl">Bạn vừa xem</h2><BookGrid books={books} /></section>;
}
