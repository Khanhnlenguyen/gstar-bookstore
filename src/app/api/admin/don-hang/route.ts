import { listOrders } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { csvFile } from '@/lib/csv';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '@/lib/order-status';
import { formatDateTime } from '@/lib/text';

export async function GET() {
  await requireStaff('don-hang');
  const { items } = await listOrders({ limit: 10_000 });
  return csvFile('don-hang.csv', [
    ['Mã đơn', 'Ngày đặt', 'Người nhận', 'Điện thoại', 'Email', 'Địa chỉ', 'Trạng thái', 'Cách thanh toán', 'Thanh toán', 'Tiền sách', 'Giảm combo', 'Phí giao', 'Giảm giá', 'Tổng tiền', 'Đã hoàn'],
    ...items.map(o => [o.code, formatDateTime(o.createdAt), o.receiver, o.phone, o.email, o.address, ORDER_STATUS[o.status], PAYMENT_METHOD[o.paymentMethod], PAYMENT_STATUS[o.paymentStatus], o.subtotal, o.bundleDiscount, o.shipping, o.discount, o.total, o.refunded]),
  ]);
}
