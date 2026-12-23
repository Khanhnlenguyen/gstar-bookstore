'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const quiet = () => navigator.doNotTrack === '1' || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
const send = (data: object) => { try { navigator.sendBeacon('/api/dem', JSON.stringify(data)); } catch { /* đếm hụt cũng không sao */ } };

/** Đếm lượt xem trang, không dùng cookie. Người bật “Không theo dõi” thì không đếm. */
export function TrackPage() {
  const path = usePathname();
  useEffect(() => { if (!quiet()) send({ path }); }, [path]);
  return null;
}

export function TrackSearch({ q, total }: { q: string; total: number }) {
  useEffect(() => { const timer = setTimeout(() => { if (!quiet()) send({ q, total }); }, 1200); return () => clearTimeout(timer); }, [q, total]);
  return null;
}

export const trackBook = (book: number) => send({ book });

let told = 0;
export function report(error: unknown) {
  if (told++ > 4) return;
  const cause = error instanceof Error ? error : new Error(String(error));
  void fetch('/api/loi', { method: 'POST', keepalive: true, body: JSON.stringify({ message: cause.message, stack: cause.stack, path: window.location.pathname }) }).catch(() => {});
}

/** Báo lỗi JavaScript về trang quản trị. Lỗi từ tiện ích trình duyệt thì bỏ qua. */
export function ErrorCatcher() {
  useEffect(() => {
    const mine = (error: unknown) => !(error instanceof Error && error.stack && !error.stack.includes(window.location.origin));
    const onError = (e: ErrorEvent) => { if (e.filename.startsWith(window.location.origin) && mine(e.error)) report(e.error ?? e.message); };
    const onReject = (e: PromiseRejectionEvent) => { if (e.reason instanceof Error && mine(e.reason)) report(e.reason); };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onReject);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
  }, []);
  return null;
}
