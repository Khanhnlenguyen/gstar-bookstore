import { requireAdmin } from '@/lib/auth';
import { csvFile } from '@/lib/csv';
import { getDb } from '@/lib/db';
import { salesReport } from '@/lib/services/insight';

export async function GET(request: Request) {
  await requireAdmin();
  const days = [7, 30, 90].find(n => String(n) === new URL(request.url).searchParams.get('ngay')) ?? 30;
  const report = await salesReport(await getDb(), days);
  return csvFile(`bao-cao-${days}-ngay.csv`, [['Ngày', 'Số đơn', 'Doanh thu', 'Lãi gộp', 'Lượt khách'], ...report.days.map(d => [d.day, d.orders, d.revenue, d.profit, d.visitors]), ['Tổng', report.total.orders, report.total.revenue, report.total.profit, report.total.visits]]);
}
