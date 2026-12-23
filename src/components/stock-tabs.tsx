import Link from 'next/link';

/** Các trang con của kho hàng */
export function StockTabs({ at }: { at: 'ton' | 'phieu' | 'ncc' }) {
  return <nav aria-label="Kho hàng" className="mb-6 flex gap-1 overflow-x-auto">{([['ton', '/admin/kho', 'Tồn kho'], ['phieu', '/admin/kho/phieu-nhap', 'Phiếu nhập'], ['ncc', '/admin/kho/nha-cung-cap', 'Nhà cung cấp']] as const).map(([key, href, label]) => <Link key={key} href={href} aria-current={key === at ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap ${key === at ? 'bg-night text-white dark:bg-star dark:text-night' : 'bg-card hover:bg-star-soft'}`}>{label}</Link>)}</nav>;
}
