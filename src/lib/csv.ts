/** Thêm dấu nháy trước = + - @ để Excel không chạy nội dung khách nhập như công thức */
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export const csvFile = (name: string, rows: (string | number)[][]) => new Response(`\uFEFF${rows.map(r => r.map(cell).join(',')).join('\r\n')}`, {
  headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store' },
});
