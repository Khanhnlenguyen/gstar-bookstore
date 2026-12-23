import type { Metadata } from 'next';
import { settingsAction } from '@/actions/admin';
import { ActionForm, Field, SelectField, SubmitButton } from '@/components/form';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Cài đặt' };

export default async function AdminSettings() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <h1 className="mb-6 text-3xl">Cài đặt cửa hàng</h1>
      <ActionForm action={settingsAction} className="panel grid max-w-2xl gap-5 sm:grid-cols-2">
        <Field name="shippingFee" label="Phí giao hàng (₫)" type="number" min={0} defaultValue={s.shippingFee} />
        <Field name="freeShippingFrom" label="Miễn phí giao hàng từ (₫)" type="number" min={0} defaultValue={s.freeShippingFrom} hint="Nhập 0 nếu không miễn phí" />
        <Field name="giftFee" label="Phí gói quà mỗi đơn (₫)" type="number" min={0} defaultValue={s.giftFee} />
        <SelectField name="season" label="Hiệu ứng theo mùa" defaultValue={s.season} hint="Tự động: tuyết và dây đèn từ 10/12, hoa và đèn lồng dịp Tết"><option value="tu-dong">Tự động theo ngày</option><option value="noel">Giáng sinh</option><option value="tet">Tết</option><option value="tat">Tắt</option></SelectField>
        <Field name="announcement" label="Thông báo đầu trang" defaultValue={s.announcement} maxLength={150} hint="Bỏ trống để hiện mức miễn phí giao hàng" wrapClass="sm:col-span-2" />
        <Field name="contactEmail" label="Email liên hệ" type="email" defaultValue={s.contactEmail} hint="Hiện ở chân trang" />
        <Field name="contactPhone" label="Điện thoại liên hệ" defaultValue={s.contactPhone} hint="Hiện ở chân trang" />
        <div><SubmitButton>Lưu cài đặt</SubmitButton></div>
      </ActionForm>
    </>
  );
}
