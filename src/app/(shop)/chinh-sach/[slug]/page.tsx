import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSettings } from '@/lib/settings';
import { money } from '@/lib/text';

type Section = [string, string[]];
type Policy = { title: string; sections: (s: { fee: string; free: string | null }) => Section[] };

const POLICIES: Record<string, Policy> = {
  'giao-hang': { title: 'Giao hàng và thanh toán', sections: s => [
    ['Phí giao hàng', [`Phí giao hàng là ${s.fee} cho mỗi đơn, áp dụng trên toàn quốc.`, ...(s.free ? [`Đơn có tiền sách từ ${s.free} được miễn phí giao hàng.`] : [])]],
    ['Xác nhận đơn', ['Sau khi đặt hàng, bạn nhận email có mã đơn và liên kết để theo dõi. Mỗi lần đơn đổi trạng thái, chúng tôi gửi thêm một email.']],
    ['Thanh toán', ['Bạn có thể trả tiền mặt khi nhận hàng hoặc chọn một cách trả trước đang hiện ở trang thanh toán.', 'Đơn trả qua VNPay hoặc MoMo được giữ trong 30 phút, đơn chuyển khoản được giữ trong 48 giờ. Quá hạn mà chưa thanh toán, đơn tự hủy và sách được trả về kho.', 'Website không nhận và không lưu số thẻ. Bạn nhập thông tin thẻ trên trang của cổng thanh toán.']],
  ] },
  'doi-tra': { title: 'Đổi trả và hoàn tiền', sections: () => [
    ['Hủy đơn', ['Bạn tự hủy được đơn khi đơn còn ở trạng thái chờ xác nhận. Sau đó, hãy liên hệ nhà sách.']],
    ['Đổi sách', ['Nếu sách bị lỗi in, rách hoặc giao nhầm, hãy gửi lời nhắn ở trang Liên hệ trong vòng 7 ngày, kèm mã đơn hàng.']],
    ['Hoàn tiền', ['Đơn đã thanh toán mà bị hủy sẽ chuyển sang trạng thái chờ hoàn tiền. Tiền được trả lại qua chính cách bạn đã thanh toán.']],
  ] },
  'bao-mat': { title: 'Bảo mật thông tin', sections: () => [
    ['Thông tin chúng tôi lưu', ['Họ tên, email, số điện thoại, địa chỉ nhận hàng, đơn hàng, đánh giá và lời nhắn bạn gửi.', 'Mật khẩu được băm trước khi lưu, không ai đọc lại được. Chúng tôi không lưu thông tin thẻ.']],
    ['Mục đích sử dụng', ['Để xử lý đơn hàng, gửi email về đơn hàng và tài khoản, trả lời lời nhắn của bạn.']],
    ['Chia sẻ thông tin', ['Khi bạn trả tiền trực tuyến, mã đơn và số tiền được gửi đến cổng thanh toán bạn chọn. Chúng tôi không bán thông tin cho bên khác.']],
    ['Cookie', ['Website dùng một cookie để giữ bạn đăng nhập. Giỏ hàng nằm trong trình duyệt của bạn. Website không có cookie quảng cáo hay theo dõi.']],
    ['Quyền của bạn', ['Bạn sửa được hồ sơ và địa chỉ trong trang tài khoản. Để xóa tài khoản, hãy gửi yêu cầu ở trang Liên hệ bằng email đã đăng ký.']],
  ] },
  'dieu-khoan': { title: 'Điều khoản sử dụng', sections: () => [
    ['Về website', ['G-STAR Bookstore là dự án học tập cá nhân. Đơn hàng trên website dùng để minh họa và không được giao thật. Vui lòng không chuyển tiền thật.']],
    ['Tài khoản', ['Bạn chịu trách nhiệm giữ bí mật mật khẩu. Tài khoản bị khóa khi có hành vi phá hoại hoặc đặt đơn ảo hàng loạt.']],
    ['Đánh giá', ['Chỉ người đã nhận sách mới viết được đánh giá. Nhà sách ẩn các đánh giá có lời lẽ xúc phạm hoặc quảng cáo.']],
    ['Bản quyền', ['Ảnh bìa và phần giới thiệu sách thuộc về tác giả và nhà xuất bản, được dùng ở đây cho mục đích học tập.']],
  ] },
};

type Props = { params: Promise<{ slug: string }> };
const find = async (props: Props) => { const { slug } = await props.params; return Object.hasOwn(POLICIES, slug) ? POLICIES[slug]! : notFound(); };
export async function generateMetadata(props: Props): Promise<Metadata> { return { title: (await find(props)).title }; }

export default async function PolicyPage(props: Props) {
  const policy = await find(props);
  const { shippingFee, freeShippingFrom } = await getSettings();
  return (
    <article className="wrap max-w-3xl pt-10">
      <h1 className="text-3xl sm:text-4xl">{policy.title}</h1>
      {policy.sections({ fee: money(shippingFee), free: freeShippingFrom > 0 ? money(freeShippingFrom) : null }).map(([title, lines]) => (
        <section key={title} className="mt-8"><h2 className="text-xl">{title}</h2>{lines.map(l => <p key={l} className="mt-2 leading-relaxed">{l}</p>)}</section>
      ))}
    </article>
  );
}
