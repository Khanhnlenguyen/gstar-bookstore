import type { Metadata } from 'next';
import { renderSVG } from 'uqr';
import { TwoFactorOff, TwoFactorSetup } from '@/components/two-factor';
import { requireUser } from '@/lib/auth';
import { formatDate } from '@/lib/text';
import { newTotpSecret, totpUri } from '@/lib/totp';

export const metadata: Metadata = { title: 'Bảo mật' };

export default async function SecurityPage() {
  const user = await requireUser('/tai-khoan/bao-mat');
  const secret = newTotpSecret();
  return (
    <>
      <h1 className="text-3xl">Xác thực hai lớp</h1>
      <p className="mt-3 mb-8 max-w-2xl text-ink-soft">Người khác biết mật khẩu của bạn cũng không vào được tài khoản nếu không có điện thoại của bạn.</p>
      {user.totpEnabledAt ? <TwoFactorOff since={formatDate(user.totpEnabledAt)} left={user.recoveryCodes.length} /> : <TwoFactorSetup secret={secret} qr={renderSVG(totpUri(secret, user.email), { border: 0 })} />}
    </>
  );
}
