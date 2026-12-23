import { listOrders } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '@/lib/order-status';
import { formatDateTime } from '@/lib/text';

/** Thêm dấu nháy trước = + - @ để Excel không chạy nội dung khách nhập như công thức */
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export async function GET() {
  await requireAdmin();
  const { items } = await listOrders({ limit: 10_000 });
  const rows = [
    ['Mã đơn', 'Ngày đặt', 'Người nhận', 'Điện thoại', 'Email', 'Địa chỉ', 'Trạng thái', 'Cách thanh toán', 'Thanh toán', 'Tiền sách', 'Phí giao', 'Giảm giá', 'Tổng tiền'],
    ...items.map(o => [o.code, formatDateTime(o.createdAt), o.receiver, o.phone, o.email, o.address, ORDER_STATUS[o.status], PAYMENT_METHOD[o.paymentMethod], PAYMENT_STATUS[o.paymentStatus], o.subtotal, o.shipping, o.discount, o.total]),
  ];
  return new Response(`\uFEFF${rows.map(r => r.map(cell).join(',')).join('\r\n')}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="don-hang.csv"', 'Cache-Control': 'no-store' },
  });
}
