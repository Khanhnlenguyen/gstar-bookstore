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
  pending: ['confirmed', 'cancelled'], confirmed: ['shipping', 'cancelled'], shipping: ['completed'], completed: [], cancelled: [],
};
