<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo-toi.png">
  <img src="public/logo.png" alt="G-STAR Bookstore" width="240">
</picture>

# G-STAR Bookstore

**Nhà sách trực tuyến có tường sách ba chiều, đọc thử lật trang, trò đoán sách mỗi ngày**<br>
**và đủ phần giao hàng, đổi trả, kho, báo cáo lãi cho người bán**

Dự án cá nhân · Môn *Hệ thống và Công nghệ Web* · DHCNTT19A<br>
Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

### [gstar-bookstore.vercel.app](https://gstar-bookstore.vercel.app)

[![Kiểm thử](https://github.com/Khanhnlenguyen/gstar-bookstore/actions/workflows/kiem-thu.yml/badge.svg)](https://github.com/Khanhnlenguyen/gstar-bookstore/actions/workflows/kiem-thu.yml)

<img src="docs/demo/ke-sach.webp" alt="Trang chủ: chuyển sách trên kệ ba chiều, màu phòng đổi theo bìa, kéo dây đèn để tắt và bật đèn" width="100%">

| 40 | 72 | 53 | 4 | 87 |
|:---:|:---:|:---:|:---:|:---:|
| cuốn sách có sẵn | trang giao diện | bảng dữ liệu | cách trả tiền | ca kiểm thử tự động |

</div>

> Đây là sản phẩm học tập, không kinh doanh và không giao hàng thật. Ảnh bìa và nội dung giới thiệu sách thuộc về tác giả và nhà xuất bản.

## Mục lục

| Sản phẩm | Cài đặt | Kỹ thuật |
|---|---|---|
| [Xem thử nhanh](#xem-thử-nhanh) | [Chạy trên máy](#chạy-trên-máy) | [Công nghệ](#công-nghệ) |
| [Hành trình mua sách](#hành-trình-mua-sách) | [Dữ liệu mẫu](#dữ-liệu-mẫu) | [Kiến trúc](#kiến-trúc) |
| [Tính năng](#tính-năng) | [Đưa lên Vercel](#đưa-lên-vercel) | [Cơ sở dữ liệu](#cơ-sở-dữ-liệu) |
| [Giao diện](#giao-diện) | [Kết nối dịch vụ](#kết-nối-dịch-vụ) | [Xử lý đơn hàng](#xử-lý-đơn-hàng) |
| [Bản đồ trang](#bản-đồ-trang) | [Sao lưu](#sao-lưu) | [Bảo mật](#bảo-mật) |
| [Ai được làm gì](#ai-được-làm-gì) | [Hạn chế](#hạn-chế) | [Tốc độ](#tốc-độ) và [Kiểm thử](#kiểm-thử) |

## Xem thử nhanh

Các đoạn dưới đây được quay trực tiếp trên website.

| Tường sách | Đọc thử |
|:---:|:---:|
| <img src="docs/demo/tuong-sach.webp" alt="Rút một cuốn khỏi kệ gáy sách, xếp lại theo màu rồi rút cuốn khác"> | <img src="docs/demo/doc-thu.webp" alt="Kéo để xoay cuốn sách ba chiều, mở đọc thử và lật từng trang"> |
| Chạm vào gáy để rút sách, xếp lại theo màu | Kéo để xoay cuốn sách, mở ra và lật từng trang |
| **Đoán sách mỗi ngày** | **Đặt hàng** |
| <img src="docs/demo/doan-sach.webp" alt="Đoán sai hai lượt, bìa sách rõ dần, đoán đúng ở lượt thứ ba"> | <img src="docs/demo/dat-hang.webp" alt="Bấm đặt hàng, sách nhảy vào hộp, hộp đóng nắp và dán tem"> |
| Mỗi lượt sai, bìa sách rõ thêm một chút | Sách nhảy vào hộp, hộp đóng nắp và dán tem |
| **Thêm vào giỏ** | **Bảng lệnh Ctrl K** |
| <img src="docs/demo/gio-hang.webp" alt="Bìa sách bay vào giỏ, ngăn kéo giỏ hàng mở ra"> | <img src="docs/demo/bang-lenh.webp" alt="Nhấn Ctrl K, gõ tên sách và đến thẳng trang sách"> |
| Bìa sách bay vào giỏ, ngăn kéo mở ra | Gõ vài chữ rồi đến thẳng trang cần mở |

Dịp Giáng sinh, trang chủ có cây thông xếp bằng sách trong kho. Rung cây thì một cuốn rơi xuống để gợi ý cho khách.

<img src="docs/demo/cay-thong.webp" alt="Bấm Rung cây, cây thông sách lắc lư, sao rơi và một cuốn sách được gợi ý" width="100%">

## Hành trình mua sách

<img src="docs/so-do/hanh-trinh-mua-sach.svg" alt="Tám bước bằng ảnh chụp thật: tìm sách, xem sách, bỏ vào giỏ, đặt hàng, thanh toán, nhận sách, đổi trả và đánh giá, đọc sách rồi quay lại mua tiếp" width="100%">

## Tính năng

### Khách hàng

| Nhóm | Chi tiết |
|---|---|
| **Tìm sách** | Gõ không dấu vẫn tìm được, có gợi ý và lịch sử tìm. Lọc theo thể loại, giá, còn hàng. Sáu cách sắp xếp. Xem theo tác giả, theo bộ sưu tập |
| **Gợi ý** | Mục “Dành cho bạn” dựa trên sách đã mua, đã thích, đã xem. Trả lời ba câu hỏi để nhà sách rút ra ba cuốn |
| **Trợ lý Sao Nhỏ** | Tìm sách theo chủ đề và giá tiền, hỏi chính sách, tra đơn hàng ngay trong khung chat. Không cần khóa AI vẫn dùng được |
| **Xem sách** | Kéo để xoay cuốn sách ba chiều, đọc thử với hiệu ứng lật trang, sách mua kèm, sách vừa xem |
| **Tường sách** | Cả nhà sách dựng thành kệ gáy sách, dày mỏng theo số trang, cao thấp theo khổ sách thật. Xếp lại theo màu, chiều cao, tên hoặc thể loại |
| **Đoán sách mỗi ngày** | Mỗi ngày một bìa sách che bằng ô vuông, sáu lượt đoán, đoán càng sớm càng nhiều sao. Khoe kết quả mà không lộ đáp án |
| **Hỏi đáp, đánh giá** | Đặt câu hỏi dưới từng cuốn sách. Chỉ người đã nhận sách mới đánh giá được, kèm tối đa 4 ảnh |
| **Khuyến mãi** | Flash sale đếm ngược có số suất, combo tự giảm khi giỏ có đủ bộ, mã giảm giá có điều kiện |
| **Đặt trước** | Sách chưa phát hành có đồng hồ đếm ngược, đơn chỉ được giao sau ngày phát hành |
| **Giỏ hàng** | Ngăn kéo giỏ hàng, tự đối chiếu giá và tồn kho. Đăng nhập thì giỏ giống nhau trên mọi thiết bị |
| **Đặt hàng** | Không cần tài khoản. Chọn phường xã trong danh sách 3.321 đơn vị sau sắp xếp năm 2025. Gói quà kèm thiệp in lời nhắn |
| **Thanh toán** | VNPay, ví MoMo, chuyển khoản VietQR, trả tiền khi nhận hàng. Thanh toán lại được khi lần trước không thành công |
| **Đơn hàng** | Theo dõi từng chặng của gói hàng, tự hủy đơn, mua lại, in phiếu, tra cứu bằng mã đơn và email |
| **Đổi trả** | Gửi yêu cầu kèm ảnh trong 7 ngày, chọn hoàn tiền hoặc đổi cuốn khác, theo dõi từng bước |
| **Kệ sách của tôi** | Sách đã mua tự lên kệ, ghi trang đang đọc, đặt mục tiêu trong năm. Cuối năm có phần tổng kết và ảnh để chia sẻ |
| **Tài khoản** | Đăng nhập bằng mật khẩu hoặc Google, xác thực hai lớp, thông báo, sổ địa chỉ, sách yêu thích, báo khi có hàng trở lại |
| **Tiện ích** | Bảng lệnh <kbd>Ctrl</kbd> <kbd>K</kbd>. Cài lên điện thoại và máy tính như một ứng dụng, mất mạng vẫn có trang riêng. Mỗi cuốn sách có ảnh chia sẻ riêng cho Zalo, Facebook |

### Sao thưởng

Mỗi 1.000₫ tiền sách đã nhận được 1 sao, mỗi đánh giá được 20 sao. Hạng thành viên xét theo tiền sách đã nhận trong 12 tháng.

| Hạng | Tiền sách trong 12 tháng | Tốc độ tích sao |
|---|---:|:---:|
| Sao Mai | từ 0₫ | × 1 |
| Sao Hôm | từ 500.000₫ | × 1,25 |
| Bắc Đẩu | từ 2.000.000₫ | × 1,5 |

Điểm danh và chơi đoán sách cũng được cộng sao. Nghỉ một ngày thì chuỗi điểm danh tính lại từ đầu.

<img src="docs/bieu-do/sao-thuong.png" alt="Hai biểu đồ cột: điểm danh bảy ngày nhận 5, 5, 10, 10, 15, 15, 30 sao; đoán đúng sách ở lượt thứ nhất đến thứ sáu nhận 20, 15, 12, 10, 8, 5 sao" width="100%">

| Đổi | Nhận được | Đơn từ |
|:---:|---|---:|
| 150 sao | Giảm 10.000₫ | 50.000₫ |
| 300 sao | Miễn phí giao hàng | 100.000₫ |
| 650 sao | Giảm 50.000₫ | 200.000₫ |

Mã đổi được dùng trong 30 ngày.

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

| Ở đâu | Khách thấy gì |
|---|---|
| **Trang chủ** | Kệ sách ba chiều xoay dưới ánh đèn, màu căn phòng đổi theo bìa sách. Kéo dây đèn để đổi giữa giao diện sáng và tối |
| **Chuyển trang** | Bìa sách trượt liền mạch từ kệ sang trang chi tiết |
| **Giỏ hàng, combo** | Sách bay vào giỏ khi thêm, hộp combo mở ra khi rê chuột |
| **Đặt hàng** | Sách nhảy vào hộp, hộp đóng nắp và dán tem |
| **Giao hàng** | Chiếc xe chạy trên bản đồ đến đúng chặng của gói hàng |
| **Giáng sinh** | Tuyết rơi, dây đèn và cây thông xếp bằng sách, tự bật theo ngày |
| **Tết** | Cánh hoa, lồng đèn và hái lộc lấy bao lì xì, tự bật theo ngày |
| **Âm thanh phòng đọc** | Mưa, lò sưởi và dế đêm, trộn tùy ý. Trình duyệt tự tổng hợp tiếng nên không tải tệp nhạc nào |
| **Giảm chuyển động** | Người bật chế độ này trên máy sẽ thấy trang tĩnh, đủ chức năng |

### Email tự động

| Khi nào | Người nhận | Nội dung |
|---|---|---|
| Đăng ký tài khoản | Thành viên | Liên kết xác thực địa chỉ email |
| Quên mật khẩu | Thành viên | Liên kết đặt lại, dùng một lần |
| Đặt hàng xong | Người mua | Danh sách sách, tổng tiền, địa chỉ, liên kết xem đơn |
| Tiền về | Người mua | Xác nhận đã nhận tiền, hoặc báo hoàn tiền nếu đơn đã hủy |
| Đơn đổi trạng thái | Người mua | Trạng thái mới, mã vận đơn khi bắt đầu giao |
| Yêu cầu đổi trả có kết quả | Người mua | Bước tiếp theo hoặc số tiền hoàn |
| Sách có hàng trở lại | Người đã đăng ký nhận tin | Liên kết đến cuốn sách |
| Giỏ hàng bỏ quên | Thành viên đồng ý nhận tin | Những cuốn còn trong giỏ, chỉ nhắc một lần |
| Nhà sách trả lời góp ý | Người gửi góp ý | Câu trả lời |

Email lỗi không làm hỏng đơn hàng và được ghi vào nhật ký.

## Giao diện

Ảnh chụp với dữ liệu mẫu, không phải khách hàng hay doanh thu thật.

### Mua sách

**Trang chủ**

<img src="docs/screenshots/trang-chu.webp" alt="Trang chủ với kệ sách dưới ánh đèn" width="100%">

| Các kệ sách trên trang chủ | Cây thông sách mùa Giáng sinh |
|:---:|:---:|
| <img src="docs/screenshots/trang-chu-2.webp" alt="Các kệ sách phía dưới trang chủ"> | <img src="docs/screenshots/cay-thong.webp" alt="Cây thông xếp bằng gáy sách trên trang chủ"> |
| **Danh mục** | **Chi tiết sách** |
| <img src="docs/screenshots/danh-muc.webp" alt="Danh mục sách"> | <img src="docs/screenshots/chi-tiet.webp" alt="Chi tiết sách"> |
| **Tường sách** | **Đọc thử** |
| <img src="docs/screenshots/tuong-sach.webp" alt="Bức tường gáy sách, một cuốn được rút ra"> | <img src="docs/screenshots/doc-thu.webp" alt="Sách đọc thử đang mở hai trang"> |
| **Flash sale** | **Combo trọn bộ** |
| <img src="docs/screenshots/flash-sale.webp" alt="Trang flash sale"> | <img src="docs/screenshots/combo.webp" alt="Các hộp combo sách"> |
| **Bộ sưu tập** | **Tìm sách hợp bạn** |
| <img src="docs/screenshots/bo-suu-tap.webp" alt="Các bộ sưu tập"> | <img src="docs/screenshots/goi-y-sach.webp" alt="Ba cuốn sách được gợi ý"> |
| **Hỏi đáp về sách** | **Trợ lý Sao Nhỏ** |
| <img src="docs/screenshots/hoi-dap.webp" alt="Câu hỏi của khách và câu trả lời"> | <img src="docs/screenshots/tro-ly.webp" alt="Khung chat của trợ lý Sao Nhỏ"> |
| **Đoán sách mỗi ngày** | **Bảng lệnh Ctrl K** |
| <img src="docs/screenshots/doan-sach.webp" alt="Trò đoán sách với bìa bị che"> | <img src="docs/screenshots/bang-lenh.webp" alt="Bảng lệnh đang gợi ý sách và trang"> |

### Đặt hàng và nhận sách

| Ngăn kéo giỏ hàng | Giỏ hàng |
|:---:|:---:|
| <img src="docs/screenshots/ngan-keo.webp" alt="Ngăn kéo giỏ hàng"> | <img src="docs/screenshots/gio-hang.webp" alt="Trang giỏ hàng"> |
| **Thanh toán và gói quà** | **Đơn hàng (mã QR đã được che)** |
| <img src="docs/screenshots/thanh-toan.webp" alt="Trang thanh toán"> | <img src="docs/screenshots/don-hang.webp" alt="Đơn hàng chờ chuyển khoản"> |
| **Theo dõi gói hàng** | **Sao thưởng** |
| <img src="docs/screenshots/hanh-trinh.webp" alt="Chiếc xe chạy theo chặng đường của gói hàng"> | <img src="docs/screenshots/sao-thuong.webp" alt="Trang sao thưởng"> |

### Tài khoản

| Kệ sách của tôi | Tổng kết năm đọc sách |
|:---:|:---:|
| <img src="docs/screenshots/ke-cua-toi.webp" alt="Kệ sách cá nhân và mục tiêu đọc trong năm"> | <img src="docs/screenshots/tong-ket.webp" alt="Bốn màn của phần tổng kết năm"> |
| **Xác thực hai lớp (mã QR đã được che)** | **Giao diện tối** |
| <img src="docs/screenshots/hai-lop.webp" alt="Bật xác thực hai lớp"> | <img src="docs/screenshots/toi.webp" alt="Trang chủ khi tắt đèn"> |

### Trang quản trị

**Tổng quan**

<img src="docs/screenshots/admin.webp" alt="Trang tổng quan của quản trị viên" width="100%">

| Báo cáo doanh thu và lãi gộp | Đơn hàng |
|:---:|:---:|
| <img src="docs/screenshots/admin-bao-cao.webp" alt="Báo cáo kinh doanh"> | <img src="docs/screenshots/admin-don-hang.webp" alt="Danh sách đơn hàng của nhà sách"> |
| **Đổi trả** | **Kho hàng** |
| <img src="docs/screenshots/admin-doi-tra.webp" alt="Xử lý yêu cầu đổi trả"> | <img src="docs/screenshots/admin-kho.webp" alt="Tồn kho, giá vốn và lãi mỗi cuốn"> |
| **Flash sale** | **Nhân viên và quyền** |
| <img src="docs/screenshots/admin-flash.webp" alt="Quản lý flash sale"> | <img src="docs/screenshots/admin-nhan-vien.webp" alt="Giao việc cho nhân viên"> |

### Trên điện thoại

<div align="center">
<img src="docs/screenshots/dien-thoai.webp" alt="Bốn màn hình của website trên điện thoại" width="95%">
</div>

## Bản đồ trang

Bấm vào tên để mở trang thật.

| Nhóm | Trang |
|---|---|
| **Tìm và chọn sách** | [Trang chủ](https://gstar-bookstore.vercel.app) · [Tất cả sách](https://gstar-bookstore.vercel.app/sach) · [Tường sách](https://gstar-bookstore.vercel.app/tuong-sach) · [Tác giả](https://gstar-bookstore.vercel.app/tac-gia) · [Bộ sưu tập](https://gstar-bookstore.vercel.app/bo-suu-tap) · [Tìm sách hợp bạn](https://gstar-bookstore.vercel.app/tim-sach-hop-ban) |
| **Khuyến mãi** | [Flash sale](https://gstar-bookstore.vercel.app/flash-sale) · [Combo](https://gstar-bookstore.vercel.app/combo) · [Mã giảm giá](https://gstar-bookstore.vercel.app/khuyen-mai) |
| **Mua hàng** | [Giỏ hàng](https://gstar-bookstore.vercel.app/gio-hang) · Thanh toán · Đơn hàng · Yêu cầu đổi trả · [Tra cứu đơn](https://gstar-bookstore.vercel.app/tra-cuu) |
| **Đọc và chơi** | [Đoán sách mỗi ngày](https://gstar-bookstore.vercel.app/doan-sach) · [Góc đọc sách](https://gstar-bookstore.vercel.app/goc-doc-sach) |
| **Tài khoản** | [Đăng ký](https://gstar-bookstore.vercel.app/dang-ky) · [Đăng nhập](https://gstar-bookstore.vercel.app/dang-nhap) · Đơn hàng của tôi · Kệ sách · Năm đọc sách · Sao thưởng · Thông báo · Yêu thích · Sổ địa chỉ · Hồ sơ · Bảo mật |
| **Nhà sách** | [Giới thiệu](https://gstar-bookstore.vercel.app/gioi-thieu) · [Liên hệ](https://gstar-bookstore.vercel.app/lien-he) · [Giao hàng](https://gstar-bookstore.vercel.app/chinh-sach/giao-hang) và các chính sách khác |
| **Quản trị: đơn hàng** | Tổng quan · Đơn hàng · Phiếu đóng gói · Giao dịch chuyển khoản · Đổi trả |
| **Quản trị: sách và kho** | Sách · Nhập từ Excel · Thể loại · Kho · Thẻ kho · Phiếu nhập · Nhà cung cấp |
| **Quản trị: bán hàng** | Flash sale · Combo · Mã giảm giá · Bộ sưu tập · Bài viết · Đánh giá · Hỏi đáp · Khách hàng · Góp ý |
| **Quản trị: hệ thống** | Báo cáo · Nhân viên · Nhật ký · Cài đặt · Kết nối dịch vụ · Lỗi website · Sao lưu |

## Ai được làm gì

✅ được làm · 🔑 khi quản trị viên giao phần việc đó · trống là không được

| Việc | Khách vãng lai | Thành viên | Nhân viên | Quản trị viên |
|---|:---:|:---:|:---:|:---:|
| Tìm, xem, đọc thử, mua sách | ✅ | ✅ | ✅ | ✅ |
| Tra cứu, hủy đơn chờ xác nhận, yêu cầu đổi trả | ✅ | ✅ | ✅ | ✅ |
| Chơi đoán sách | ✅ | ✅ | ✅ | ✅ |
| Hỏi đáp, đánh giá sách đã nhận, yêu thích | | ✅ | ✅ | ✅ |
| Tích sao, kệ sách, tổng kết năm, sổ địa chỉ | | ✅ | ✅ | ✅ |
| Xử lý đơn, vận đơn, chuyển khoản, đổi trả | | | 🔑 | ✅ |
| Sửa sách, nhập hàng, kiểm kho | | | 🔑 | ✅ |
| Flash sale, mã giảm giá, combo | | | 🔑 | ✅ |
| Bộ sưu tập, bài viết, đánh giá, hỏi đáp | | | 🔑 | ✅ |
| Xem khách hàng, trả lời góp ý | | | 🔑 | ✅ |
| Báo cáo, nhân viên, nhật ký, cài đặt, sao lưu | | | | ✅ |

Quyền được kiểm tra ở máy chủ cho từng trang và từng thao tác. Người không có quyền nhận trang 404.

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 20.9 trở lên. Không cần cài cơ sở dữ liệu.

```bash
git clone https://github.com/Khanhnlenguyen/gstar-bookstore.git
cd gstar-bookstore
npm install
npm run dev
```

1. Mở <http://localhost:3000>. Lần đầu, website tự tạo cơ sở dữ liệu PostgreSQL nhúng trong thư mục `.data` và nạp dữ liệu mẫu.
2. Mở <http://localhost:3000/cai-dat> để tạo tài khoản quản trị. Trang này tự đóng khi đã có quản trị viên.
3. Vào <http://localhost:3000/admin> để quản lý nhà sách.

Khi chưa cấu hình email, nội dung thư hiện trong cửa sổ dòng lệnh, nên vẫn thử được chức năng quên mật khẩu.

| Lệnh | Công dụng |
|---|---|
| `npm run dev` | Chạy để phát triển |
| `npm run build` | Cập nhật cơ sở dữ liệu rồi dựng bản chính thức |
| `npm start` | Chạy bản đã dựng |
| `npm test` | Chạy kiểm thử nghiệp vụ |
| `npm run test:trinh-duyet` | Chạy kiểm thử trên Chrome, cần `npm run build` trước |
| `npm run lint`, `npm run typecheck` | Kiểm tra mã nguồn |
| `npm run sao-luu`, `npm run khoi-phuc` | Sao lưu và khôi phục dữ liệu |
| `npm run db:generate` | Tạo tệp cập nhật cơ sở dữ liệu sau khi sửa `schema.ts` |

## Dữ liệu mẫu

<img src="docs/bieu-do/du-lieu-mau.png" alt="Ba biểu đồ về 40 cuốn sách: 17 cuốn nước ngoài, 13 cuốn Việt Nam, 10 cuốn manga; phân bố số trang; giá bán theo thể loại" width="100%">

### Sách theo thể loại

Bấm vào tên sách để mở trang thật. Giá dưới đây chưa tính flash sale.

#### Văn học nước ngoài, 17 cuốn

<img src="docs/screenshots/sach-van-hoc-nuoc-ngoai.webp" alt="Bìa 17 cuốn văn học nước ngoài" width="100%">

| Sách | Tác giả | Số trang | Giá bán |
|---|---|:---:|---:|
| [Hắc Tuấn Mã - Hồi kí của một chú ngựa](https://gstar-bookstore.vercel.app/sach/hac-tuan-ma-hoi-ki-cua-mot-chu-ngua) | Anna Sewell | 320 | 33.000₫ |
| [Zoey và Xá xị - Tập 8 - Bíp và hoa hồng](https://gstar-bookstore.vercel.app/sach/zoey-va-xa-xi-tap-8-bip-va-hoa-hong) | Asia Citro, Marion Lindsay | 100 | 27.000₫ |
| [Mia và trang trại dế của nội](https://gstar-bookstore.vercel.app/sach/mia-va-trang-trai-de-cua-noi) | Kate Messner | 308 | 32.500₫ |
| [Công chúa nhỏ](https://gstar-bookstore.vercel.app/sach/cong-chua-nho) | Frances Hodgson Burnett | 336 | 67.500₫ |
| [Cậu Bé Dòng Sông](https://gstar-bookstore.vercel.app/sach/cau-be-dong-song) | Tim Bowler | 192 | 58.500₫ |
| [The Doldrums - Vùng biển lặng](https://gstar-bookstore.vercel.app/sach/the-doldrums-vung-bien-lang) | Nicholas Gannon | 326 | 27.900₫ |
| [Người kể chuyện cuối cùng](https://gstar-bookstore.vercel.app/sach/nguoi-ke-chuyen-cuoi-cung) | Donna Barba Higuera | 376 | 89.100₫ |
| [Cô bé Matilda](https://gstar-bookstore.vercel.app/sach/co-be-matilda) | Roald Dahl | 244 | 54.000₫ |
| [Không gia đình](https://gstar-bookstore.vercel.app/sach/khong-gia-dinh) | Hector Malot | 464 | 135.000₫ |
| [Chuyện rừng xanh](https://gstar-bookstore.vercel.app/sach/chuyen-rung-xanh) | Rudyard Kipling | 244 | 63.000₫ |
| [Zoey và Xá xị - Tập 1 - Kẹo Dẻo và những chú rồng](https://gstar-bookstore.vercel.app/sach/zoey-va-xa-xi-tap-1-keo-deo-va-nhung-chu-rong) | Asia Citro, Marion Lindsay | 100 | 27.000₫ |
| [Chuyện gia đình March - Các cậu bé của Jo](https://gstar-bookstore.vercel.app/sach/chuyen-gia-dinh-march-cac-cau-be-cua-jo) | Louisa May Alcott | 472 | 77.400₫ |
| [Truyện cổ Andersen - Tập 1](https://gstar-bookstore.vercel.app/sach/truyen-co-andersen-tap-1) | Hans Christian Andersen | 464 | 79.200₫ |
| [Một đêm giông bão - Tập 3](https://gstar-bookstore.vercel.app/sach/mot-dem-giong-bao-tap-3) | Yuichi Kimura, Thùy Cốm | 88 | 27.000₫ |
| [Giamilia - Truyện núi đồi và thảo nguyên](https://gstar-bookstore.vercel.app/sach/giamilia-truyen-nui-doi-va-thao-nguyen) | Chingiz Aitmatov | 464 | 69.300₫ |
| [Siêu trộm quân tử - Arsène Lupin](https://gstar-bookstore.vercel.app/sach/sieu-trom-quan-tu-arsene-lupin) | Maurice Leblanc, Vincent Mallié | 244 | 144.000₫ |
| [Những tấm lòng cao cả](https://gstar-bookstore.vercel.app/sach/nhung-tam-long-cao-ca) | Edmondo De Amicis | 388 | 76.500₫ |

#### Văn học Việt Nam, 13 cuốn

<img src="docs/screenshots/sach-van-hoc-viet-nam.webp" alt="Bìa 13 cuốn văn học việt nam" width="100%">

| Sách | Tác giả | Số trang | Giá bán |
|---|---|:---:|---:|
| [Võ Quảng - Một đời thơ văn](https://gstar-bookstore.vercel.app/sach/vo-quang-mot-doi-tho-van) | Châu Tấn | 424 | 54.000₫ |
| [Những anh hùng trẻ tuổi - Chị Sáu ở Côn Đảo](https://gstar-bookstore.vercel.app/sach/nhung-anh-hung-tre-tuoi-chi-sau-o-con-dao) | Lê Quang Vịnh | 60 | 14.000₫ |
| [Mẹ ơi con muốn bay](https://gstar-bookstore.vercel.app/sach/me-oi-con-muon-bay) | Tống Ngọc Hân | 256 | 27.500₫ |
| [Truyện kinh dị Việt Nam - Bên đường Thiên Lôi](https://gstar-bookstore.vercel.app/sach/truyen-kinh-di-viet-nam-ben-duong-thien-loi) | Thế Lữ | 220 | 34.000₫ |
| [Chuyến du hành xanh biếc](https://gstar-bookstore.vercel.app/sach/chuyen-du-hanh-xanh-biec) | Nguyễn Trí | 148 | 16.000₫ |
| [Người Thăng Long](https://gstar-bookstore.vercel.app/sach/nguoi-thang-long) | Hà Ân | 292 | 60.000₫ |
| [Trên đồi, mở mắt và mơ](https://gstar-bookstore.vercel.app/sach/tren-doi-mo-mat-va-mo) | Văn Thành Lê | 156 | 70.200₫ |
| [Đội thiếu niên du kích Đình Bảng](https://gstar-bookstore.vercel.app/sach/doi-thieu-nien-du-kich-dinh-bang) | Xuân Sách | 316 | 58.500₫ |
| [Những anh hùng trẻ tuổi - Trần Văn Ơn](https://gstar-bookstore.vercel.app/sach/nhung-anh-hung-tre-tuoi-tran-van-on) | Đoàn Giỏi | 120 | 28.800₫ |
| [Người cập rằng hầm xay lúa](https://gstar-bookstore.vercel.app/sach/nguoi-cap-rang-ham-xay-lua) | Mai Long, Nguyễn Công Hoan | 24 | 22.500₫ |
| [Tớ tên là Hy Vọng](https://gstar-bookstore.vercel.app/sach/to-ten-la-hy-vong) | Y Ban | 216 | 54.000₫ |
| [Con chim mất tích](https://gstar-bookstore.vercel.app/sach/con-chim-mat-tich) | Hoàng Kim | 60 | 14.000₫ |
| [Đại náo nhà ông ngoại](https://gstar-bookstore.vercel.app/sach/dai-nao-nha-ong-ngoai) | Nguyễn Xuân Thuỷ | 236 | 58.500₫ |

#### Manga và comic, 10 cuốn

<img src="docs/screenshots/sach-manga-comic.webp" alt="Bìa 10 cuốn manga và comic" width="100%">

| Sách | Tác giả | Số trang | Giá bán |
|---|---|:---:|---:|
| [One Piece Film Strong World - Tập 2](https://gstar-bookstore.vercel.app/sach/one-piece-film-strong-world-tap-2) | Eiichiro Oda | 256 | 69.300₫ |
| [Naruto - Tập 70](https://gstar-bookstore.vercel.app/sach/naruto-tap-70) | Masashi Kishimoto | 208 | 22.500₫ |
| [One Piece - Tập 32](https://gstar-bookstore.vercel.app/sach/one-piece-tap-32) | Eiichiro Oda | 216 | 22.500₫ |
| [Pokemon Special Sun & Moon](https://gstar-bookstore.vercel.app/sach/pokemon-special-sun-moon) | Hidenori Kusaka, Satoshi Yamamoto | 273 | 162.000₫ |
| [Spy x Family tiểu thuyết - Bức chân dung gia đình](https://gstar-bookstore.vercel.app/sach/spy-x-family-tieu-thuyet-buc-chan-dung-gia-dinh) | Tatsuya Endo, Aya Yajima | 212 | 40.500₫ |
| [Spy x Family - Tập 5](https://gstar-bookstore.vercel.app/sach/spy-x-family-tap-5) | Tatsuya Endo | 202 | 22.500₫ |
| [Chú già nuôi mèo ú - Tập 3](https://gstar-bookstore.vercel.app/sach/chu-gia-nuoi-meo-u-tap-3) | Umi Sakurai | 148 | 45.000₫ |
| [Holmes ở Kyoto - Tập 5](https://gstar-bookstore.vercel.app/sach/holmes-o-kyoto-tap-5) | Mai Mochizuki | 376 | 37.500₫ |
| [Dragon Ball Anime Comics - Cuộc chiến giữa các vị thần](https://gstar-bookstore.vercel.app/sach/dragon-ball-anime-comics-cuoc-chien-giua-cac-vi-than) | Akira Toriyama | 356 | 108.000₫ |
| [The Movie Pokémon Koko - Một Khởi Đầu Khác](https://gstar-bookstore.vercel.app/sach/the-movie-pokemon-koko-mot-khoi-dau-khac) | Satoshi Tajiri, Atsuhiro Tomioka, Teruaki Mizuno | 124 | 19.800₫ |

### Mã giảm giá

| Mã | Được giảm | Áp dụng cho | Đơn từ | Số lượt |
|---|---|---|---:|:---:|
| `PDBTS27T03` | 10.000₫ | Mọi đơn hàng | 130.000₫ | 500 |
| `PDBTS04T08` | 50.000₫ | Mọi đơn hàng | 550.000₫ | 100 |
| `PDBTD14T10` | 10%, tối đa 70.000₫ | Mọi đơn hàng | 300.000₫ | 200 |
| `PDBMC01T12` | 20.000₫ | Manga và comic | 210.000₫ | 100 |
| `PDBVN17T10` | Nửa phí giao hàng, tối đa 25.000₫ | Văn học Việt Nam | 150.000₫ | 100 |
| `PDBNN03T07` | 300.000₫ | Văn học nước ngoài | 900.000₫ | 20 |

### Những phần khác

| Dữ liệu | Chi tiết |
|---|---|
| **4 bộ sưu tập** | Đọc cùng con, Kinh điển qua nhiều thế hệ, Sử Việt kể lại, Thế giới manga |
| **4 combo** | Kinh điển cho cả nhà giảm 15%, Manga cuối tuần giảm 12%, Những anh hùng trẻ tuổi giảm 10%, Zoey và Xá xị giảm 10% |
| **1 đợt flash sale** | “Đêm sao giá tốt” gồm 8 cuốn, mỗi cuốn 20 suất, mở ngay khi cài và kéo dài 9 ngày |
| **6 cuốn đọc thử** | Hắc Tuấn Mã, Công chúa nhỏ, Không gia đình, Chuyện rừng xanh, Truyện cổ Andersen, Những tấm lòng cao cả |
| **3 bài viết** | Thói quen đọc hai mươi phút mỗi tối, Lần đầu đọc manga, Giữ sách bền đẹp trong mùa ẩm |
| **Tồn kho và giá vốn** | Mỗi đầu sách có 50 cuốn, cộng 10 cuốn từ một phiếu nhập của “Nhà cung cấp mẫu” với giá nhập ước tính khoảng 65% giá bán |

- Đoạn đọc thử được dịch thẳng từ nguyên tác đã hết hạn bảo hộ bản quyền, không phải bản dịch trong sách đang bán. Trang đầu mỗi phần đọc thử có ghi rõ.
- Báo cáo lãi chỉ đúng sau khi nhập giá vốn thật.
- Không có khách hàng, đơn hàng hay đánh giá dựng sẵn.

## Đưa lên Vercel

<img src="docs/so-do/dua-len-trang-that.svg" alt="Đẩy mã lên nhánh main thì GitHub Actions kiểm tra qua năm bước, cùng lúc Vercel đưa website lên trang thật qua bốn bước" width="100%">

| Bước | Việc cần làm |
|:---:|---|
| **1** | Đăng nhập [vercel.com](https://vercel.com) bằng GitHub, chọn **Add New → Project** và nhập kho mã nguồn này |
| **2** | Trong dự án, mở **Storage**, tạo cơ sở dữ liệu **Neon** (Postgres) ở vùng Singapore và kết nối với dự án. Vercel tự thêm `DATABASE_URL` |
| **3** | Bấm **Redeploy**. Bảng dữ liệu và 40 cuốn sách được tạo trong lúc dựng |
| **4** | Mở `/cai-dat` trên website và tạo tài khoản quản trị ngay, vì ai mở trang này trước cũng có thể tạo |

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

## Công nghệ

| Phần | Dùng gì | Để làm gì |
|---|---|---|
| **Khung ứng dụng** | Next.js 16, React 19, TypeScript | Trang được dựng ở máy chủ, biểu mẫu gọi thẳng hàm ở máy chủ, chuyển trang có hiệu ứng |
| **Giao diện** | Tailwind CSS 4, Lucide | Màu sắc, bố cục, biểu tượng. Sách ba chiều làm bằng CSS, không dùng thư viện 3D |
| **Phông chữ** | Literata, Be Vietnam Pro | Chữ tiếng Việt đủ dấu, có phông tạm khớp số đo để trang không giật |
| **Dữ liệu** | PostgreSQL, Drizzle ORM, Zod | Bảng, truy vấn có kiểu, kiểm tra dữ liệu gửi lên |
| **Chạy trên máy** | PGlite | PostgreSQL nhúng, không cần cài đặt |
| **Ảnh** | sharp, `next/og` | Che bìa sách trong trò chơi, tạo ảnh chia sẻ |
| **Thư, mã QR, Excel** | Nodemailer, uqr, fflate | Gửi email, vẽ mã QR, đọc tệp `.xlsx` |
| **Ứng dụng web** | Service Worker, Web Audio | Cài như ứng dụng, trang khi mất mạng, âm thanh phòng đọc |
| **Kiểm thử** | Vitest, Playwright, axe-core | Nghiệp vụ, thao tác trên Chrome, độ dễ tiếp cận |
| **Vận hành** | Vercel, Neon, GitHub Actions | Máy chủ và cơ sở dữ liệu ở Singapore, kiểm tra mỗi lần đẩy mã |

## Kiến trúc

<img src="docs/so-do/kien-truc.svg" alt="Trình duyệt gọi Next.js trên Vercel qua Server Components, Server Actions và Route Handlers. Cả ba gọi xuống lớp nghiệp vụ, lớp này làm việc với PostgreSQL, thanh toán, vận chuyển và email" width="100%">

Các số trong hình là đường đi của một đơn hàng:

1. Khách bấm đặt hàng, biểu mẫu được gửi đến Server Actions.
2. Server Actions kiểm tra dữ liệu và quyền rồi gọi lớp nghiệp vụ.
3. Lớp nghiệp vụ tính lại giá, trừ kho và tạo đơn trong PostgreSQL.
4. Lớp nghiệp vụ tạo địa chỉ trả tiền đã ký để chuyển khách sang cổng thanh toán.
5. Khách trả tiền xong, cổng thanh toán báo kết quả về bằng webhook.
6. Route Handlers chuyển tin cho lớp nghiệp vụ kiểm tra chữ ký, số tiền rồi ghi vào đơn.
7. Nhân viên bàn giao sách, lớp nghiệp vụ tạo vận đơn bên Giao Hàng Nhanh.
8. Hãng báo từng chặng về, đơn hàng tự đổi trạng thái.
9. Mỗi lần đơn đổi trạng thái, khách nhận được email.
10. Khách mở trang đơn hàng để xem gói sách đang ở đâu.

```text
src/
├─ app/
│  ├─ (shop)/        Các trang cửa hàng
│  ├─ admin/         Trang quản trị
│  └─ api/           IPN, webhook GHN và SePay, đăng nhập Google, cron, xuất tệp
├─ actions/          Xử lý biểu mẫu ở máy chủ
├─ components/       Thành phần giao diện và hiệu ứng
└─ lib/
   ├─ services/      Tài khoản, đơn hàng, kho, vận chuyển, đối soát, đổi trả, trò chơi, kệ sách
   ├─ payments/      VNPay, MoMo, ghi nhận kết quả
   ├─ shipping/      Giao Hàng Nhanh
   └─ db/            Bảng, kết nối, dữ liệu ban đầu
drizzle/             Tệp SQL cập nhật cơ sở dữ liệu
scripts/             Cập nhật, sao lưu, khôi phục dữ liệu
tests/               Kiểm thử nghiệp vụ, kiểm thử trên trình duyệt
docs/                Sơ đồ, biểu đồ và ảnh chụp trong README
.github/workflows/   Kiểm thử mỗi lần đẩy mã, sao lưu hằng tuần
```

## Cơ sở dữ liệu

53 bảng, 358 cột và 55 quan hệ khóa ngoại. Sơ đồ vẽ theo đúng cấu trúc trong [`schema.ts`](src/lib/db/schema.ts). Bấm vào hình để xem cỡ lớn.

[<img src="docs/so-do/tong-the.png" alt="Sơ đồ ERD tổng thể: 53 bảng chia thành 8 nhóm đánh số, nối bằng 55 quan hệ, phía dưới là 18 danh sách giá trị trạng thái" width="100%">](docs/so-do/tong-the.png)

| Ký hiệu | Nghĩa |
|:---:|---|
| PK | Khóa chính |
| FK | Khóa ngoại |
| Hai vạch | Đúng một dòng |
| Vòng tròn và một vạch | Không hoặc một dòng |
| Vòng tròn và chân chim | Không hoặc nhiều dòng |
| Đường liền | Khóa ngoại nằm trong khóa chính của bảng con |
| Đường đứt | Khóa ngoại thường |
| Bảng viền đứt | Bảng của nhóm khác, chỉ ghi vài cột để thấy mối nối |

### Nhóm 1: Tài khoản

[<img src="docs/so-do/1-tai-khoan.png" alt="Sơ đồ ERD nhóm Tài khoản: users nối với sessions, tokens, addresses, notifications, wishlists, cart_items, star_events" width="100%">](docs/so-do/1-tai-khoan.png)

| Bảng | Lưu gì |
|---|---|
| `users` | Khách, nhân viên và quản trị viên, kèm quyền và thiết lập xác thực hai lớp |
| `sessions` | Phiên đăng nhập, chỉ lưu dạng băm |
| `tokens` | Liên kết xác thực email, đặt lại mật khẩu và bước đăng nhập thứ hai |
| `addresses` | Sổ địa chỉ nhận hàng |
| `wishlists` | Sách yêu thích |
| `cart_items` | Giỏ hàng của thành viên |
| `star_events` | Sổ cộng trừ sao thưởng, mỗi dòng một lần thay đổi |
| `notifications` | Thông báo trong tài khoản |

### Nhóm 2 và 3: Sách, nội dung và khuyến mãi

[<img src="docs/so-do/2-3-sach-va-khuyen-mai.png" alt="Sơ đồ ERD nhóm Sách, nội dung và nhóm Khuyến mãi, bảng books nối với previews, collection_books, flash_items, bundle_books" width="100%">](docs/so-do/2-3-sach-va-khuyen-mai.png)

| Bảng | Lưu gì |
|---|---|
| `categories` | Thể loại sách |
| `books` | Sách, giá bán, giá vốn, tồn kho, ngày phát hành |
| `images` | Ảnh bìa do quản trị viên tải lên |
| `previews` | Từng trang đọc thử |
| `collections`, `collection_books` | Bộ sưu tập và sách trong bộ |
| `posts` | Bài viết trong góc đọc sách |
| `flash_sales`, `flash_items` | Đợt flash sale, giá, số suất và số đã bán của từng cuốn |
| `bundles`, `bundle_books` | Combo, phần trăm giảm và sách trong combo |
| `vouchers` | Mã giảm giá, điều kiện và số lượt đã dùng. Mã đổi bằng sao gắn với một tài khoản |

### Nhóm 4 và 5: Đơn hàng, thanh toán, giao hàng và đổi trả

[<img src="docs/so-do/4-5-don-hang-va-doi-tra.png" alt="Sơ đồ ERD nhóm Đơn hàng và nhóm Đổi trả, bảng orders nối với order_items, payments, bank_transactions, shipments, returns" width="100%">](docs/so-do/4-5-don-hang-va-doi-tra.png)

| Bảng | Lưu gì |
|---|---|
| `orders` | Đơn hàng, người nhận, các khoản tiền, trạng thái đơn và thanh toán |
| `order_items` | Sách trong đơn. Tên, giá bán, giá vốn được chép lại lúc mua |
| `order_events` | Nhật ký từng thay đổi của đơn |
| `payments` | Mỗi lần khách sang VNPay hoặc MoMo là một dòng |
| `bank_transactions` | Tiền vào tài khoản do SePay báo về và kết quả khớp đơn |
| `shipments`, `shipment_events` | Vận đơn, mỗi đơn hàng tối đa một, và từng chặng đường |
| `shipping_quotes` | Phí giao đã hỏi hãng vận chuyển |
| `returns` | Yêu cầu đổi trả, lý do, số tiền hoàn |
| `return_items`, `return_images` | Sách trả lại và ảnh khách gửi |

### Nhóm 6: Kho hàng

[<img src="docs/so-do/6-kho-hang.png" alt="Sơ đồ ERD nhóm Kho hàng: suppliers, receipts, receipt_items, stock_moves, stock_alerts" width="100%">](docs/so-do/6-kho-hang.png)

| Bảng | Lưu gì |
|---|---|
| `suppliers` | Nhà cung cấp |
| `receipts`, `receipt_items` | Phiếu nhập, số lượng và giá nhập từng cuốn |
| `stock_moves` | Thẻ kho, mỗi lần tồn kho thay đổi là một dòng |
| `stock_alerts` | Email chờ báo khi sách có hàng trở lại |

### Nhóm 7: Phản hồi, đọc sách và trò chơi

[<img src="docs/so-do/7-phan-hoi-doc-sach.png" alt="Sơ đồ ERD nhóm Phản hồi, đọc sách và trò chơi: reviews, questions, readings, book_views nối với users và books" width="100%">](docs/so-do/7-phan-hoi-doc-sach.png)

| Bảng | Lưu gì |
|---|---|
| `reviews` | Đánh giá, mỗi người một lần cho mỗi cuốn |
| `review_images`, `review_votes` | Ảnh kèm đánh giá và bình chọn hữu ích |
| `questions` | Câu hỏi về sách và câu trả lời của nhà sách |
| `messages` | Góp ý gửi từ trang liên hệ và câu trả lời |
| `book_views` | Sách thành viên đã xem, dùng để gợi ý |
| `readings` | Kệ sách cá nhân: trạng thái, trang đang đọc, ngày bắt đầu, ngày xong |
| `daily_books`, `daily_guesses` | Cuốn sách của mỗi ngày trong trò đoán sách và các lượt đoán |

### Nhóm 8: Vận hành

[<img src="docs/so-do/8-van-hanh.png" alt="Sơ đồ ERD nhóm Vận hành: audit_logs, error_logs, emails, page_views, visitors, search_terms, rate_limits, settings" width="100%">](docs/so-do/8-van-hanh.png)

| Bảng | Lưu gì |
|---|---|
| `audit_logs` | Nhật ký thao tác của nhân viên và quản trị viên |
| `error_logs` | Lỗi của website, gộp các lỗi giống nhau |
| `emails` | Nhật ký gửi thư: người nhận, tiêu đề, kết quả |
| `page_views`, `visitors` | Lượt xem trang và số khách trong ngày |
| `search_terms` | Từ khóa khách tìm và số kết quả |
| `rate_limits` | Số lần thử của các thao tác nhạy cảm |
| `settings` | Cài đặt cửa hàng |

## Xử lý đơn hàng

<img src="docs/so-do/cac-buoc-dat-hang.svg" alt="Sơ đồ tuần tự gồm 12 bước giữa trình duyệt, máy chủ, PostgreSQL và cổng thanh toán, từ lúc gửi giỏ hàng đến trang cảm ơn" width="100%">

Các bước trong khung vàng là một giao dịch cơ sở dữ liệu: hoặc thành công hết, hoặc hủy hết.

<img src="docs/so-do/vong-doi-don-hang.svg" alt="Sơ đồ trạng thái của đơn hàng, thanh toán và đổi trả. Đơn hàng có thể bị hủy ở ba trạng thái đầu" width="100%">

| Tình huống | Website xử lý thế nào |
|---|---|
| Khách sửa giá trong trình duyệt | Máy chủ tính lại giá, phí giao hàng, giảm giá. Khác với tổng tiền khách thấy thì dừng và báo khách kiểm tra |
| Hai người cùng mua cuốn cuối cùng | Dòng sách được khóa khi đặt hàng, chỉ một người mua được. Suất flash sale và lượt dùng mã cũng vậy |
| Cổng thanh toán báo kết quả hai lần | Mỗi giao dịch chỉ được ghi nhận một lần, sau khi kiểm tra chữ ký và số tiền |
| Khách không trả tiền | Đơn VNPay, MoMo tự hủy sau 30 phút, đơn chuyển khoản sau 48 giờ. Sách, suất và lượt dùng mã được trả lại |
| Tiền về khi đơn đã hủy | Đơn được đánh dấu **Chờ hoàn tiền** và khách nhận email |
| Giá nhập thay đổi sau khi bán | Giá vốn được chép vào đơn lúc bán, nên báo cáo cũ không đổi |
| Kiểm tra lại tồn kho | Mỗi lần tồn kho thay đổi là một dòng thẻ kho, ghi trong cùng giao dịch. Tổng thẻ kho luôn bằng số tồn |
| Tin của hãng vận chuyển lặp lại hoặc đến sai thứ tự | Không làm đổi kết quả |
| Cộng sao | Chỉ cộng khi đơn giao xong, mỗi đơn một lần. Số sao là tổng của sổ ghi cộng trừ, không phải một con số sửa tay |

## Bảo mật

| Nguy cơ | Cách phòng |
|---|---|
| **Lộ mật khẩu** | Mật khẩu băm bằng scrypt. Phiên đăng nhập và liên kết đặt lại mật khẩu chỉ lưu dạng băm |
| **Kẻ khác biết mật khẩu** | Xác thực hai lớp theo RFC 6238, kèm 8 mã dự phòng. Mỗi mã chỉ dùng được một lần |
| **Đánh cắp phiên, chèn mã độc** | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Có Content-Security-Policy |
| **Vượt quyền** | Quyền được kiểm tra ở máy chủ cho từng trang, từng thao tác, và được ghi nhật ký |
| **Giả tin báo đã trả tiền** | Webhook thanh toán và vận chuyển phải đúng chữ ký hoặc khóa riêng |
| **Xem trộm đơn của khách vãng lai** | Cần khóa ngẫu nhiên trong liên kết hoặc đúng cặp mã đơn và email |
| **Tải tệp độc hại lên** | Ảnh được kiểm tra theo nội dung thật của tệp, tối đa 2 MB |
| **Theo dõi người dùng** | Thống kê truy cập không dùng cookie, khách được đếm bằng mã băm đổi mỗi ngày |

Giới hạn số lần thử, tính theo địa chỉ mạng hoặc tài khoản:

| Thao tác | Tối đa | Trong |
|---|:---:|:---:|
| Đăng nhập sai một tài khoản | 5 lần | 5 phút |
| Nhập mã xác thực hai lớp | 6 lần | 10 phút |
| Đăng ký | 10 lần | 1 giờ |
| Xin đặt lại mật khẩu cho một email | 3 lần | 1 giờ |
| Đặt hàng | 20 đơn | 1 giờ |
| Tra cứu đơn | 10 lần | 10 phút |
| Gửi góp ý | 5 lần | 1 giờ |
| Đặt câu hỏi về sách | 6 câu | 1 giờ |

## Tốc độ

<img src="docs/bieu-do/toc-do.png" alt="Điểm Lighthouse trên điện thoại: trang chủ từ 69 lên 92, danh mục từ 91 lên 97, chi tiết sách từ 89 lên 93, tường sách 99. Trên máy tính cả bốn trang đạt 100, dễ tiếp cận, thực hành tốt và SEO đều 100" width="100%">

Mỗi trang đo một lần trên trang thật ngày 24/12/2026. Điểm có thể lệch vài đơn vị giữa các lần đo.

Trang nhanh hơn nhờ ảnh bìa có bản nhỏ cho điện thoại, phông chữ chỉ tải phần cần dùng, khối nặng ở dưới chỉ dựng khi khách sắp cuộn tới, tuyết và bụi sao chỉ chạy khi trình duyệt rảnh.

## Kiểm thử

<img src="docs/bieu-do/kiem-thu.png" alt="70 ca kiểm thử nghiệp vụ: kho, giao hàng, đổi trả 17; đơn hàng, thanh toán 17; tài khoản, phân quyền 11; đoán sách, kệ sách 10; khuyến mãi, giỏ hàng 10; nhiều người cùng lúc 5" width="75%">

| Lớp | Lệnh | Kiểm tra gì |
|---|---|---|
| **Kiểu và quy tắc mã** | `npm run typecheck`, `npm run lint` | Sai kiểu dữ liệu, lỗi thường gặp của React |
| **Nghiệp vụ, 70 ca** | `npm test` | Chữ ký VNPay, MoMo, SePay, tiền về muộn, combo, giá vốn, đổi trả, xác thực hai lớp, trò đoán sách, kệ sách, sao lưu rồi khôi phục. Chạy trên PostgreSQL thật |
| **Nhiều người cùng lúc** | nằm trong `npm test` | 12 khách mua 3 cuốn cuối cùng, 10 khách tranh 4 suất flash sale, bấm hoàn tiền nhiều lần |
| **Trên Chrome, 17 ca** | `npm run test:trinh-duyet` | Mua sách, đăng ký, tường sách, đoán sách, bảng lệnh, độ dễ tiếp cận và bề rộng của 10 trang chính |
| **Trước khi phát hành** | chạy tay | 257 bước của khách, nhân viên và quản trị viên. 74 trang quét bằng axe-core ở cả giao diện sáng và tối, từ 320 px đến 1440 px |

GitHub Actions tự chạy bốn lớp đầu mỗi lần đẩy mã lên `main`.

VNPay, MoMo, SePay, Giao Hàng Nhanh, Google và dịch vụ AI được kiểm thử trên máy chủ giả lập dựng theo tài liệu của từng bên. **Chưa có lần nào chạy qua hệ thống thật**, vì mỗi dịch vụ cần khóa của tài khoản riêng.

## Hạn chế

- Website tính và ghi nhận tiền hoàn, còn việc chuyển tiền cho khách do nhân viên làm.
- Lãi gộp chưa trừ phí trả cho hãng vận chuyển và chi phí khác.
- Chưa xuất hóa đơn điện tử.
- Hiệu ứng theo nhịp cuộn cần trình duyệt mới. Trình duyệt cũ hiện nội dung ngay, không có hiệu ứng này.

## Sơ đồ và biểu đồ

- Sơ đồ vẽ bằng [draw.io](https://app.diagrams.net). Muốn sửa thì mở [`quy-trinh.drawio`](docs/so-do/quy-trinh.drawio) hoặc [`co-so-du-lieu.drawio`](docs/so-do/co-so-du-lieu.drawio), mỗi sơ đồ nằm ở một trang.
- Biểu đồ vẽ bằng Matplotlib và seaborn trong notebook [`bieu-do.ipynb`](docs/bieu-do/bieu-do.ipynb).

## Tác giả

**Nguyễn Lê Nguyên Khánh**<br>
GitHub: [@Khanhnlenguyen](https://github.com/Khanhnlenguyen)
