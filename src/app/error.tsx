'use client';

import { useEffect } from 'react';
import { report } from '@/components/track';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { report(error); }, [error]);
  return (
    <main className="grid min-h-[70dvh] place-items-center p-6 text-center">
      <div><img src="/star.png" alt="" className="mx-auto mb-6 h-24 grayscale" /><h1 className="text-4xl">Chưa tải được trang</h1><p className="mt-3 max-w-md text-ink-soft">Máy chủ hoặc cơ sở dữ liệu đang gặp sự cố. Hãy thử lại sau ít phút.</p><button type="button" className="btn btn-primary mt-6" onClick={reset}>Thử lại</button></div>
    </main>
  );
}
