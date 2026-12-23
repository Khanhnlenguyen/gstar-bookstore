import type { Metadata } from 'next';
import { Empty, Pager } from '@/components/ui';
import { listAudit, listStaff } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';
import { formatDateTime } from '@/lib/text';

export const metadata: Metadata = { title: 'Nhật ký' };

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const query = await searchParams;
  const who = Number(query.nguoi) || undefined;
  const [data, team] = await Promise.all([listAudit({ who, page: Number.parseInt(query.trang ?? '1') || 1 }), listStaff()]);
  return (
    <>
      <h1 className="mb-2 text-3xl">Nhật ký</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Mọi thay đổi trong trang quản trị được ghi lại và giữ trong một năm.</p>
      <form className="mb-5 flex flex-wrap gap-3"><select name="nguoi" defaultValue={who ?? ''} aria-label="Lọc theo người làm" className="input w-auto"><option value="">Mọi người</option>{team.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select><button className="btn btn-dark">Lọc</button></form>
      {data.items.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin"><thead><tr><th>Thời gian</th><th>Người làm</th><th>Việc</th><th>Chi tiết</th><th>Địa chỉ mạng</th></tr></thead><tbody>{data.items.map(l => <tr key={l.id}><td className="whitespace-nowrap">{formatDateTime(l.createdAt)}</td><td className="whitespace-nowrap">{l.userName}</td><td className="font-semibold whitespace-nowrap">{l.action}</td><td className="min-w-60 break-words">{l.detail}</td><td className="whitespace-nowrap text-ink-soft">{l.ip}</td></tr>)}</tbody></table></div> : <Empty title="Chưa có thao tác nào" />}
      <Pager page={data.page} pages={data.pages} href={p => `/admin/nhat-ky?${new URLSearchParams({ ...(who ? { nguoi: String(who) } : {}), trang: String(p) })}`} />
    </>
  );
}
