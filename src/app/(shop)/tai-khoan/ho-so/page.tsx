import type { Metadata } from 'next';
import { passwordAction, profileAction } from '@/actions/account';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { requireUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default async function ProfilePage() {
  const user = await requireUser('/tai-khoan/ho-so');
  return (
    <div className="max-w-md space-y-12">
      <section>
        <h1 className="mb-6 text-3xl">Hồ sơ</h1>
        <ActionForm action={profileAction} className="space-y-4">
          <Field name="name" label="Họ tên" defaultValue={user.name} autoComplete="name" />
          <Field name="phone" label="Số điện thoại" type="tel" defaultValue={user.phone} autoComplete="tel" />
          <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="marketing" defaultChecked={user.marketing} className="mt-0.5 size-4 accent-emerald dark:accent-star" />Nhận email khi có ưu đãi hoặc khi để quên sách trong giỏ</label>
          <SubmitButton>Lưu thông tin</SubmitButton>
        </ActionForm>
      </section>
      <section>
        <h2 className="mb-6 text-2xl">Đổi mật khẩu</h2>
        {!user.passwordHash && <p className="mb-4 rounded-xl bg-star-soft px-4 py-3 text-sm">Bạn đang đăng nhập bằng Google và chưa có mật khẩu. Hãy đăng xuất rồi bấm “Quên mật khẩu” nếu muốn đặt mật khẩu.</p>}
        <ActionForm action={passwordAction} className="space-y-4" resetOnSuccess>
          <Field name="current" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" />
          <Field name="password" label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có cả chữ và số" />
          <Field name="confirm" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
          <SubmitButton>Đổi mật khẩu</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
}
