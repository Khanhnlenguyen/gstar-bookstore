import Link from 'next/link';
import type { CSSProperties } from 'react';

export const metadata = { title: 'Không tìm thấy trang' };

const SPINES = [['#d4144f', 88], ['#1c8f78', 76], ['#ffd91f', 94], ['#2a5a8c', 82], ['#ff8a4c', 90], ['#5a3d7a', 74], ['#4fbf8f', 92], ['#8f0a35', 80]] as const;
/** Kệ sách thiếu đúng một cuốn, cuốn đó đang ngả ra ngoài */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(40rem_28rem_at_50%_35%,#14806f,#062b27_75%)] p-6 text-center text-white">
      <div className="w-full max-w-xl">
        <div aria-hidden className="mx-auto max-w-md"><div className="flex h-44 items-end justify-center gap-1">{SPINES.map(([tone, height], i) => <span key={tone} className={`w-[clamp(1.25rem,7.4vw,2rem)] rounded-[3px] sm:w-10 ${i === 4 ? 'mr-7 ml-4 sm:mr-8 sm:ml-5 origin-bottom-left rotate-[24deg]' : ''}`} style={{ height: `${height}%`, background: `linear-gradient(90deg,rgb(0 0 0/.32),transparent 30%,rgb(255 255 255/.2) 45%,transparent 62%,rgb(0 0 0/.28)),${tone}` } as CSSProperties} />)}</div><div className="wall-board" /></div>
        <h1 className="mt-12 text-4xl sm:text-5xl">Chỗ này trên kệ đang trống</h1><p className="mt-3 text-lg text-white/85">Không tìm thấy trang bạn cần. Trang có thể đã được đổi địa chỉ hoặc không còn nữa.</p>
        <p className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/sach" className="btn btn-star">Xem sách</Link><Link href="/tuong-sach" className="btn btn-ghost">Dạo tường sách</Link><Link href="/" className="btn btn-ghost">Về trang chủ</Link></p>
      </div>
    </main>
  );
}
