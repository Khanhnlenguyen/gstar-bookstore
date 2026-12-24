import type { Metadata } from 'next';
import { OfflineShelf } from '@/components/offline-shelf';

export const dynamic = 'force-static';
export const metadata: Metadata = { title: 'Mất kết nối', robots: { index: false } };

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(40rem_28rem_at_50%_35%,#14806f,#062b27_75%)] p-6 text-center text-white">
      <div className="w-full max-w-2xl"><img src="/star.png" alt="" className="mx-auto h-28 motion-safe:animate-bounce" /><h1 className="mt-6 text-4xl sm:text-5xl">Bạn đang ngoại tuyến</h1><p className="mt-3 text-white/85">Nhà sách sẽ tự mở lại khi có mạng. Giỏ hàng của bạn vẫn còn nguyên.</p><OfflineShelf /></div>
    </main>
  );
}
