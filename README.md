<div align="center">

<img src="public/logo.png" alt="G-STAR Bookstore" width="240">

# G-STAR Bookstore

**Nhà sách trực tuyến với tường sách ba chiều, đọc thử lật trang, trò đoán sách mỗi ngày, giao hàng, đổi trả, kho và báo cáo lãi**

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
[Kết nối dịch vụ](#kết-nối-dịch-vụ) ·
[Sao lưu](#sao-lưu) ·
[Kiến trúc](#kiến-trúc) ·
[Bảo mật](#bảo-mật) ·
[Kiểm thử](#kiểm-thử)

### [gstar-bookstore.vercel.app](https://gstar-bookstore.vercel.app)

[![Kiểm thử](https://github.com/Khanhnlenguyen/gstar-bookstore/actions/workflows/kiem-thu.yml/badge.svg)](https://github.com/Khanhnlenguyen/gstar-bookstore/actions/workflows/kiem-thu.yml)

<img src="docs/screenshots/trang-chu.webp" alt="Trang chủ G-STAR Bookstore" width="100%">

</div>

> Đây là sản phẩm học tập, không kinh doanh và không giao hàng thật. Ảnh bìa và nội dung giới thiệu sách thuộc về tác giả và nhà xuất bản.

## Tính năng

### Khách hàng

| Nhóm | Chi tiết |
|---|---|
| **Tìm sách** | Gõ không dấu vẫn tìm được, có gợi ý và lịch sử tìm. Lọc theo thể loại, giá, còn hàng. Sáu cách sắp xếp. Xem theo tác giả, theo bộ sưu tập |
| **Gợi ý** | Mục “Dành cho bạn” dựa trên sách đã mua, đã thích, đã xem. Trả lời ba câu hỏi để nhà sách rút ra ba cuốn |
| **Trợ lý Sao Nhỏ** | Tìm sách theo chủ đề và giá tiền, hỏi chính sách, tra đơn hàng ngay trong khung chat. Không cần khóa AI vẫn dùng được |
| **Xem sách** | Kéo để xoay cuốn sách ba chiều, đọc thử với hiệu ứng lật trang, sách mua kèm, sách vừa xem |
| **Tường sách** | Cả nhà sách dựng thành kệ gáy sách, dày mỏng theo số trang, cao thấp theo khổ sách thật. Chạm vào gáy để rút sách ra, xếp lại theo màu, chiều cao, tên hoặc thể loại |
| **Đoán sách mỗi ngày** | Mỗi ngày một bìa sách che bằng ô vuông, sáu lượt đoán, đoán càng sớm càng nhiều sao. Khoe kết quả mà không lộ đáp án |
| **Hỏi đáp, đánh giá** | Đặt câu hỏi dưới từng cuốn sách. Chỉ người đã nhận sách mới đánh giá được, kèm tối đa 4 ảnh |
| **Khuyến mãi** | Flash sale đếm ngược có số suất, combo tự giảm khi giỏ có đủ bộ, mã giảm giá có điều kiện |
| **Đặt trước** | Sách chưa phát hành có đồng hồ đếm ngược, đơn chỉ được giao sau ngày phát hành |
| **Giỏ hàng** | Ngăn kéo giỏ hàng, tự đối chiếu giá và tồn kho. Đăng nhập thì giỏ giống nhau trên mọi thiết bị |
| **Đặt hàng** | Không cần tài khoản. Chọn phường xã trong danh sách 3.321 đơn vị sau sắp xếp năm 2025. Gói quà kèm thiệp in lời nhắn |
| **Thanh toán** | VNPay, ví MoMo, chuyển khoản VietQR, trả tiền khi nhận hàng. Thanh toán lại được khi lần trước không thành công |
| **Đơn hàng** | Theo dõi từng chặng của gói hàng, tự hủy đơn, mua lại, in phiếu, tra cứu bằng mã đơn và email |
| **Đổi trả** | Gửi yêu cầu kèm ảnh trong 7 ngày, chọn hoàn tiền hoặc đổi cuốn khác, theo dõi từng bước |
| **Sao thưởng** | Tích sao khi mua, khi đánh giá, khi điểm danh. Ba hạng thành viên, đổi sao lấy mã giảm giá riêng |
| **Kệ sách của tôi** | Sách đã mua tự lên kệ, ghi trang đang đọc, đặt mục tiêu trong năm. Cuối năm có phần tổng kết và ảnh để chia sẻ |
| **Tài khoản** | Đăng nhập bằng mật khẩu hoặc Google, xác thực hai lớp, thông báo, sổ địa chỉ, sách yêu thích, báo khi có hàng trở lại |
| **Tiện ích** | Bảng lệnh <kbd>Ctrl</kbd> <kbd>K</kbd> để đi nhanh đến mọi trang và mọi cuốn sách. Cài lên điện thoại và máy tính như một ứng dụng, mất mạng vẫn có trang riêng. Mỗi cuốn sách có ảnh chia sẻ riêng cho Zalo, Facebook |

### Quản trị viên và nhân viên

| Nhóm | Chi tiết |
|---|---|
| **Đơn hàng** | Chuyển trạng thái đúng trình tự, tạo và hủy vận đơn Giao Hàng Nhanh, in tem và phiếu đóng gói, xuất CSV |
| **Chuyển khoản** | Tiền vào tự khớp với đơn qua SePay. Chuyển sai nội dung thì nhân viên gắn tay |
| **Đổi trả** | Duyệt, nhận lại sách, tính tiền hoàn sau khi trừ giảm giá, trừ lại sao |
| **Kho hàng** | Phiếu nhập, nhà cung cấp, giá vốn bình quân, thẻ kho, kiểm kho, báo sách sắp hết |
| **Nhập từ Excel** | Thêm sách và nhập hàng bằng tệp `.xlsx` hoặc `.csv`, xem trước từng dòng rồi mới lưu |
| **Khuyến mãi, nội dung** | Flash sale, combo, mã giảm giá, bộ sưu tập, bài viết, trang đọc thử, trả lời câu hỏi |
| **Báo cáo** | Doanh thu, lãi gộp, so với kỳ trước, sách bán tốt, lượt khách ghé, từ khóa tìm mà không có sách |
| **Nhân viên** | Giao từng phần việc cho từng người. Mọi thao tác được ghi vào nhật ký |
| **Vận hành** | Theo dõi lỗi của website, sao lưu có mật khẩu, trạng thái các dịch vụ, nhật ký email |

### Hiệu ứng

- Kệ sách ba chiều xoay dưới ánh đèn, màu căn phòng đổi theo bìa sách. Kéo dây đèn để đổi giữa giao diện sáng và tối.
- Dịp Giáng sinh có tuyết rơi và cây thông xếp bằng sách trong kho, rung cây thì một cuốn rơi xuống. Dịp Tết có cánh hoa, lồng đèn và hái lộc lấy bao lì xì. Tất cả tự bật theo ngày.
- Bìa sách trượt liền mạch từ kệ sang trang chi tiết, sách bay vào giỏ khi thêm, hộp combo mở ra khi rê chuột.
- Đặt hàng xong, sách tự nhảy vào hộp, hộp đóng nắp và thắt nơ. Chiếc xe chạy trên bản đồ đến đúng chặng của gói hàng.
- Âm thanh phòng đọc gồm mưa, lò sưởi và dế đêm, trộn tùy ý. Trình duyệt tự tổng hợp tiếng nên không tải tệp nhạc nào.
- Người bật chế độ giảm chuyển động trên máy sẽ thấy trang tĩnh, đủ chức năng.

### Email tự động

Xác thực tài khoản, đặt lại mật khẩu, xác nhận đơn hàng, đã nhận tiền, đơn đổi trạng thái, kết quả đổi trả, sách có hàng trở lại, nhắc giỏ hàng bỏ quên, trả lời góp ý. Email lỗi không làm hỏng đơn hàng và được ghi vào nhật ký.

## Giao diện

| Tường sách | Đoán sách mỗi ngày |
|:---:|:---:|
| <img src="docs/screenshots/tuong-sach.webp" alt="Kệ gáy sách ba chiều với một cuốn được rút ra"> | <img src="docs/screenshots/doan-sach.webp" alt="Bìa sách che bằng ô vuông và các lượt đã đoán"> |
| **Cây thông sách dịp Giáng sinh** | **Kệ sách của tôi** |
| <img src="docs/screenshots/cay-thong.webp" alt="Cây thông xếp bằng sách, một cuốn vừa rơi xuống"> | <img src="docs/screenshots/ke-cua-toi.webp" alt="Kệ sách cá nhân và mục tiêu đọc trong năm"> |
| **Tổng kết năm đọc sách** | **Bảng lệnh Ctrl K** |
| <img src="docs/screenshots/tong-ket.webp" alt="Bốn màn của phần tổng kết năm"> | <img src="docs/screenshots/bang-lenh.webp" alt="Bảng lệnh tìm trang và sách"> |
| **Flash sale** | **Combo trọn bộ** |
| <img src="docs/screenshots/flash-sale.webp" alt="Trang flash sale"> | <img src="docs/screenshots/combo.webp" alt="Các hộp combo sách"> |
| **Chi tiết sách** | **Đọc thử** |
| <img src="docs/screenshots/chi-tiet.webp" alt="Chi tiết sách"> | <img src="docs/screenshots/doc-thu.webp" alt="Cuốn sách mở ra với trang lật"> |
| **Trợ lý Sao Nhỏ** | **Giao diện tối** |
| <img src="docs/screenshots/tro-ly.webp" alt="Khung chat của trợ lý Sao Nhỏ"> | <img src="docs/screenshots/toi.webp" alt="Trang chủ khi tắt đèn"> |
| **Danh mục** | **Tìm sách hợp bạn** |
| <img src="docs/screenshots/danh-muc.webp" alt="Danh mục sách"> | <img src="docs/screenshots/goi-y-sach.webp" alt="Ba cuốn sách được gợi ý"> |
| **Bộ sưu tập** | **Hỏi đáp về sách** |
| <img src="docs/screenshots/bo-suu-tap.webp" alt="Các bộ sưu tập"> | <img src="docs/screenshots/hoi-dap.webp" alt="Câu hỏi của khách và câu trả lời"> |
| **Ngăn kéo giỏ hàng** | **Thanh toán và gói quà** |
| <img src="docs/screenshots/ngan-keo.webp" alt="Ngăn kéo giỏ hàng"> | <img src="docs/screenshots/thanh-toan.webp" alt="Trang thanh toán"> |
| **Theo dõi gói hàng** | **Đơn hàng (mã QR đã được che)** |
| <img src="docs/screenshots/hanh-trinh.webp" alt="Chiếc xe chạy theo chặng đường của gói hàng"> | <img src="docs/screenshots/don-hang.webp" alt="Đơn hàng chờ chuyển khoản"> |
| **Sao thưởng** | **Xác thực hai lớp (mã QR đã được che)** |
| <img src="docs/screenshots/sao-thuong.webp" alt="Trang sao thưởng"> | <img src="docs/screenshots/hai-lop.webp" alt="Bật xác thực hai lớp"> |

**Trang quản trị**

| Báo cáo doanh thu và lãi gộp | Kho hàng |
|:---:|:---:|
| <img src="docs/screenshots/admin-bao-cao.webp" alt="Báo cáo kinh doanh"> | <img src="docs/screenshots/admin-kho.webp" alt="Tồn kho, giá vốn và lãi mỗi cuốn"> |
| **Đổi trả** | **Nhân viên và quyền** |
| <img src="docs/screenshots/admin-doi-tra.webp" alt="Xử lý yêu cầu đổi trả"> | <img src="docs/screenshots/admin-nhan-vien.webp" alt="Giao việc cho nhân viên"> |
| **Tổng quan** | **Flash sale** |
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

Mở <http://localhost:3000>. Lần đầu, website tự tạo cơ sở dữ liệu PostgreSQL nhúng trong thư mục `.data` và nạp 40 cuốn sách cùng dữ liệu mẫu. Mở <http://localhost:3000/cai-dat> để tạo tài khoản quản trị. Trang này tự đóng khi đã có quản trị viên.

<details>
<summary><b>Dữ liệu mẫu gồm những gì</b></summary>

- 4 bộ sưu tập, 3 bài viết, 4 combo và một đợt flash sale.
- Trang đọc thử của 6 cuốn. Đoạn văn được dịch thẳng từ nguyên tác đã hết hạn bảo hộ bản quyền, không phải bản dịch trong sách đang bán. Trang đầu mỗi phần đọc thử có ghi rõ.
- Một phiếu nhập của “Nhà cung cấp mẫu”: mỗi đầu sách 10 cuốn, giá nhập ước tính khoảng 65% giá bán. Báo cáo lãi chỉ đúng sau khi nhập giá vốn thật.

</details>

Khi chưa cấu hình email, nội dung thư hiện trong cửa sổ dòng lệnh, nên vẫn thử được chức năng quên mật khẩu.

| Lệnh | Công dụng |
|---|---|
| `npm run dev` | Chạy để phát triển |
| `npm run build` | Cập nhật cơ sở dữ liệu rồi dựng bản chính thức |
| `npm test` | Chạy kiểm thử nghiệp vụ |
| `npm run test:trinh-duyet` | Chạy kiểm thử trên Chrome, cần `npm run build` trước |
| `npm run lint`, `npm run typecheck` | Kiểm tra mã nguồn |
| `npm run sao-luu`, `npm run khoi-phuc` | Sao lưu và khôi phục dữ liệu |
| `npm run db:generate` | Tạo tệp cập nhật cơ sở dữ liệu sau khi sửa `schema.ts` |

## Đưa lên Vercel

1. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub, chọn **Add New → Project** và nhập kho mã nguồn này.
2. Trong dự án, mở **Storage**, tạo cơ sở dữ liệu **Neon** (Postgres) ở vùng Singapore và kết nối với dự án. Vercel tự thêm `DATABASE_URL`.
3. Bấm **Redeploy**. Bảng dữ liệu và 40 cuốn sách được tạo trong lúc dựng.
4. Mở `/cai-dat` trên website và tạo tài khoản quản trị ngay, vì ai mở trang này trước cũng có thể tạo.

Từ đó, mỗi lần đẩy mã lên nhánh `main`, website tự cập nhật.

## Kết nối dịch vụ

Mỗi chức năng tự bật khi có đủ khóa. Khai báo trong **Settings → Environment Variables** của Vercel rồi **Redeploy**. Trang quản trị **Kết nối dịch vụ** cho biết mục nào đã bật và địa chỉ webhook cần khai báo.

| Chức năng | Biến | Lấy ở đâu | Khi chưa có |
|---|---|---|---|
| **Email** | `SMTP_USER`, `SMTP_PASS` | Địa chỉ Gmail và [mật khẩu ứng dụng](https://myaccount.google.com/apppasswords) | Không gửi thư, chỉ ghi nhật ký |
| **VietQR** | `BANK_CODE`, `BANK_ACCOUNT`, `BANK_HOLDER` | Tài khoản ngân hàng nhận tiền | Ẩn cách chuyển khoản |
| **SePay** | `SEPAY_WEBHOOK_SECRET` | [my.sepay.vn](https://my.sepay.vn) | Nhân viên tự xác nhận tiền vào |
| **Giao Hàng Nhanh** | `GHN_TOKEN`, `GHN_SHOP_ID`, `GHN_WEBHOOK_SECRET` | [khachhang.ghn.vn](https://khachhang.ghn.vn) | Phí giao cố định, nhân viên tự cập nhật đơn |
| **Google** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | [console.cloud.google.com](https://console.cloud.google.com) | Ẩn nút đăng nhập Google |
| **VNPay** | `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Mã thử miễn phí tại [sandbox.vnpayment.vn/devreg](https://sandbox.vnpayment.vn/devreg) | Ẩn VNPay |
| **MoMo** | `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | [business.momo.vn](https://business.momo.vn) | Ẩn MoMo |
| **AI cho Sao Nhỏ** | `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` | Dịch vụ có giao diện chat/completions | Trả lời theo luật có sẵn |
| **Tác vụ hằng ngày** | `CRON_SECRET` | Một chuỗi ngẫu nhiên dài | Vẫn chạy, nhưng tối đa một lần mỗi 10 phút |

- Khi không khai báo gì thêm, VNPay và MoMo chạy ở **môi trường thử**, không trừ tiền thật. Để nhận tiền thật cần hợp đồng với cổng thanh toán, sau đó điền `VNPAY_URL` hoặc `MOMO_ENDPOINT`.
- Danh sách đầy đủ có trong [`.env.example`](.env.example). Không đưa khóa thật lên GitHub.

## Sao lưu

Quản trị viên tải bản sao lưu tại trang **Sao lưu**. Tệp được mã hóa AES-256-GCM bằng mật khẩu do bạn đặt. Quên mật khẩu này thì không mở lại được tệp.

```bash
# Đặt DATABASE_URL và BACKUP_PASSWORD trước khi chạy
npm run sao-luu -- gstar.saoluu
npm run khoi-phuc -- gstar.saoluu
```

Lệnh khôi phục từ chối ghi lên cơ sở dữ liệu đang có đơn hàng, trừ khi thêm `--ghi-de`.

Để sao lưu tự động mỗi tuần, thêm hai khóa `DATABASE_URL` và `BACKUP_PASSWORD` trong **Settings → Secrets and variables → Actions** của kho mã nguồn. Bản sao lưu được giữ 90 ngày ở thẻ **Actions**.

Việc này chỉ chạy khi kho mã nguồn ở chế độ **Private**, vì tệp ở thẻ Actions của kho công khai ai cũng tải được.

## Kiến trúc

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/gstar-architecture-dark.svg">
  <img src="docs/screenshots/gstar-architecture.svg" alt="Trình duyệt gọi Next.js trên Vercel qua ba lối đọc, ghi và API. Cả ba dùng chung lớp nghiệp vụ, lớp này làm việc với PostgreSQL, cổng thanh toán, Giao Hàng Nhanh và Google. Các dịch vụ báo kết quả về bằng webhook" width="100%">
</picture>
</div>

```text
src/
├─ app/
│  ├─ (shop)/        Các trang cửa hàng
│  ├─ admin/         Trang quản trị
│  └─ api/           IPN, webhook GHN và SePay, đăng nhập Google, cron, xuất tệp
├─ actions/          Xử lý biểu mẫu ở máy chủ
├─ components/       Thành phần giao diện và hiệu ứng
└─ lib/
   ├─ services/      Nghiệp vụ tài khoản, đơn hàng, kho, vận chuyển, đối soát, đổi trả, trò chơi, kệ sách
   ├─ payments/      VNPay, MoMo, ghi nhận kết quả
   ├─ shipping/      Giao Hàng Nhanh
   └─ db/            Bảng, kết nối, dữ liệu ban đầu
drizzle/             Tệp SQL cập nhật cơ sở dữ liệu
scripts/             Cập nhật, sao lưu, khôi phục dữ liệu
tests/               Kiểm thử tự động
.github/workflows/   Kiểm thử mỗi lần đẩy mã, sao lưu hằng tuần
```

<details>
<summary><b>Sơ đồ cơ sở dữ liệu, 53 bảng</b></summary>

Phần bán hàng:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/gstar-database-dark.svg">
  <img src="docs/screenshots/gstar-database.svg" alt="11 bảng chính của luồng mua hàng, quan hệ khóa ngoại và danh sách 17 bảng khác" width="100%">
</picture>

Phần vận hành:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/gstar-operations-dark.svg">
  <img src="docs/screenshots/gstar-operations.svg" alt="14 bảng vận hành nối với đơn hàng và sách, cùng danh sách 11 bảng khác" width="100%">
</picture>

</details>

### Đơn hàng được xử lý thế nào

- Trình duyệt chỉ gửi mã sách và số lượng. Máy chủ tính giá, phí giao hàng, giảm giá và so với tổng tiền khách đang thấy.
- Trừ kho, trừ suất flash sale, dùng mã giảm giá và tạo đơn nằm trong một giao dịch có khóa dòng, nên không bán quá số sách trong kho hay quá số suất.
- Kết quả thanh toán có thể đến hai lần (IPN và trình duyệt). Mỗi giao dịch chỉ được ghi nhận một lần, sau khi kiểm tra chữ ký và số tiền.
- Đơn VNPay, MoMo chưa trả tự hủy sau 30 phút, đơn chuyển khoản sau 48 giờ. Sách, suất flash sale và lượt dùng mã được trả lại.
- Tiền về khi đơn đã hủy được đánh dấu **Chờ hoàn tiền**.
- Mỗi lần tồn kho thay đổi là một dòng thẻ kho, ghi trong cùng giao dịch. Tổng thẻ kho luôn bằng số tồn.
- Giá vốn được chép vào đơn lúc bán, nên báo cáo cũ không đổi khi giá nhập thay đổi.
- Tin của hãng vận chuyển lặp lại hoặc đến sai thứ tự không làm đổi kết quả.
- Sao chỉ được cộng khi đơn giao xong, mỗi đơn một lần. Số sao là tổng của sổ ghi cộng trừ, không phải một con số sửa tay.

## Bảo mật

- Mật khẩu băm bằng scrypt. Phiên đăng nhập và liên kết đặt lại mật khẩu chỉ lưu dạng băm.
- Xác thực hai lớp theo RFC 6238, kèm 8 mã dự phòng. Mỗi mã chỉ dùng được một lần.
- Tạm khóa đăng nhập sau 5 lần sai. Giới hạn số lần đăng ký, đặt hàng, tra cứu, gửi góp ý.
- Cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Có Content-Security-Policy.
- Quyền của quản trị viên và nhân viên được kiểm tra ở máy chủ cho từng trang, từng thao tác, và được ghi nhật ký.
- Webhook thanh toán và vận chuyển phải đúng chữ ký hoặc khóa riêng.
- Thống kê truy cập không dùng cookie, khách được đếm bằng mã băm đổi mỗi ngày.
- Đơn của khách vãng lai cần khóa ngẫu nhiên trong liên kết hoặc đúng cặp mã đơn và email.
- Ảnh tải lên được kiểm tra theo nội dung thật của tệp, tối đa 2 MB.

## Kiểm thử

`npm test` chạy 70 ca kiểm thử nghiệp vụ trên PostgreSQL, gồm chữ ký VNPay, MoMo và SePay, tiền về muộn, combo, giá vốn, đổi trả, xác thực hai lớp, trò đoán sách, kệ sách, sao lưu rồi khôi phục. Các ca tranh chấp mở nhiều kết nối cùng lúc: 12 khách mua 3 cuốn cuối cùng, 10 khách tranh 4 suất flash sale.

`npm run test:trinh-duyet` mở bản đã đóng gói trên Chrome với cơ sở dữ liệu tạm. 17 ca gồm mua sách, đăng ký, tường sách, đoán sách, bảng lệnh, độ dễ tiếp cận và bề rộng của 10 trang chính.

GitHub Actions chạy kiểm tra kiểu dữ liệu, quy tắc viết mã, 70 ca nghiệp vụ, dựng thử website rồi 17 ca trên trình duyệt mỗi lần đẩy mã lên `main`.

Trước khi phát hành bản này, quy trình đầy đủ của khách, nhân viên và quản trị viên được chạy trên Chrome (257 bước, 24/12/2026). 74 trang được quét bằng axe-core ở cả giao diện sáng và tối theo WCAG 2.1 AA, và kiểm tra không tràn ngang từ 320 px đến 1440 px.

VNPay, MoMo, SePay, Giao Hàng Nhanh, Google và dịch vụ AI được kiểm thử trên máy chủ giả lập dựng theo tài liệu của từng bên. **Chưa có lần nào chạy qua hệ thống thật**, vì mỗi dịch vụ cần khóa của tài khoản riêng.

## Hạn chế

- Website tính và ghi nhận tiền hoàn, còn việc chuyển tiền cho khách do nhân viên làm.
- Lãi gộp chưa trừ phí trả cho hãng vận chuyển và chi phí khác.
- Chưa xuất hóa đơn điện tử.
- Hiệu ứng theo nhịp cuộn cần trình duyệt mới. Trình duyệt cũ hiện nội dung ngay, không có hiệu ứng này.

## Tài liệu

Báo cáo đề tài: [`docs/BaoCao_GSTAR_Bookstore.docx`](docs/BaoCao_GSTAR_Bookstore.docx)

## Tác giả

**Nguyễn Lê Nguyên Khánh**
GitHub: [@Khanhnlenguyen](https://github.com/Khanhnlenguyen)
