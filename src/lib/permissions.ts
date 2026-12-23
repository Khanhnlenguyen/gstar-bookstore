/** Việc giao được cho nhân viên. Cài đặt, báo cáo, nhân viên, nhật ký và sao lưu chỉ dành cho quản trị viên. */
export const PERMISSIONS = {
  'don-hang': ['Đơn hàng', 'Xử lý đơn, vận đơn, chuyển khoản, đổi trả'],
  'kho': ['Sách và kho', 'Sửa sách, nhập hàng, kiểm kho'],
  'khuyen-mai': ['Khuyến mãi', 'Flash sale, mã giảm giá, combo'],
  'noi-dung': ['Nội dung', 'Bộ sưu tập, bài viết, đánh giá, hỏi đáp'],
  'khach-hang': ['Khách hàng', 'Xem khách hàng, trả lời góp ý'],
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const PERMISSION_KEYS = Object.keys(PERMISSIONS) as Permission[];

type Person = { role: 'customer' | 'staff' | 'admin'; permissions: string[] };
export const can = (user: Person, permission: Permission) => user.role === 'admin' || (user.role === 'staff' && user.permissions.includes(permission));
export const isTeam = (user: Person) => user.role === 'admin' || user.role === 'staff';
