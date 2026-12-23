import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { UserError } from './errors';

export type ActionState = { ok?: string; error?: string; field?: string; stamp?: number };
export type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Bọc thao tác máy chủ: lỗi của người dùng thì báo rõ, lỗi hệ thống thì ghi nhật ký và báo chung */
export async function attempt(work: () => Promise<string | void>): Promise<ActionState> {
  try {
    return { ok: (await work()) ?? '', stamp: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return { error: error.message, field: error.field, stamp: Date.now() };
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return { error: issue?.message ?? 'Dữ liệu không hợp lệ.', field: issue?.path[0]?.toString(), stamp: Date.now() };
    }
    console.error(error);
    await report(error);
    return { error: 'Hệ thống gặp sự cố. Vui lòng thử lại sau ít phút.', stamp: Date.now() };
  }
}

async function report(error: unknown): Promise<void> {
  const cause = error instanceof Error ? error : new Error(String(error));
  try {
    const [{ getDb }, { logError }] = await Promise.all([import('./db'), import('./services/insight')]);
    await logError(await getDb(), 'server', { message: cause.message, stack: cause.stack, path: 'thao tác biểu mẫu' });
  } catch { /* cơ sở dữ liệu đang hỏng thì chỉ còn nhật ký của máy chủ */ }
}

export const read = <T extends z.ZodType>(schema: T, form: FormData): z.infer<T> =>
  schema.parse(Object.fromEntries([...form.entries()].filter(([key, value]) => typeof value === 'string' && !key.startsWith('$'))));

const line = (label: string, max: number, min = 1) => z.string({ error: `Vui lòng nhập ${label}.` })
  .transform(v => v.normalize('NFC').replace(/\s+/g, ' ').trim())
  .pipe(z.string().min(1, `Vui lòng nhập ${label}.`).min(min, `${label[0]!.toUpperCase()}${label.slice(1)} cần ít nhất ${min} ký tự.`).max(max, `Tối đa ${max} ký tự.`));

export const fields = {
  line,
  name: line('họ tên', 80, 2).refine(v => /^[\p{L}][\p{L}\p{M}'. -]*$/u.test(v), 'Họ tên chỉ gồm chữ cái.'),
  email: z.string({ error: 'Vui lòng nhập email.' }).trim().toLowerCase().min(1, 'Vui lòng nhập email.').max(120, 'Email quá dài.').pipe(z.email('Email chưa đúng, ví dụ: ten@gmail.com.')),
  phone: z.string({ error: 'Vui lòng nhập số điện thoại.' }).transform(v => v.replace(/[\s.-]/g, '').replace(/^\+84/, '0'))
    .pipe(z.string().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số và bắt đầu bằng số 0.')),
  password: z.string({ error: 'Vui lòng nhập mật khẩu.' }).min(8, 'Mật khẩu cần ít nhất 8 ký tự.').max(128, 'Mật khẩu tối đa 128 ký tự.')
    .refine(v => /\p{L}/u.test(v) && /\d/.test(v), 'Mật khẩu cần có cả chữ và số.'),
  paragraph: (label: string, max: number, min = 1) => z.string({ error: `Vui lòng nhập ${label}.` }).transform(v => v.normalize('NFC').replace(/\r\n/g, '\n').trim())
    .pipe(z.string().min(1, `Vui lòng nhập ${label}.`).min(min, `Vui lòng viết ít nhất ${min} ký tự.`).max(max, `Tối đa ${max} ký tự.`)),
  integer: (label: string, min: number, max: number) => z.coerce.number({ error: `${label} phải là số.` }).int(`${label} phải là số nguyên.`)
    .min(min, `${label} tối thiểu là ${min.toLocaleString('vi-VN')}.`).max(max, `${label} tối đa là ${max.toLocaleString('vi-VN')}.`),
};
