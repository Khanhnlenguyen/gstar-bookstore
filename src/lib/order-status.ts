import type { Order } from './db/schema';

export type OrderStatus = Order['status'];
export type PaymentStatus = Order['paymentStatus'];
export type PaymentMethod = Order['paymentMethod'];

export const ORDER_STATUS: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', completed: 'Đã giao', cancelled: 'Đã hủy',
};
export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', refund_needed: 'Chờ hoàn tiền', refunded: 'Đã hoàn tiền',
};
export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  cod: 'Thanh toán khi nhận hàng', bank: 'Chuyển khoản VietQR', vnpay: 'VNPay', momo: 'Ví MoMo',
};
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'], confirmed: ['shipping', 'cancelled'], shipping: ['completed', 'cancelled'], completed: [], cancelled: [],
};

/** Nhãn nút ở trang quản trị. Đơn đang giao mà hủy nghĩa là giao không thành công. */
export const nextLabel = (from: OrderStatus, to: OrderStatus) =>
  to === 'cancelled' ? (from === 'shipping' ? 'Giao không thành công' : 'Hủy đơn') : { pending: '', confirmed: 'Xác nhận đơn', shipping: 'Chuyển sang đang giao', completed: 'Đã giao xong' }[to];

export type ReturnStatus = 'requested' | 'approved' | 'received' | 'done' | 'rejected' | 'cancelled';
export const RETURN_STATUS: Record<ReturnStatus, string> = {
  requested: 'Chờ duyệt', approved: 'Chờ khách gửi sách', received: 'Đã nhận lại sách', done: 'Hoàn tất', rejected: 'Từ chối', cancelled: 'Khách đã rút',
};
export const RETURN_REASON = { 'loi-in': 'Sách lỗi in, thiếu trang', 'hu-hong': 'Sách hỏng khi giao', 'giao-sai': 'Giao sai sách', 'doi-y': 'Đổi ý, sách còn nguyên' } as const;
export type ReturnReason = keyof typeof RETURN_REASON;
/** Số ngày được yêu cầu đổi trả, tính từ lúc giao xong */
export const RETURN_DAYS = 7;
