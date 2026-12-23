# Hướng dẫn đóng góp

Cảm ơn bạn đã muốn góp sức cho G-STAR Bookstore. Bạn không cần viết mã mới giúp được: báo một lỗi, sửa một câu khó hiểu trong README hay góp ý giao diện đều có ích.

## Chạy thử trên máy

Bạn cần [Node.js](https://nodejs.org) 20.9 trở lên. Không cần cài cơ sở dữ liệu và không cần tạo `.env.local`.

```bash
git clone https://github.com/Khanhnlenguyen/gstar-bookstore.git
cd gstar-bookstore
npm install
npm run dev
```

1. Mở <http://localhost:3000>. Lần đầu sẽ chậm hơn vì website đang tạo dữ liệu mẫu.
2. Mở <http://localhost:3000/cai-dat> để tạo tài khoản quản trị trên máy bạn.
3. Muốn làm lại từ đầu thì tắt website, xóa thư mục `.data` rồi chạy lại `npm run dev`.

Khi chưa có khóa, các cổng thanh toán, giao hàng và đăng nhập Google tự tắt, còn nội dung email hiện trong cửa sổ dòng lệnh. Muốn thử phần nào, xem [Kết nối dịch vụ](README.md#kết-nối-dịch-vụ).

## Báo lỗi

Mở một [issue](https://github.com/Khanhnlenguyen/gstar-bookstore/issues/new) và ghi:

- Bạn đã bấm gì, theo thứ tự.
- Bạn mong thấy gì và thực tế thấy gì.
- Trình duyệt, kích thước màn hình và ảnh chụp nếu là lỗi giao diện.

Đừng gửi mật khẩu, khóa dịch vụ hay thông tin khách hàng thật.

## Gửi thay đổi

1. Tạo nhánh mới từ `main`, đặt tên theo việc đang làm, ví dụ `sua-nut-gio-hang`.
2. Mỗi pull request chỉ làm một việc.
3. Chạy đủ ba lệnh trước khi gửi:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   ```

4. Mở pull request, ghi thay đổi gì và vì sao. Nếu sửa giao diện, kèm ảnh trước và sau.

GitHub Actions sẽ chạy lại ba lệnh này và dựng thử website.

## Khi sửa mã

| Bạn sửa | Nhớ làm |
|---|---|
| Giao diện | Xem ở cả nền sáng và nền tối, ở màn hình rộng 320 px, và thử dùng chỉ bằng bàn phím |
| Giá, kho, đơn hàng, thanh toán | Thêm ca kiểm thử trong `tests/` |
| `src/lib/db/schema.ts` | Chạy `npm run db:generate` và gửi kèm tệp mới trong `drizzle/` |
| Chữ hiện cho khách | Viết tiếng Việt có dấu, ngắn và rõ |

Cách sắp xếp thư mục nằm ở phần [Kiến trúc](README.md#kiến-trúc).

## Góp ý ngay trên pull request

Ở thẻ **Files changed**, bấm dấu **+** cạnh một dòng rồi chọn **Add a suggestion** để đề xuất câu chữ hoặc mã thay thế. Khi đề xuất được nhận, GitHub ghi bạn là đồng tác giả.
