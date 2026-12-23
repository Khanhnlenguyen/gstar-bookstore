import type { Metadata } from 'next';
import { staffRoleAction } from '@/actions/ops';
import { ActionForm, SubmitButton } from '@/components/form';
import { StaffForm } from '@/components/ops-forms';
import { listStaff } from '@/lib/admin-queries';
import { requireAdmin } from '@/lib/auth';

import { formatDate } from '@/lib/text';

export const metadata: Metadata = { title: 'Nhân viên' };

export default async function StaffPage() {
  const me = await requireAdmin();
  const list = await listStaff();
  const action = (id: number, change: string, label: string, question: string) => <ActionForm action={staffRoleAction} confirm={question}><input type="hidden" name="id" value={id} /><input type="hidden" name="change" value={change} /><SubmitButton className="btn-line btn-small">{label}</SubmitButton></ActionForm>;
  return (
    <>
      <h1 className="mb-2 text-3xl">Nhân viên</h1>
      <p className="mb-6 max-w-2xl text-ink-soft">Nhân viên chỉ thấy và làm được phần việc được giao. Báo cáo, cài đặt, sao lưu và trang này chỉ dành cho quản trị viên.</p>
      <div className="space-y-3">{list.map(u => (
        <details key={u.id} className={`panel ${u.locked ? 'bg-mist!' : ''}`}>
          <summary className="flex flex-wrap items-center gap-x-4 gap-y-1"><b className="text-lg">{u.name}</b><span className="text-sm text-ink-soft">{u.email}</span><span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${u.role === 'admin' ? 'bg-star text-night' : 'bg-mist'}`}>{u.role === 'admin' ? 'Quản trị viên' : 'Nhân viên'}</span><span className={`text-sm sm:ml-auto ${u.totpEnabledAt ? 'text-leaf' : 'text-ruby'}`}>{u.totpEnabledAt ? 'Đã bật xác thực hai lớp' : 'Chưa bật xác thực hai lớp'}</span></summary>
          <div className="mt-4 space-y-5 border-t border-line pt-4">
            {u.role === 'staff' ? <StaffForm key={u.permissions.join()} staff={{ id: u.id, name: u.name, permissions: u.permissions }} /> : <p className="text-sm text-ink-soft">Làm được mọi việc. Tham gia từ {formatDate(u.createdAt)}.</p>}
            {u.id !== me.id && <div className="flex flex-wrap gap-3">{u.role === 'staff' && action(u.id, 'leave', 'Thôi làm nhân viên', `Chuyển ${u.name} về tài khoản khách hàng?`)}{u.totpEnabledAt && action(u.id, 'reset-2fa', 'Tắt xác thực hai lớp', `${u.name} mất điện thoại? Chỉ tắt khi bạn đã chắc chắn đúng người.`)}</div>}
          </div>
        </details>
      ))}</div>
      <h2 className="mt-10 mb-3 text-xl">Thêm nhân viên</h2>
      <div className="panel"><StaffForm /></div>
    </>
  );
}
