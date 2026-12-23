'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { fields, read, type ActionState } from '@/lib/action';
import { books, bundleBooks, bundles, errorLogs, images, orders, previews, questions, sessions, suppliers, users, type Order } from '@/lib/db/schema';
import { UserError } from '@/lib/errors';
import { readPictures } from '@/lib/image-type';
import { importBooks, matchReceipt, type ImportRow } from '@/lib/import';
import { returnMail, sendMail, sendOrderMail } from '@/lib/mail';
import { hashPassword } from '@/lib/crypto';
import { PERMISSION_KEYS, PERMISSIONS } from '@/lib/permissions';
import { tellRestocked } from '@/lib/restock';
import { assignTransfer, ignoreTransfer } from '@/lib/services/bank';
import { notify } from '@/lib/services/notifications';
import { decideReturn, finishReturn, receiveReturn } from '@/lib/services/returns';
import { cancelShipment, refreshShipment, shipManually, shipWithGhn } from '@/lib/services/shipping';
import { countStock, createReceipt } from '@/lib/services/stock';
import { clearTotp } from '@/lib/services/two-factor';
import { readTable } from '@/lib/sheet';
import { run } from '@/lib/staff-action';
import { money, slugify } from '@/lib/text';

const idOf = (form: FormData, name = 'id') => z.coerce.number().int().positive().parse(form.get(name));
const flag = z.string().optional().transform(Boolean);
const text = (max: number) => z.string().default('').transform(v => v.normalize('NFC').replace(/\s+/g, ' ').trim()).pipe(z.string().max(max, `Tối đa ${max} ký tự.`));

/* ---------- Giao hàng ---------- */
export async function shipAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Tạo vận đơn', async ({ db, note }) => {
    const id = idOf(form);
    let order: Order;
    if (form.get('carrier') === 'ghn') order = await shipWithGhn(db, id);
    else {
      const input = read(z.object({ carrierName: fields.line('tên hãng vận chuyển', 60), trackingCode: fields.line('mã vận đơn', 60), trackingUrl: z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Liên kết theo dõi phải bắt đầu bằng https://.' })]).default('') }), form);
      order = await shipManually(db, id, input);
    }
    note(order.code);
    after(() => sendOrderMail(db, order, 'status'));
    revalidatePath('/admin', 'layout');
    return 'Đã tạo vận đơn và chuyển đơn sang đang giao.';
  });
}

export async function cancelShipmentAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Hủy vận đơn', async ({ db, note }) => {
    const id = idOf(form);
    const [order] = await db.select({ code: orders.code }).from(orders).where(eq(orders.id, id));
    note(order?.code ?? '');
    await cancelShipment(db, id);
    revalidatePath('/admin', 'layout');
    return 'Đã hủy vận đơn. Đơn trở về trạng thái đã xác nhận.';
  });
}

export async function refreshShipmentAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Cập nhật vận đơn', async ({ db, note }) => {
    const order = await refreshShipment(db, idOf(form));
    if (order) { note(order.code); after(() => sendOrderMail(db, order, 'status')); }
    revalidatePath('/admin', 'layout');
    return 'Đã hỏi Giao Hàng Nhanh trạng thái mới nhất.';
  });
}

/* ---------- Đối soát chuyển khoản ---------- */
export async function assignTransferAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Gắn giao dịch vào đơn', async ({ db, note }) => {
    const { order, justPaid } = await assignTransfer(db, idOf(form), fields.line('mã đơn hàng', 20).parse(form.get('code')));
    note(order.code);
    if (justPaid) after(() => sendOrderMail(db, order, 'paid'));
    revalidatePath('/admin', 'layout');
    return justPaid ? `Đơn ${order.code} đã đủ tiền.` : `Đã gắn vào đơn ${order.code}.`;
  });
}

export async function ignoreTransferAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Bỏ qua giao dịch', async ({ db, note }) => {
    const id = idOf(form);
    note(`Giao dịch số ${id}`);
    await ignoreTransfer(db, id);
    revalidatePath('/admin/giao-dich');
    return 'Đã bỏ qua giao dịch này.';
  });
}

/* ---------- Đổi trả ---------- */
export async function returnAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Xử lý đổi trả', async ({ db, me, note }) => {
    const id = idOf(form);
    const step = z.enum(['duyet', 'tu-choi', 'nhan', 'xong']).parse(form.get('step'));
    const reply = text(500).parse(form.get('reply') ?? '');
    const { row, order, news } = step === 'nhan' ? await receiveReturn(db, id, Boolean(form.get('restock')), me.id)
      : step === 'xong' ? await finishReturn(db, id, z.coerce.number({ error: 'Số tiền hoàn phải là số.' }).int().parse(form.get('amount') ?? 0), me.id)
        : await decideReturn(db, id, step === 'duyet', reply);
    note(`${row.code}: ${news}`);
    after(() => sendMail(db, returnMail(order, row.code, news)));
    revalidatePath('/admin', 'layout');
    return 'Đã cập nhật yêu cầu đổi trả.';
  });
}

/* ---------- Kho ---------- */
export async function saveReceiptAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Nhập hàng', async ({ db, me, note }) => {
    const ids = form.getAll('bookId').map(Number);
    const quantities = form.getAll('quantity').map(Number);
    const costs = form.getAll('cost').map(Number);
    const items = ids.map((bookId, i) => ({ bookId, quantity: quantities[i]!, cost: costs[i]! }));
    const bad = items.findIndex(i => !(Number.isInteger(i.bookId) && i.bookId > 0 && Number.isInteger(i.quantity) && i.quantity >= 1 && i.quantity <= 100_000 && Number.isInteger(i.cost) && i.cost >= 0 && i.cost <= 100_000_000));
    if (bad >= 0) throw new UserError(`Dòng ${bad + 1}: số lượng phải từ 1 và giá nhập phải là số từ 0.`);
    if (items.length > 200) throw new UserError('Mỗi phiếu nhập tối đa 200 đầu sách.');
    const { code, restocked } = await createReceipt(db, { supplierId: Number(form.get('supplierId')) || null, note: text(300).parse(form.get('note') ?? ''), userId: me.id, items });
    note(`${code}, ${items.length} đầu sách, ${money(items.reduce((s, i) => s + i.quantity * i.cost, 0))}`);
    if (restocked.length) after(async () => { for (const id of restocked) await tellRestocked(db, id); });
    revalidatePath('/', 'layout');
    redirect(`/admin/kho/phieu-nhap?xong=${code}`);
  });
}

export async function readReceiptFile(form: FormData): Promise<{ lines?: { bookId: number; quantity: number; cost: number }[]; problems?: string[]; error?: string }> {
  let result: Awaited<ReturnType<typeof matchReceipt>> | undefined;
  const state = await run('kho', 'Đọc tệp phiếu nhập', async ({ db, note }) => {
    const file = form.get('file');
    if (!(file instanceof File)) throw new UserError('Vui lòng chọn tệp.');
    note(file.name.slice(0, 100));
    result = await matchReceipt(db, await readTable(file));
  });
  return result ?? { error: state.error };
}

export async function importBooksAction(form: FormData): Promise<{ rows?: ImportRow[]; saved?: boolean; error?: string }> {
  let rows: ImportRow[] | undefined;
  const save = form.get('save') === '1';
  const state = await run('kho', save ? 'Nhập sách từ Excel' : 'Xem trước tệp sách', async ({ db, me, note }) => {
    const file = form.get('file');
    if (!(file instanceof File)) throw new UserError('Vui lòng chọn tệp.');
    rows = await importBooks(db, await readTable(file), me.id, save);
    note(`${file.name.slice(0, 100)}: ${rows.filter(r => r.status === 'new').length} mới, ${rows.filter(r => r.status === 'update').length} cập nhật`);
    if (save) revalidatePath('/', 'layout');
  });
  return state.error ? { error: state.error } : { rows, saved: save };
}

export async function countStockAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Kiểm kho', async ({ db, me, note }) => {
    const { bookId, counted, reason } = read(z.object({ bookId: z.coerce.number().int().positive(), counted: fields.integer('Số đếm được', 0, 1_000_000), reason: fields.line('lý do', 120) }), form);
    const { change, restocked } = await countStock(db, bookId, counted, reason, me.id);
    const [book] = await db.select({ title: books.title }).from(books).where(eq(books.id, bookId));
    note(`${book?.title}: ${change > 0 ? '+' : ''}${change}, ${reason}`);
    if (restocked) after(() => tellRestocked(db, bookId));
    revalidatePath('/', 'layout');
    return change ? `Đã điều chỉnh ${change > 0 ? '+' : ''}${change} cuốn.` : 'Số đếm khớp với hệ thống.';
  });
}

export async function saveSupplierAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Lưu nhà cung cấp', async ({ db, note }) => {
    const input = read(z.object({ name: fields.line('tên nhà cung cấp', 120), phone: z.union([z.literal(''), fields.phone]).default(''), email: z.union([z.literal(''), fields.email]).default(''), note: text(300) }), form);
    const id = Number(form.get('id')) || null;
    note(input.name);
    const [taken] = await db.select({ id: suppliers.id }).from(suppliers).where(eq(suppliers.name, input.name));
    if (taken && taken.id !== id) throw new UserError('Đã có nhà cung cấp trùng tên.', 'name');
    if (id) await db.update(suppliers).set(input).where(eq(suppliers.id, id)); else await db.insert(suppliers).values(input);
    revalidatePath('/admin/kho', 'layout');
    return 'Đã lưu nhà cung cấp.';
  });
}

/* ---------- Combo ---------- */
export async function saveBundleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Lưu combo', async ({ db, note }) => {
    const id = Number(form.get('id')) || null;
    const input = read(z.object({ name: fields.line('tên combo', 80), description: text(300), percent: fields.integer('Phần trăm giảm', 1, 50), position: fields.integer('Thứ tự', 0, 1000), active: flag }), form);
    const chosen = [...new Set(form.getAll('books').map(Number).filter(n => Number.isInteger(n) && n > 0))];
    if (chosen.length < 2 || chosen.length > 12) throw new UserError('Combo cần từ 2 đến 12 cuốn sách.');
    note(`${input.name}, giảm ${input.percent}%, ${chosen.length} cuốn`);
    await db.transaction(async tx => {
      let target = id;
      if (id) await tx.update(bundles).set(input).where(eq(bundles.id, id));
      else {
        const [row] = await tx.insert(bundles).values({ ...input, slug: slugify(input.name) }).onConflictDoNothing().returning();
        if (!row) throw new UserError('Đã có combo trùng tên.', 'name');
        target = row.id;
      }
      const valid = (await tx.select({ id: books.id }).from(books).where(inArray(books.id, chosen))).map(b => b.id);
      await tx.delete(bundleBooks).where(eq(bundleBooks.bundleId, target!));
      await tx.insert(bundleBooks).values(chosen.filter(b => valid.includes(b)).map((bookId, position) => ({ bundleId: target!, bookId, position })));
    });
    revalidatePath('/', 'layout');
    return 'Đã lưu combo.';
  });
}

export async function deleteBundleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Xóa combo', async ({ db, note }) => {
    const [gone] = await db.delete(bundles).where(eq(bundles.id, idOf(form))).returning();
    note(gone?.name ?? '');
    revalidatePath('/', 'layout');
    return 'Đã xóa combo.';
  });
}

/* ---------- Đọc thử, hỏi đáp ---------- */
/** Trang chữ ngăn cách bằng một dòng chỉ có ba dấu gạch. Ảnh chụp trang in nối tiếp phía sau. */
export async function savePreviewAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Lưu trang đọc thử', async ({ db, note }) => {
    const bookId = idOf(form, 'bookId');
    const [book] = await db.select({ title: books.title }).from(books).where(eq(books.id, bookId));
    if (!book) throw new UserError('Không tìm thấy sách.');
    const pages = String(form.get('text') ?? '').normalize('NFC').replace(/\r\n/g, '\n').split(/\n\s*---+\s*\n/).map(t => t.trim()).filter(Boolean);
    if (pages.some(p => p.length > 1400)) throw new UserError('Mỗi trang tối đa 1.400 ký tự để vừa khổ sách. Hãy thêm dòng “---” để sang trang.', 'text');
    const pictures = await readPictures(form, 'pictures', 12, 700 * 1024);
    if (pages.length > 30) throw new UserError('Đọc thử tối đa 30 trang.', 'text');
    await db.transaction(async tx => {
      const old = await tx.delete(previews).where(eq(previews.bookId, bookId)).returning();
      const keep = form.get('keepImages') ? old.filter(p => p.image).map(p => p.image) : [];
      const drop = old.filter(p => p.image && !keep.includes(p.image)).map(p => p.image.split('/').at(-1)!);
      if (drop.length) await tx.delete(images).where(inArray(images.id, drop));
      const saved = pictures.map(p => ({ ...p, id: randomUUID() }));
      if (saved.length) await tx.insert(images).values(saved);
      const rows = [...pages.map(text => ({ text, image: '' })), ...[...keep, ...saved.map(p => `/api/anh/${p.id}`)].map(image => ({ text: '', image }))];
      if (rows.length) await tx.insert(previews).values(rows.map((r, position) => ({ ...r, bookId, position })));
      note(`${book.title}, ${rows.length} trang`);
    });
    revalidatePath('/', 'layout');
    return 'Đã lưu phần đọc thử.';
  });
}

export async function answerQuestionAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Trả lời câu hỏi', async ({ db, me, note }) => {
    const id = idOf(form);
    const [row] = await db.select({ question: questions, title: books.title, slug: books.slug }).from(questions).innerJoin(books, eq(books.id, questions.bookId)).where(eq(questions.id, id));
    if (!row) throw new UserError('Không tìm thấy câu hỏi.');
    if (form.get('hidden')) {
      await db.update(questions).set({ hidden: form.get('hidden') === '1' }).where(eq(questions.id, id));
      note(`${row.title}: ${form.get('hidden') === '1' ? 'ẩn' : 'hiện'} câu hỏi`);
    } else {
      const answer = fields.paragraph('câu trả lời', 1500, 2).parse(form.get('answer'));
      await db.update(questions).set({ answer, answeredBy: me.name, answeredAt: new Date() }).where(eq(questions.id, id));
      if (!row.question.answer) await notify(db, row.question.userId, `Nhà sách đã trả lời câu hỏi về “${row.title}”`, answer.slice(0, 140), `/sach/${row.slug}#hoi-dap`);
      note(row.title);
    }
    revalidatePath('/', 'layout');
    return 'Đã lưu.';
  });
}

/* ---------- Nhân viên ---------- */
export async function saveStaffAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('admin', 'Lưu nhân viên', async ({ db, me, note }) => {
    const id = Number(form.get('id')) || null;
    const permissions = z.array(z.enum(PERMISSION_KEYS as [string, ...string[]])).parse(form.getAll('permissions'));
    const names = permissions.map(p => PERMISSIONS[p as keyof typeof PERMISSIONS][0]).join(', ') || 'không có quyền';
    if (!permissions.length) throw new UserError('Vui lòng chọn ít nhất một phần việc.');
    if (id) {
      if (id === me.id) throw new UserError('Bạn không thể tự thay đổi quyền của chính mình.');
      const [row] = await db.update(users).set({ permissions }).where(and(eq(users.id, id), eq(users.role, 'staff'))).returning();
      if (!row) throw new UserError('Không tìm thấy nhân viên.');
      note(`${row.email}: ${names}`);
      revalidatePath('/admin/nhan-vien');
      return 'Đã lưu quyền của nhân viên.';
    }
    const input = read(z.object({ name: fields.name, email: fields.email, password: fields.password }), form);
    note(`${input.email}: ${names}`);
    const [old] = await db.select().from(users).where(eq(users.email, input.email));
    if (old) throw new UserError('Email này đã có tài khoản. Hãy tìm ở trang Khách hàng rồi bấm “Chuyển thành nhân viên”.', 'email');
    await db.insert(users).values({ name: input.name, email: input.email, passwordHash: await hashPassword(input.password), role: 'staff', permissions, emailVerifiedAt: new Date() });
    revalidatePath('/admin/nhan-vien');
    return 'Đã tạo tài khoản nhân viên. Hãy gửi email và mật khẩu cho họ, rồi nhắc họ đổi mật khẩu.';
  });
}

export async function staffRoleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('admin', 'Đổi vai trò', async ({ db, me, note }) => {
    const id = idOf(form);
    if (id === me.id) throw new UserError('Bạn không thể tự thay đổi quyền của chính mình.');
    const change = z.enum(['hire', 'leave', 'reset-2fa']).parse(form.get('change'));
    if (change === 'reset-2fa') await clearTotp(db, id);
    else await db.update(users).set(change === 'hire' ? { role: 'staff', permissions: ['don-hang'] } : { role: 'customer', permissions: [] }).where(eq(users.id, id));
    await db.delete(sessions).where(eq(sessions.userId, id));
    const [person] = await db.select({ email: users.email }).from(users).where(eq(users.id, id));
    note(`${person?.email}: ${{ hire: 'thành nhân viên', leave: 'thôi làm nhân viên', 'reset-2fa': 'tắt xác thực hai lớp' }[change]}`);
    revalidatePath('/admin', 'layout');
    return { hire: 'Đã chuyển thành nhân viên với quyền xử lý đơn hàng. Bạn chỉnh quyền ở trang Nhân viên.', leave: 'Đã chuyển về tài khoản khách hàng.', 'reset-2fa': 'Đã tắt xác thực hai lớp của tài khoản này.' }[change];
  });
}

export async function resolveErrorAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('admin', 'Đánh dấu lỗi đã xử lý', async ({ db, note }) => {
    if (form.get('all')) await db.update(errorLogs).set({ resolved: true });
    else { const id = idOf(form); note(`Lỗi số ${id}`); await db.update(errorLogs).set({ resolved: true }).where(eq(errorLogs.id, id)); }
    revalidatePath('/admin', 'layout');
    return 'Đã đánh dấu.';
  });
}
