import Link from 'next/link';

export const metadata = { title: 'Không tìm thấy trang' };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(40rem_28rem_at_50%_35%,#14806f,#062b27_75%)] p-6 text-center text-white">
      <div><img src="/star.png" alt="" className="mx-auto h-32 motion-safe:animate-bounce" /><h1 className="mt-6 text-4xl sm:text-5xl">Không tìm thấy trang này</h1><p className="mt-3">Trang có thể đã được đổi địa chỉ hoặc không còn nữa.</p>
        <p className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/sach" className="btn btn-star">Xem sách</Link><Link href="/" className="btn btn-ghost">Về trang chủ</Link></p></div>
    </main>
  );
}
