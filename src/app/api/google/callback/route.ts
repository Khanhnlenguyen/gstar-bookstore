import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { enter } from '@/lib/auth';
import { safeEqual } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { googleConfig, siteUrl } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { googleProfile, signInWithGoogle } from '@/lib/services/google';
import { safePath } from '@/lib/text';

export async function GET(request: Request) {
  const config = googleConfig();
  const query = new URL(request.url).searchParams;
  const jar = await cookies();
  let saved: { state?: string; nonce?: string; verifier?: string; next?: string } = {};
  try { saved = JSON.parse(jar.get('gstar_google')?.value ?? '{}'); } catch { /* cookie hỏng */ }
  jar.delete({ name: 'gstar_google', path: '/api/google' });
  const code = query.get('code');
  if (!config || !code || !saved.state || !saved.nonce || !saved.verifier || !safeEqual(query.get('state') ?? '', saved.state)) redirect(`/dang-nhap?google=${query.get('error') === 'access_denied' ? 'huy' : 'loi'}`);
  let target = '/dang-nhap?google=loi';
  try {
    const profile = await googleProfile(config, { code, verifier: saved.verifier, nonce: saved.nonce, redirectUri: `${siteUrl()}/api/google/callback` });
    const user = await signInWithGoogle(await getDb(), profile);
    target = await enter(user, safePath(saved.next, ''));
  } catch (error) {
    if (!(error instanceof UserError)) console.error('Đăng nhập Google lỗi:', error);
    else if (error.message.includes('khóa')) target = '/dang-nhap?google=khoa';
  }
  redirect(target);
}
