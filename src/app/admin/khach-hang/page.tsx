import type { Metadata } from 'next';
import { userAction } from '@/actions/admin';
import { staffRoleAction } from '@/actions/ops';
import { StarForm } from '@/components/admin-forms';
import { ActionForm, SubmitButton } from '@/components/form';
import { Empty, Pager } from '@/components/ui';
import { listUsers, starBalances } from '@/lib/admin-queries';
import { requireStaff } from '@/lib/auth';
import { formatDate, money } from '@/lib/text';

export const metadata: Metadata = { title: 'Khách hàng' };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireStaff('khach-hang');
  const query = await searchParams;
  const q = query.q?.slice(0, 80);
  const data = await listUsers({ q, page: Number.parseInt(query.trang ?? '1') || 1 });
  const stars = await starBalances(data.items.map(u => u.id));
  const action = (id: number, change: string, label: string, question: string) => <ActionForm action={userAction} confirm={question}><input type="hidden" name="id" value={id} /><input type="hidden" name="change" value={change} /><SubmitButton className="btn-line btn-small">{label}</SubmitButton></ActionForm>;
  return (
    <>
      <h1 className="mb-6 text-3xl">Khách hàng</h1>
      <form className="mb-5 flex max-w-md gap-2"><input type="search" name="q" defaultValue={q} placeholder="Tên, email hoặc số điện thoại" aria-label="Tìm khách hàng" className="input" /><button className="btn btn-dark">Tìm</button></form>
      {data.items.length ? <div className="relative overflow-x-auto rounded-2xl border border-line bg-card"><table className="table-admin">
        <thead><tr><th>Khách hàng</th><th>Điện thoại</th><th>Ngày tạo</th><th className="text-right">Số đơn</th><th className="text-right">Đã mua</th><th>Sao</th><th>Vai trò</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
        <tbody>{data.items.map(u => <tr key={u.id} className={u.locked ? 'bg-mist' : ''}>
          <td><b>{u.name}</b><span className="block text-ink-soft">{u.email}{!u.verified && ' (chưa xác thực)'}</span></td><td>{u.phone}</td><td>{formatDate(u.createdAt)}</td><td className="text-right">{u.orders}</td><td className="text-right whitespace-nowrap tabular-nums">{money(u.spent)}</td>
          <td><button type="button" popoverTarget={`sao-${u.id}`} aria-label={`Cộng hoặc trừ sao của ${u.name}`} className="link tabular-nums">{(stars.get(u.id) ?? 0).toLocaleString('vi-VN')}</button>
            <div id={`sao-${u.id}`} popover="auto" className="panel m-auto w-[min(30rem,92vw)] text-ink shadow-2xl backdrop:bg-night/50"><h2 className="mb-4 text-xl">Sao thưởng của {u.name}</h2><StarForm id={u.id} name={u.name} /></div></td>
          <td className="whitespace-nowrap">{{ admin: 'Quản trị viên', staff: 'Nhân viên', customer: 'Khách hàng' }[u.role]}{u.locked && ', đã khóa'}</td>
          <td>{u.id === me.id ? <span className="text-ink-soft">Bạn</span> : me.role === 'admin' && <div className="flex justify-end gap-2">{u.role === 'customer' && <ActionForm action={staffRoleAction} confirm={`Chuyển ${u.name} thành nhân viên?`}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="change" value="hire" /><SubmitButton className="btn-line btn-small">Chuyển thành nhân viên</SubmitButton></ActionForm>}{u.role === 'admin' ? action(u.id, 'demote', 'Bỏ quyền quản trị', `Bỏ quyền quản trị của ${u.name}?`) : action(u.id, 'promote', 'Cấp quyền quản trị', `Cho ${u.name} toàn quyền quản trị?`)}{u.locked ? action(u.id, 'unlock', 'Mở khóa', `Mở khóa ${u.name}?`) : action(u.id, 'lock', 'Khóa', `Khóa tài khoản ${u.name}?`)}</div>}</td></tr>)}</tbody>
      </table></div> : <Empty title="Không tìm thấy khách hàng" />}
      <Pager page={data.page} pages={data.pages} href={p => `/admin/khach-hang?${new URLSearchParams({ ...(q ? { q } : {}), trang: String(p) })}`} />
    </>
  );
}
