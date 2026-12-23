/** Hạng thành viên đặt theo tên các ngôi sao. Xét theo tổng tiền sách đã nhận trong 12 tháng. */
export const TIERS = [
  { key: 'mai', name: 'Sao Mai', from: 0, rate: 1, perk: 'Tích 1 sao cho mỗi 1.000₫ tiền sách' },
  { key: 'hom', name: 'Sao Hôm', from: 500_000, rate: 1.25, perk: 'Tích nhanh hơn 25%' },
  { key: 'bac-dau', name: 'Bắc Đẩu', from: 2_000_000, rate: 1.5, perk: 'Tích nhanh hơn 50%' },
] as const;
export type Tier = (typeof TIERS)[number];

export const tierOf = (spent: number): Tier => TIERS.findLast(t => spent >= t.from) ?? TIERS[0];
export const nextTier = (spent: number): Tier | undefined => TIERS.find(t => t.from > spent);

/** Quà đổi bằng sao: tạo một mã giảm giá riêng, dùng trong 30 ngày */
export const REWARDS = [
  { key: 'giam-10', stars: 150, label: 'Giảm 10.000₫', kind: 'fixed', value: 10_000, minOrder: 50_000 },
  { key: 'mien-ship', stars: 300, label: 'Miễn phí giao hàng', kind: 'ship', value: 100, minOrder: 100_000 },
  { key: 'giam-50', stars: 650, label: 'Giảm 50.000₫', kind: 'fixed', value: 50_000, minOrder: 200_000 },
] as const;

/** Sao nhận được khi điểm danh ngày thứ 1 đến thứ 7 liên tiếp */
export const CHECKIN = [5, 5, 10, 10, 15, 15, 30] as const;
export const REVIEW_STARS = 20;
