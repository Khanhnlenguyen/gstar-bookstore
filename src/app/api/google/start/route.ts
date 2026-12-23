import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { newToken } from '@/lib/crypto';
import { googleConfig, siteUrl } from '@/lib/env';
import { googleAuthUrl } from '@/lib/services/google';
import { safePath } from '@/lib/text';

export async function GET(request: Request) {
  const config = googleConfig();
  if (!config) redirect('/dang-nhap');
  const [state, nonce, verifier] = [newToken(), newToken(), newToken()];
  const next = safePath(new URL(request.url).searchParams.get('tiep'), '');
  (await cookies()).set('gstar_google', JSON.stringify({ state, nonce, verifier, next }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api/google', maxAge: 600 });
  redirect(googleAuthUrl(config, { redirectUri: `${siteUrl()}/api/google/callback`, state, nonce, challenge: createHash('sha256').update(verifier).digest('base64url') }));
}
