import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Giới thiệu' };

export default function AboutPage() {
  return (
    <div className="wrap grid max-w-5xl items-start gap-10 pt-10 md:grid-cols-[18rem_1fr]">
      <img src="/tac-gia.webp" alt="Nguyễn Lê Nguyên Khánh" width={480} height={480} className="w-full max-w-72 border-b-8 border-star" />
      <div className="max-w-[65ch] space-y-4 leading-relaxed">
        <h1 className="text-3xl sm:text-4xl">Về G-STAR Bookstore</h1>
        <p>G-STAR Bookstore là dự án cá nhân của <b>Nguyễn Lê Nguyên Khánh</b>, sinh viên Trường Đại học Công nghiệp TP. Hồ Chí Minh. Dự án bắt đầu từ môn Hệ thống và Công nghệ Web, sau đó được xây dựng lại thành một cửa hàng trực tuyến đầy đủ.</p>
        <p>Website có danh mục sách, tìm kiếm không cần gõ dấu, giỏ hàng, mã giảm giá, nhiều cách thanh toán, email tự động, đánh giá của người mua và trang quản trị cho nhà sách.</p>
        <p>Đây là sản phẩm học tập nên nhà sách không giao hàng thật. Nếu bạn muốn góp ý, hãy <Link href="/lien-he" className="link">gửi lời nhắn</Link>. Mã nguồn nằm tại <a href="https://github.com/Khanhnlenguyen/gstar-bookstore" className="link">GitHub</a>.</p>
      </div>
    </div>
  );
}
