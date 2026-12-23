import Link from 'next/link';

export const metadata = { title: 'Không tìm thấy trang' };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-star p-6 text-center">
      <div><img src="/star.png" alt="" className="mx-auto h-28" /><h1 className="mt-6 text-4xl">Không tìm thấy trang này</h1><p className="mt-3">Trang có thể đã được đổi địa chỉ hoặc không còn nữa.</p>
        <p className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/sach" className="btn btn-dark">Xem sách</Link><Link href="/" className="btn border border-cocoa">Về trang chủ</Link></p></div>
    </main>
  );
}
