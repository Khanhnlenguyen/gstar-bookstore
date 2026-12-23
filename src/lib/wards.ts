import list from './wards.json';
import type { PROVINCES } from './provinces';

type Province = (typeof PROVINCES)[number];
const WARDS = list as Record<string, string[]>;

/** 3.321 phường, xã, đặc khu sau sắp xếp năm 2025. Chỉ đọc ở máy chủ vì danh sách nặng gần 100 KB. */
export const wardsOf = (province: string): string[] => Object.hasOwn(WARDS, province) ? WARDS[province]! : [];
export const isWard = (province: Province | string, ward: string) => wardsOf(province).includes(ward);
