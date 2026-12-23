<div align="center">

<img src="public/logo.png" alt="G-STAR Bookstore" width="240">

# G-STAR Bookstore

**Nhà sách trực tuyến với kệ sách ba chiều, flash sale, sao thưởng, gói quà, thanh toán và trang quản trị**

Dự án cá nhân · Môn *Hệ thống và Công nghệ Web* · DHCNTT19A
Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

[Tính năng](#tính-năng) ·
[Giao diện](#giao-diện) ·
[Chạy trên máy](#chạy-trên-máy) ·
[Đưa lên Vercel](#đưa-lên-vercel) ·
[Thanh toán và email](#bật-thanh-toán-và-email) ·
[Kiến trúc](#kiến-trúc) ·
[Bảo mật](#bảo-mật) ·
[Kiểm thử](#kiểm-thử)

### [gstar-bookstore.vercel.app](https://gstar-bookstore.vercel.app)

<img src="docs/screenshots/trang-chu.webp" alt="Trang chủ G-STAR Bookstore" width="100%">

</div>

> Đây là sản phẩm học tập, không kinh doanh và không giao hàng thật. Ảnh bìa và nội dung giới thiệu sách thuộc về tác giả và nhà xuất bản.

## Tính năng

### Khách hàng

| Nhóm | Chi tiết |
|---|---|
| **Tìm sách** | Gõ không dấu vẫn tìm được, có gợi ý và lịch sử tìm. Lọc theo thể loại, giá, còn hàng. Sáu cách sắp xếp. Xem theo tác giả, theo bộ sưu tập |
| **Tìm sách hợp bạn** | Trả lời ba câu hỏi, nhà sách rút ra ba cuốn |
| **Xem sách** | Kéo để xoay cuốn sách ba chiều, xem gáy, ước lượng thời gian đọc, sách mua kèm, sách vừa xem |
| **Flash sale** | Đồng hồ đếm ngược, số suất có hạn, mỗi đơn tối đa 3 cuốn cùng loại. Hết suất thì tự về giá thường |
| **Giỏ hàng** | Ngăn kéo giỏ hàng, tự đối chiếu giá và tồn kho. Đăng nhập thì giỏ giống nhau trên mọi thiết bị |
| **Đặt hàng** | Không cần tài khoản. Gói quà kèm thiệp in lời nhắn, xem trước tấm thiệp khi đang gõ |
| **Thanh toán** | VNPay, ví MoMo, chuyển khoản VietQR, trả tiền khi nhận hàng. Thanh toán lại được khi lần trước không thành công |
| **Mã giảm giá** | Giảm tiền, giảm phần trăm, giảm phí giao hàng. Có điều kiện, số lượt và ngày hết hạn |
| **Sao thưởng** | Tích sao khi mua, khi đánh giá, khi điểm danh. Ba hạng thành viên, đổi sao lấy mã giảm giá riêng |
| **Đơn hàng** | Thanh tiến trình, nhật ký, tự hủy đơn, mua lại, in phiếu, tra cứu bằng mã đơn và email |
| **Tài khoản** | Thông báo, xác thực email, quên mật khẩu, sổ địa chỉ, sách yêu thích, báo khi sách có hàng trở lại |
| **Đánh giá** | Chỉ người đã nhận sách mới viết được. Lọc theo số sao, bình chọn đánh giá hữu ích |
| **Góc đọc sách** | Bài viết của nhà sách kèm sách liên quan |

### Quản trị viên

| Nhóm | Chi tiết |
|---|---|
| **Tổng quan** | Doanh thu 30 ngày, đơn cần xử lý, sách bán chạy, sách sắp hết |
| **Đơn hàng** | Lọc, tìm kiếm, chuyển trạng thái đúng trình tự, xác nhận chuyển khoản, hoàn tiền, xem lời nhắn quà, xuất CSV |
| **Hàng hóa** | Thêm, sửa, ngừng bán sách, tải ảnh bìa, quản lý thể loại |
| **Khuyến mãi** | Đặt lịch flash sale, giá và số suất từng cuốn, tạo mã giảm giá |
| **Nội dung** | Bộ sưu tập, bài viết có xem trước |
| **Khách hàng** | Khóa tài khoản, cấp quyền, tặng hoặc trừ sao, ẩn đánh giá, trả lời góp ý qua email |
| **Vận hành** | Đổi phí giao hàng, phí gói quà, xem cổng thanh toán nào đã bật, nhật ký email, gửi thử email |

### Hiệu ứng

- Kệ sách ba chiều xoay dưới ánh đèn, màu căn phòng đổi theo bìa sách. Kéo dây đèn để đổi giữa giao diện sáng và tối.
- Bìa sách trượt liền mạch từ kệ sang trang chi tiết, sách bay vào giỏ khi thêm, sao bung ra khi áp mã hoặc đặt hàng xong.
- Sách lần lượt đặt lên kệ theo nhịp cuộn trang, làm bằng CSS nên không nặng máy.
- Người bật chế độ giảm chuyển động trên máy sẽ thấy trang tĩnh, đủ chức năng.

### Email tự động

Xác thực tài khoản, đặt lại mật khẩu, xác nhận đơn hàng, đã nhận tiền, đơn đổi trạng thái, sách có hàng trở lại, trả lời góp ý. Email lỗi không làm hỏng đơn hàng và được ghi vào nhật ký.

## Giao diện

| Flash sale | Giao diện tối |
|:---:|:---:|
| <img src="docs/screenshots/flash-sale.webp" alt="Trang flash sale"> | <img src="docs/screenshots/toi.webp" alt="Trang chủ khi tắt đèn"> |
| **Danh mục** | **Chi tiết sách** |
| <img src="docs/screenshots/danh-muc.webp" alt="Danh mục sách"> | <img src="docs/screenshots/chi-tiet.webp" alt="Chi tiết sách"> |
| **Bộ sưu tập** | **Tìm sách hợp bạn** |
| <img src="docs/screenshots/bo-suu-tap.webp" alt="Các bộ sưu tập"> | <img src="docs/screenshots/goi-y-sach.webp" alt="Ba cuốn sách được gợi ý"> |
| **Ngăn kéo giỏ hàng** | **Thanh toán và gói quà** |
| <img src="docs/screenshots/ngan-keo.webp" alt="Ngăn kéo giỏ hàng"> | <img src="docs/screenshots/thanh-toan.webp" alt="Trang thanh toán"> |
| **Sao thưởng** | **Đơn hàng (mã QR đã được che)** |
| <img src="docs/screenshots/sao-thuong.webp" alt="Trang sao thưởng"> | <img src="docs/screenshots/don-hang.webp" alt="Đơn hàng chờ chuyển khoản"> |
| **Quản trị: tổng quan** | **Quản trị: flash sale** |
| <img src="docs/screenshots/admin.webp" alt="Trang tổng quan của quản trị viên"> | <img src="docs/screenshots/admin-flash.webp" alt="Quản lý flash sale"> |

<div align="center">
<img src="docs/screenshots/dien-thoai.webp" alt="Giao diện trên điện thoại" width="90%">
</div>

Ảnh chụp với dữ liệu mẫu, không phải khách hàng hay doanh thu thật.

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 20.9 trở lên. Không cần cài cơ sở dữ liệu.

```bash
git clone https://github.com/Khanhnlenguyen/gstar-bookstore.git
cd gstar-bookstore
npm install
npm run dev
```

Mở <http://localhost:3000>. Lần đầu, website tự tạo cơ sở dữ liệu PostgreSQL nhúng trong thư mục `.data` và nạp 40 cuốn sách, 4 bộ sưu tập, 3 bài viết cùng một đợt flash sale mẫu. Mở <http://localhost:3000/cai-dat> để tạo tài khoản quản trị. Trang này tự đóng khi đã có quản trị viên.

Khi chưa cấu hình email, nội dung thư hiện trong cửa sổ dòng lệnh, nên vẫn thử được chức năng quên mật khẩu.

| Lệnh | Công dụng |
|---|---|
| `npm run dev` | Chạy để phát triển |
| `npm run build` | Cập nhật cơ sở dữ liệu rồi dựng bản chính thức |
| `npm test` | Chạy kiểm thử tự động |
| `npm run lint`, `npm run typecheck` | Kiểm tra mã nguồn |
| `npm run db:generate` | Tạo tệp cập nhật cơ sở dữ liệu sau khi sửa `schema.ts` |

## Đưa lên Vercel

1. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub, chọn **Add New → Project** và nhập kho mã nguồn này.
2. Trong dự án, mở **Storage**, tạo cơ sở dữ liệu **Neon** (Postgres) ở vùng Singapore và kết nối với dự án. Vercel tự thêm `DATABASE_URL`.
3. Bấm **Redeploy**. Bảng dữ liệu và 40 cuốn sách được tạo trong lúc dựng.
4. Mở `/cai-dat` trên website và tạo tài khoản quản trị ngay, vì ai mở trang này trước cũng có thể tạo.

Từ đó, mỗi lần đẩy mã lên nhánh `main`, website tự cập nhật.

## Bật thanh toán và email

Mỗi chức năng tự bật khi có đủ khóa. Khai báo trong **Settings → Environment Variables** của Vercel rồi **Redeploy**. Trang quản trị **Thanh toán và email** cho biết mục nào đã bật.

| Chức năng | Biến | Lấy ở đâu |
|---|---|---|
| **VNPay** | `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Mã thử miễn phí tại [sandbox.vnpayment.vn/devreg](https://sandbox.vnpayment.vn/devreg) |
| **MoMo** | `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | [business.momo.vn](https://business.momo.vn) |
| **VietQR** | `BANK_CODE`, `BANK_ACCOUNT`, `BANK_HOLDER` | Tài khoản ngân hàng nhận tiền, ví dụ `BANK_CODE=vietcombank` |
| **Email** | `SMTP_USER`, `SMTP_PASS` | Địa chỉ Gmail và [mật khẩu ứng dụng](https://myaccount.google.com/apppasswords) |
| **Tác vụ hằng ngày** | `CRON_SECRET` | Một chuỗi ngẫu nhiên dài |

- Với VNPay, khai báo địa chỉ IPN `https://<website>/api/vnpay/ipn` trong trang quản lý của VNPay.
- Khi không khai báo gì thêm, VNPay và MoMo chạy ở **môi trường thử**, không trừ tiền thật. Để nhận tiền thật cần hợp đồng với cổng thanh toán, sau đó điền `VNPAY_URL` hoặc `MOMO_ENDPOINT`.
- Danh sách đầy đủ có trong [`.env.example`](.env.example). Không đưa khóa thật lên GitHub.

## Kiến trúc

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/gstar-architecture-dark.svg">
  <img src="docs/screenshots/gstar-architecture.svg" alt="Trình duyệt gọi Next.js trên Vercel, lớp nghiệp vụ làm việc với PostgreSQL, VNPay, MoMo và máy chủ SMTP" width="100%">
</picture>
</div>

```text
src/
├─ app/
│  ├─ (shop)/        Các trang cửa hàng
│  ├─ admin/         Trang quản trị
│  └─ api/           IPN VNPay và MoMo, gợi ý tìm kiếm, cron, xuất CSV
├─ actions/          Xử lý biểu mẫu ở máy chủ
├─ components/       Thành phần giao diện và hiệu ứng
└─ lib/
   ├─ services/      Nghiệp vụ tài khoản, đơn hàng, giỏ hàng, sao thưởng, thông báo
   ├─ payments/      VNPay, MoMo, ghi nhận kết quả
   └─ db/            Bảng, kết nối, dữ liệu ban đầu
drizzle/             Tệp SQL cập nhật cơ sở dữ liệu
tests/               Kiểm thử tự động
```

<details>
<summary><b>Sơ đồ cơ sở dữ liệu</b></summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/gstar-database-dark.svg">
  <img src="docs/screenshots/gstar-database.svg" alt="11 bảng chính của luồng mua hàng, quan hệ khóa ngoại và danh sách 17 bảng còn lại" width="100%">
</picture>

</details>

### Đơn hàng được xử lý thế nào

- Trình duyệt chỉ gửi mã sách và số lượng. Máy chủ tính giá, phí giao hàng, giảm giá và so với tổng tiền khách đang thấy.
- Trừ kho, trừ suất flash sale, dùng mã giảm giá và tạo đơn nằm trong một giao dịch có khóa dòng, nên không bán quá số sách trong kho hay quá số suất.
- Kết quả thanh toán có thể đến hai lần (IPN và trình duyệt). Mỗi giao dịch chỉ được ghi nhận một lần, sau khi kiểm tra chữ ký và số tiền.
- Đơn VNPay, MoMo chưa trả tự hủy sau 30 phút, đơn chuyển khoản sau 48 giờ. Sách, suất flash sale và lượt dùng mã được trả lại.
- Tiền về khi đơn đã hủy được đánh dấu **Chờ hoàn tiền**.
- Sao chỉ được cộng khi đơn giao xong, mỗi đơn một lần. Số sao là tổng của sổ ghi cộng trừ, không phải một con số sửa tay.

## Bảo mật

- Mật khẩu băm bằng scrypt. Phiên đăng nhập và liên kết đặt lại mật khẩu chỉ lưu dạng băm.
- Tạm khóa đăng nhập sau 5 lần sai. Giới hạn số lần đăng ký, đặt hàng, tra cứu, gửi góp ý.
- Cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Có Content-Security-Policy.
- Quyền quản trị được kiểm tra ở máy chủ cho từng trang và từng thao tác.
- Đơn của khách vãng lai cần khóa ngẫu nhiên trong liên kết hoặc đúng cặp mã đơn và email.
- Ảnh tải lên được kiểm tra theo nội dung thật của tệp, tối đa 2 MB.

## Kiểm thử

`npm test` chạy 30 ca kiểm thử nghiệp vụ trên PostgreSQL, gồm chữ ký VNPay và MoMo, tiền về muộn, mã giảm giá, điểm danh và đổi sao. Các ca tranh chấp mở nhiều kết nối cùng lúc: 12 khách mua 3 cuốn cuối cùng, 10 khách tranh 4 suất flash sale.

Toàn bộ quy trình của khách và quản trị viên được chạy trên trình duyệt Chrome (132 bước, 23/12/2026). 42 trang được quét bằng axe-core ở cả giao diện sáng và tối theo WCAG 2.1 AA, và kiểm tra không tràn ngang từ 320 px đến 1440 px.

VNPay và MoMo được kiểm thử bằng dữ liệu ký theo tài liệu trên máy chủ giả lập. Chưa có giao dịch nào chạy qua hệ thống thật của hai cổng, vì cần khóa của tài khoản đối tác.

## Hạn chế

- Hoàn tiền và đối chiếu chuyển khoản do quản trị viên làm thủ công.
- Phí giao hàng là một mức cố định, chưa kết nối đơn vị vận chuyển.
- Hiệu ứng theo nhịp cuộn cần trình duyệt mới. Trình duyệt cũ hiện nội dung ngay, không có hiệu ứng này.

## Tài liệu

Báo cáo đề tài: [`docs/BaoCao_GSTAR_Bookstore.docx`](docs/BaoCao_GSTAR_Bookstore.docx)

## Tác giả

**Nguyễn Lê Nguyên Khánh**
GitHub: [@Khanhnlenguyen](https://github.com/Khanhnlenguyen)
