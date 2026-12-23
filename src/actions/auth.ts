'use server';

import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { clientIp, dropTicket, enter, getUser, readTicket, signIn, signOut } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { users, type User } from '@/lib/db/schema';
import { UserError } from '@/lib/errors';
import { resetMail, sendMail, verifyMail } from '@/lib/mail';
import * as accounts from '@/lib/services/accounts';
import { isTeam } from '@/lib/permissions';
import { hitLimit } from '@/lib/services/rate-limit';
import { passSecondStep } from '@/lib/services/two-factor';
import { safePath } from '@/lib/text';

async function mailVerification(user: User) {
  const db = await getDb();
  const token = await accounts.issueToken(db, user.id, 'verify');
  after(() => sendMail(db, verifyMail(user.email, user.name, token)));
}

const newAccount = z.object({ name: fields.name, email: fields.email, password: fields.password, confirm: z.string() })
  .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Hai mật khẩu chưa giống nhau.' });

export async function registerAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const input = read(newAccount, form);
    const user = await accounts.register(await getDb(), input, await clientIp());
    if (form.get('marketing')) await (await getDb()).update(users).set({ marketing: true }).where(eq(users.id, user.id));
    await mailVerification(user);
    await signIn(user.id);
    redirect(safePath(form.get('next'), '/tai-khoan'));
  });
}

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const { email, password } = read(z.object({ email: fields.email, password: z.string().min(1, 'Vui lòng nhập mật khẩu.').max(128) }), form);
    const user = await accounts.login(await getDb(), email, password, await clientIp());
    redirect(await enter(user, safePath(form.get('next'), '')));
  });
}

/** Bước hai của đăng nhập: mã trong ứng dụng xác thực hoặc mã dự phòng */
export async function secondStepAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await passSecondStep(await getDb(), await readTicket(), String(form.get('code') ?? '').slice(0, 20));
    await dropTicket();
    await signIn(user.id);
    redirect(safePath(form.get('next'), isTeam(user) ? '/admin' : '/tai-khoan'));
  });
}

export async function logoutAction() {
  await signOut();
  redirect('/');
}

export async function forgotAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const { email } = read(z.object({ email: fields.email }), form);
    const db = await getDb();
    await hitLimit(db, `forgot:${await clientIp()}`, 8, 3600);
    await hitLimit(db, `forgot:${email}`, 3, 3600);
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (user && !user.locked) {
      const token = await accounts.issueToken(db, user.id, 'reset');
      after(() => sendMail(db, resetMail(user.email, user.name, token)));
    }
    return 'Nếu email này có tài khoản, liên kết đặt lại mật khẩu sẽ được gửi đến trong vài phút. Hãy kiểm tra cả thư mục Spam.';
  });
}

export async function resetAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const input = read(z.object({ token: z.string().max(200), password: fields.password, confirm: z.string() })
      .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Hai mật khẩu chưa giống nhau.' }), form);
    await accounts.resetPassword(await getDb(), input.token, input.password);
    redirect('/dang-nhap?da-doi=1');
  });
}

/** Xác thực bằng nút bấm, vì một số phần mềm quét thư tự mở liên kết và làm mất hiệu lực */
export async function verifyAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    await accounts.verifyEmail(await getDb(), String(form.get('token') ?? '').slice(0, 200));
    return 'Đã xác thực email. Các đơn hàng trước đây đặt bằng email này đã được thêm vào tài khoản.';
  });
}

export async function resendVerifyAction(): Promise<ActionState> {
  return attempt(async () => {
    const user = await getUser();
    if (!user) throw new UserError('Bạn cần đăng nhập trước.');
    if (user.emailVerifiedAt) return 'Email của bạn đã được xác thực.';
    await hitLimit(await getDb(), `verify:${user.id}`, 3, 3600);
    await mailVerification(user);
    return 'Đã gửi lại email xác thực. Hãy kiểm tra cả thư mục Spam.';
  });
}

export async function setupAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const db = await getDb();
    await hitLimit(db, `setup:${await clientIp()}`, 20, 3600);
    const admin = await accounts.createFirstAdmin(db, read(newAccount, form));
    await signIn(admin.id);
    redirect('/admin');
  });
}
