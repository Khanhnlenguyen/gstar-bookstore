'use server';

import { and, eq, isNull } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { requireUser, signIn } from '@/lib/auth';
import { disableTotp, enableTotp } from '@/lib/services/two-factor';
import { getDb } from '@/lib/db';
import { addresses, notifications, users } from '@/lib/db/schema';
import { UserError } from '@/lib/errors';
import { PROVINCES } from '@/lib/provinces';
import { isWard } from '@/lib/wards';
import { changePassword } from '@/lib/services/accounts';
import { checkIn, redeem } from '@/lib/services/stars';

export async function profileAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/ho-so');
    const input = read(z.object({ name: fields.name, phone: z.union([z.literal(''), fields.phone]), marketing: z.string().optional().transform(Boolean) }), form);
    await (await getDb()).update(users).set(input).where(eq(users.id, user.id));
    revalidatePath('/', 'layout');
    return 'Đã lưu thông tin.';
  });
}

export async function passwordAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/ho-so');
    const input = read(z.object({ current: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.').max(128), password: fields.password, confirm: z.string() })
      .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Hai mật khẩu chưa giống nhau.' }), form);
    await changePassword(await getDb(), user, input.current, input.password);
    await signIn(user.id);
    return 'Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.';
  });
}

export async function addressAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/dia-chi');
    const { id, isDefault, ...input } = read(z.object({
      id: z.coerce.number().int().optional(), receiver: fields.name, phone: fields.phone, street: fields.line('số nhà, tên đường', 150, 5),
      ward: z.string().min(1, 'Vui lòng chọn phường, xã trong danh sách.').max(80), province: z.enum(PROVINCES, { error: 'Vui lòng chọn tỉnh, thành phố.' }), isDefault: z.string().optional(),
    }).refine(v => isWard(v.province, v.ward), { path: ['ward'], message: 'Vui lòng chọn phường, xã trong danh sách.' }), form);
    const db = await getDb();
    await db.transaction(async tx => {
      const mine = await tx.select().from(addresses).where(eq(addresses.userId, user.id));
      if (!id && mine.length >= 10) throw new UserError('Mỗi tài khoản lưu được tối đa 10 địa chỉ.');
      const primary = Boolean(isDefault) || !mine.some(a => a.isDefault && a.id !== id);
      if (primary) await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, user.id));
      if (id) await tx.update(addresses).set({ ...input, isDefault: primary }).where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));
      else await tx.insert(addresses).values({ ...input, isDefault: primary, userId: user.id });
    });
    revalidatePath('/tai-khoan/dia-chi');
    return 'Đã lưu địa chỉ.';
  });
}

export async function deleteAddressAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/dia-chi');
    const db = await getDb();
    const [gone] = await db.delete(addresses).where(and(eq(addresses.id, Number(form.get('id')) || 0), eq(addresses.userId, user.id))).returning();
    if (gone?.isDefault) {
      const [next] = await db.select().from(addresses).where(eq(addresses.userId, user.id)).limit(1);
      if (next) await db.update(addresses).set({ isDefault: true }).where(eq(addresses.id, next.id));
    }
    revalidatePath('/tai-khoan/dia-chi');
    return 'Đã xóa địa chỉ.';
  });
}

export async function checkInAction(): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/sao-thuong');
    const stars = await checkIn(await getDb(), user.id);
    revalidatePath('/tai-khoan', 'layout');
    return `Đã điểm danh. Bạn nhận được ${stars} sao.`;
  });
}

export async function redeemAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/sao-thuong');
    const code = await redeem(await getDb(), user.id, String(form.get('reward') ?? ''));
    revalidatePath('/tai-khoan', 'layout');
    return `Đổi quà thành công. Mã của bạn là ${code}.`;
  });
}

export async function readAllAction(): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/thong-bao');
    await (await getDb()).update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
    revalidatePath('/', 'layout');
  });
}

/** Trả về mã dự phòng trong lời nhắn. Mã chỉ hiện một lần, máy chủ chỉ giữ bản băm. */
export async function enableTwoFactorAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/bao-mat');
    const codes = await enableTotp(await getDb(), user, String(form.get('secret') ?? ''), String(form.get('code') ?? ''));
    return codes.join(' ');
  });
}

export async function disableTwoFactorAction(_: ActionState, form: FormData): Promise<ActionState> {
  return attempt(async () => {
    const user = await requireUser('/tai-khoan/bao-mat');
    await disableTotp(await getDb(), user, String(form.get('code') ?? ''));
    revalidatePath('/tai-khoan', 'layout');
    return 'Đã tắt xác thực hai lớp.';
  });
}
