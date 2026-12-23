import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSettings } from '@/lib/settings';
import { NavLink } from '@/components/shell-bits';
import { FLASH_PER_ORDER } from '@/lib/pricing';
import { aiConfig, ghnConfig, mailConfig } from '@/lib/env';
import { RETURN_DAYS } from '@/lib/order-status';
import { money } from '@/lib/text';
import { REVIEW_STARS, REWARDS, TIERS } from '@/lib/tiers';

type Section = [string, string[]];
type Policy = { title: string; sections: (s: { fee: string; free: string | null; gift: string; ghn: boolean; mail: boolean; ai: boolean }) => Section[] };

const POLICIES: Record<string, Policy> = {
  'giao-hang': { title: 'Giao hàng và thanh toán', sections: s => [
    ['Phí giao hàng', [s.ghn ? `Phí do Giao Hàng Nhanh báo theo địa chỉ và cân nặng, hiện ở bước thanh toán. Khi chưa lấy được phí, mức chung là ${s.fee} mỗi đơn.` : `Phí giao hàng là ${s.fee} cho mỗi đơn, áp dụng trên toàn quốc.`, ...(s.free ? [`Đơn có tiền sách từ ${s.free} được miễn phí giao hàng.`] : [])]],
    ['Xác nhận đơn', [s.mail ? 'Sau khi đặt hàng, bạn nhận email có mã đơn và liên kết để theo dõi. Mỗi lần đơn đổi trạng thái, chúng tôi gửi thêm một email.' : 'Sau khi đặt hàng, bạn thấy mã đơn trên màn hình. Dùng mã này cùng email đã nhập để theo dõi đơn ở trang Tra cứu.', 'Khi sách được gửi đi, trang đơn hàng hiện mã vận đơn và chặng đường của gói hàng.']],
    ['Sách đặt trước', ['Sách chưa phát hành được bán ở dạng đặt trước và có ghi ngày phát hành. Đơn có sách đặt trước được giao cả đơn sau ngày đó.']],
    ['Thanh toán', ['Bạn có thể trả tiền mặt khi nhận hàng hoặc chọn một cách trả trước đang hiện ở trang thanh toán.', 'Đơn trả qua VNPay hoặc MoMo được giữ trong 30 phút, đơn chuyển khoản được giữ trong 48 giờ. Quá hạn mà chưa thanh toán, đơn tự hủy và sách được trả về kho.', 'Website không nhận và không lưu số thẻ. Bạn nhập thông tin thẻ trên trang của cổng thanh toán.']],
    ['Gói quà', [`Phí gói quà là ${s.gift} cho mỗi đơn, gồm giấy gói, nơ và thiệp in lời nhắn của bạn (tối đa 300 ký tự).`]],
  ] },
  'sao-thuong': { title: 'Sao thưởng và flash sale', sections: () => [
    ['Nhận sao', [`Sao được cộng khi đơn hàng giao xong, tính trên tiền sách sau khi trừ mã giảm giá. Mỗi cuốn bạn đánh giá được thêm ${REVIEW_STARS} sao.`, 'Điểm danh mỗi ngày cũng được sao. Đủ 7 ngày liên tiếp, chuỗi bắt đầu lại từ ngày 1.']],
    ['Hạng thành viên', TIERS.map(t => `${t.name}: ${t.from ? `từ ${money(t.from)} tiền sách trong 12 tháng gần nhất` : 'khi tạo tài khoản'}. ${t.perk}.`)],
    ['Đổi quà', [...REWARDS.map(r => `${r.stars} sao đổi được mã “${r.label}”, cho đơn từ ${money(r.minOrder)}.`), 'Mã đổi bằng sao chỉ dùng được cho tài khoản đã đổi, một lần, trong 30 ngày. Sao không quy đổi thành tiền mặt.']],
    ['Flash sale', [`Mỗi cuốn trong flash sale có số suất giới hạn, mỗi đơn mua tối đa ${FLASH_PER_ORDER} cuốn cùng loại theo giá flash. Vượt số đó hoặc hết suất thì cả dòng sách tính giá thường.`]],
  ] },
  'doi-tra': { title: 'Đổi trả và hoàn tiền', sections: () => [
    ['Hủy đơn', ['Bạn tự hủy được đơn khi đơn còn ở trạng thái chờ xác nhận. Sau đó, hãy liên hệ nhà sách.']],
    ['Gửi yêu cầu', [`Trong ${RETURN_DAYS} ngày kể từ khi nhận sách, hãy mở đơn hàng và bấm “Đổi trả”. Bạn chọn sách, lý do, gửi ảnh chụp và chọn hoàn tiền hoặc đổi cuốn khác.`, 'Sách trả vì đổi ý cần còn nguyên, chưa viết vẽ. Sách lỗi in, hỏng hoặc giao nhầm cần có ít nhất một ảnh.']],
    ['Xử lý yêu cầu', ['Nhà sách trả lời ngay trên trang đơn hàng. Khi yêu cầu được đồng ý, bạn gửi sách về theo hướng dẫn, nhà sách nhận lại sách rồi hoàn tiền hoặc gửi cuốn khác.']],
    ['Số tiền được hoàn', ['Tiền hoàn là số bạn đã trả cho cuốn sách, sau khi trừ phần giảm giá của combo và mã giảm giá. Nếu lỗi thuộc về nhà sách và bạn trả cả đơn, phí giao hàng cũng được hoàn. Sao đã cộng cho phần tiền này được trừ lại.']],
    ['Hoàn tiền', ['Đơn đã thanh toán mà bị hủy sẽ chuyển sang trạng thái chờ hoàn tiền. Tiền được trả lại qua chính cách bạn đã thanh toán.']],
  ] },
  'bao-mat': { title: 'Bảo mật thông tin', sections: s => [
    ['Thông tin chúng tôi lưu', ['Họ tên, email, số điện thoại, địa chỉ nhận hàng, đơn hàng, đánh giá, câu hỏi, ảnh và lời nhắn bạn gửi. Khi bạn đăng nhập, website lưu thêm những cuốn sách bạn đã xem để gợi ý.', 'Tài khoản nhận tiền hoàn bạn nhập khi đổi trả được xóa ngay khi yêu cầu kết thúc. Ảnh đổi trả chỉ bạn và nhà sách xem được.', 'Mật khẩu được băm trước khi lưu, không ai đọc lại được. Chúng tôi không lưu thông tin thẻ.']],
    ['Mục đích sử dụng', ['Để xử lý đơn hàng, gửi email về đơn hàng và tài khoản, trả lời lời nhắn của bạn.']],
    ['Chia sẻ thông tin', ['Khi bạn trả tiền trực tuyến, mã đơn và số tiền được gửi đến cổng thanh toán bạn chọn.', 'Khi đơn được giao, đơn vị vận chuyển nhận tên, số điện thoại và địa chỉ người nhận.', ...(s.ai ? ['Câu hỏi bạn gửi cho trợ lý Sao Nhỏ được chuyển đến dịch vụ AI để soạn câu trả lời.'] : []), 'Chúng tôi không bán thông tin cho bên khác.']],
    ['Cookie', ['Website dùng một cookie để giữ bạn đăng nhập. Giỏ hàng nằm trong trình duyệt của bạn. Khi bạn đăng nhập, giỏ hàng được lưu thêm vào tài khoản để dùng trên thiết bị khác. Website không có cookie quảng cáo hay theo dõi.', 'Lượt xem trang được đếm bằng một mã băm đổi mỗi ngày, không lưu địa chỉ mạng. Nếu trình duyệt bật “Không theo dõi”, lượt xem của bạn không được đếm.']],
    ['Quyền của bạn', ['Email ưu đãi chỉ gửi khi bạn đồng ý, và tắt được ở trang Hồ sơ.', 'Bạn sửa được hồ sơ và địa chỉ trong trang tài khoản. Để xóa tài khoản, hãy gửi yêu cầu ở trang Liên hệ bằng email đã đăng ký.']],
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
  const { shippingFee, freeShippingFrom, giftFee } = await getSettings();
  return (
    <div className="wrap grid gap-8 pt-12 lg:grid-cols-[16rem_1fr] lg:gap-16">
      <nav aria-label="Chính sách" className="no-bar flex gap-1 overflow-x-auto lg:sticky lg:top-24 lg:flex-col lg:self-start">{Object.entries(POLICIES).map(([slug, p]) => <NavLink key={slug} href={`/chinh-sach/${slug}`} className="rounded-full px-4 py-2.5 font-medium whitespace-nowrap transition-colors hover:bg-mist aria-[current]:bg-night aria-[current]:text-white dark:aria-[current]:bg-star dark:aria-[current]:text-night">{p.title}</NavLink>)}</nav>
      <article className="max-w-3xl">
      <h1 className="text-4xl sm:text-5xl">{policy.title}</h1>
      {policy.sections({ fee: money(shippingFee), free: freeShippingFrom > 0 ? money(freeShippingFrom) : null, gift: money(giftFee), ghn: Boolean(ghnConfig()), mail: Boolean(mailConfig()), ai: Boolean(aiConfig()) }).map(([title, lines]) => (
        <section key={title} className="mt-9"><h2 className="text-2xl">{title}</h2>{lines.map(l => <p key={l} className="mt-2 leading-relaxed">{l}</p>)}</section>
      ))}
      </article>
    </div>
  );
}
