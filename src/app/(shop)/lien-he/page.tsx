import type { Metadata } from 'next';
import { contactAction } from '@/actions/shop';
import { ActionForm, Field, SubmitButton, TextField } from '@/components/form';
import { PageTitle } from '@/components/ui';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Liên hệ' };

export default async function ContactPage() {
  const user = await getUser();
  return (
    <div className="wrap max-w-2xl pt-12">
      <PageTitle note="Hỏi về đơn hàng, góp ý hoặc đề nghị nhà sách nhập thêm đầu sách. Câu trả lời được gửi qua email.">Liên hệ</PageTitle>
      <ActionForm action={contactAction} className="panel grid gap-4 sm:grid-cols-2 sm:p-8!" resetOnSuccess inlineSuccess>
        <Field name="name" label="Họ tên" defaultValue={user?.name} autoComplete="name" wrapClass="sm:col-span-2" />
        <Field name="email" label="Email" type="email" defaultValue={user?.email} autoComplete="email" />
        <Field name="phone" label="Số điện thoại (không bắt buộc)" type="tel" defaultValue={user?.phone} autoComplete="tel" />
        <TextField name="content" label="Nội dung" rows={6} maxLength={3000} wrapClass="sm:col-span-2" />
        <div aria-hidden className="absolute -left-[999rem]"><label>Để trống ô này<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div className="sm:col-span-2"><SubmitButton>Gửi</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
