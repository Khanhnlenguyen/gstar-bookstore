'use server';

import { randomUUID } from 'node:crypto';
import { and, count, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { attempt, fields, read, type ActionState } from '@/lib/action';
import { run } from '@/lib/staff-action';
import { ORDER_STATUS, PAYMENT_STATUS } from '@/lib/order-status';
import { moveStock } from '@/lib/services/stock';
import { tellRestocked } from '@/lib/restock';
import { requireAdmin } from '@/lib/auth';
import { getDb, type DB } from '@/lib/db';
import {
  books, categories, collectionBooks, collections, flashItems, flashSales, images, messages, posts, reviews, sessions, settings, starEvents, stockAlerts, users, vouchers,
} from '@/lib/db/schema';
import { mailConfig } from '@/lib/env';
import { UserError } from '@/lib/errors';
import { imageType } from '@/lib/image-type';
import { replyMail, restockMail, sendMail, sendOrderMail } from '@/lib/mail';
import { notify } from '@/lib/services/notifications';
import { starBalance } from '@/lib/services/stars';
import { changeStatus, confirmMoney, searchKey } from '@/lib/services/orders';
import { slugify } from '@/lib/text';

const idOf = (form: FormData) => z.coerce.number().int().positive().parse(form.get('id'));
const flag = z.string().optional().transform(Boolean);

export async function orderStatusAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Đổi trạng thái đơn', async ({ db, note }) => {
    const next = z.enum(['confirmed', 'shipping', 'completed', 'cancelled']).parse(form.get('status'));
    const order = await changeStatus(db, idOf(form), next);
    note(`${order.code}: ${ORDER_STATUS[order.status]}`);
    after(() => sendOrderMail(db, order, 'status'));
    revalidatePath('/admin', 'layout');
    return 'Đã cập nhật đơn hàng.';
  });
}

export async function orderMoneyAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('don-hang', 'Xác nhận tiền', async ({ db, note }) => {
    const order = await confirmMoney(db, idOf(form));
    note(`${order.code}: ${PAYMENT_STATUS[order.paymentStatus]}`);
    if (order.paymentStatus === 'paid') after(() => sendOrderMail(db, order, 'paid'));
    revalidatePath('/admin', 'layout');
    return order.paymentStatus === 'paid' ? 'Đã xác nhận nhận tiền.' : 'Đã xác nhận hoàn tiền.';
  });
}

const MAX_IMAGE = 2 * 1024 * 1024;

const bookForm = z.object({
  title: fields.line('tên sách', 200), author: fields.line('tác giả', 200), categoryId: z.coerce.number({ error: 'Vui lòng chọn thể loại.' }).int().positive('Vui lòng chọn thể loại.'),
  price: fields.integer('Giá bán', 0, 100_000_000), oldPrice: fields.integer('Giá bìa', 1, 100_000_000), stock: fields.integer('Tồn kho', 0, 1_000_000),
  isbn: z.string().trim().max(40), dimensions: z.string().trim().max(40), cover: z.string().trim().max(40),
  cost: fields.integer('Giá vốn', 0, 100_000_000), lowStock: fields.integer('Mức báo sắp hết', 0, 10_000), releaseAt: z.string().transform(v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+07:00`) : null),
  pages: fields.integer('Số trang', 0, 100_000), weight: fields.integer('Trọng lượng', 0, 1_000_000),
  description: z.string().transform(v => v.normalize('NFC').replace(/\r\n/g, '\n').trim()).pipe(z.string().max(10_000, 'Mô tả tối đa 10.000 ký tự.')), active: flag,
}).refine(v => v.oldPrice >= v.price, { path: ['oldPrice'], message: 'Giá bìa phải lớn hơn hoặc bằng giá bán.' });

export async function saveBookAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Lưu sách', async ({ db, me, note }) => {
    const id = Number(form.get('id')) || null;
    const input = read(bookForm, form);
    const file = form.get('file');
    let image: string | undefined;
    let upload: { id: string; mime: string; data: Buffer } | undefined;
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_IMAGE) throw new UserError('Ảnh bìa tối đa 2 MB.', 'file');
      const data = Buffer.from(await file.arrayBuffer());
      upload = { id: randomUUID(), mime: imageType(data), data };
      image = `/api/anh/${upload.id}`;
    }
    if (!id && !image) throw new UserError('Vui lòng chọn ảnh bìa.', 'file');
    let restocked = false;
    note(`${input.title}, giá ${input.price}, tồn ${input.stock}`);
    await db.transaction(async tx => {
      if (upload) await tx.insert(images).values(upload);
      const { stock, ...rest } = input;
      const values = { ...rest, searchText: searchKey(input.title, input.author), ...(image ? { image } : {}) };
      if (id) {
        const [old] = await tx.select({ stock: books.stock }).from(books).where(eq(books.id, id)).for('update');
        if (!old) throw new UserError('Không tìm thấy sách.');
        await tx.update(books).set(values).where(eq(books.id, id)); // giữ nguyên slug để không hỏng liên kết cũ
        // Chỉ ghi thẻ kho khi người sửa thật sự đổi ô tồn kho, để không đè lên đơn vừa bán trong lúc đang sửa
        const before = Number(form.get('stockBefore') ?? old.stock);
        if (stock !== before) await moveStock(tx, { bookId: id, change: stock - before, kind: 'adjust', note: 'Sửa ở trang sách', userId: me.id });
        restocked = old.stock === 0 && stock > before && input.active;
      } else {
        const base = slugify(input.title);
        const [taken] = await tx.select({ id: books.id }).from(books).where(eq(books.slug, base));
        const [made] = await tx.insert(books).values({ ...values, stock: 0, image: image!, slug: taken ? `${base}-${randomUUID().slice(0, 6)}` : base }).returning();
        if (stock) await moveStock(tx, { bookId: made!.id, change: stock, kind: 'adjust', note: 'Tồn đầu kỳ', userId: me.id });
      }
    });
    if (id && restocked) after(() => tellRestocked(db, id));
    revalidatePath('/', 'layout');
    redirect(`/admin/sach?da-luu=1`);
  });
}

export async function saveCategoryAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Lưu thể loại', async ({ db, note }) => {
    const { name, position } = read(z.object({ name: fields.line('tên thể loại', 60), position: fields.integer('Thứ tự', 0, 1000) }), form);
    const id = Number(form.get('id')) || null;
    note(name);
    if (id) await db.update(categories).set({ name, position }).where(eq(categories.id, id));
    else {
      const [row] = await db.insert(categories).values({ name, position, slug: slugify(name) }).onConflictDoNothing().returning();
      if (!row) throw new UserError('Đã có thể loại trùng tên.', 'name');
    }
    revalidatePath('/', 'layout');
    return 'Đã lưu thể loại.';
  });
}

export async function deleteCategoryAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('kho', 'Xóa thể loại', async ({ db, note }) => {
    const id = idOf(form);
    const [used] = await db.select({ total: count() }).from(books).where(eq(books.categoryId, id));
    const [linked] = await db.select({ total: count() }).from(vouchers).where(eq(vouchers.categoryId, id));
    if (used?.total || linked?.total) throw new UserError('Thể loại đang có sách hoặc mã giảm giá nên không xóa được.');
    const [gone] = await db.delete(categories).where(eq(categories.id, id)).returning();
    note(gone?.name ?? '');
    revalidatePath('/', 'layout');
    return 'Đã xóa thể loại.';
  });
}

const optionalNumber = z.string().transform(v => v.trim() === '' ? null : Number(v)).pipe(z.number({ error: 'Phải là số.' }).int().min(0).max(100_000_000).nullable());
const voucherForm = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,20}$/, 'Mã gồm 4 đến 20 chữ cái không dấu hoặc số.'), label: fields.line('mô tả', 120),
  kind: z.enum(['fixed', 'percent', 'ship']), value: fields.integer('Giá trị', 1, 100_000_000), maxDiscount: optionalNumber, minOrder: fields.integer('Đơn tối thiểu', 0, 100_000_000),
  categoryId: z.string().transform(v => Number(v) || null), quota: fields.integer('Số lượt', 1, 1_000_000), endsAt: z.string(), active: flag,
}).refine(v => v.kind === 'fixed' || v.value <= 100, { path: ['value'], message: 'Phần trăm tối đa là 100.' });

export async function saveVoucherAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Lưu mã giảm giá', async ({ db, note }) => {
    const { endsAt, ...input } = read(voucherForm, form);
    note(`${input.code}: ${input.label}`);
    const values = { ...input, endsAt: /^\d{4}-\d{2}-\d{2}$/.test(endsAt) ? new Date(`${endsAt}T23:59:59+07:00`) : null };
    if (form.get('editing')) await db.update(vouchers).set(values).where(eq(vouchers.code, input.code));
    else {
      const [row] = await db.insert(vouchers).values(values).onConflictDoNothing().returning();
      if (!row) throw new UserError('Mã này đã tồn tại.', 'code');
    }
    revalidatePath('/', 'layout');
    return 'Đã lưu mã giảm giá.';
  });
}

export async function reviewVisibilityAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Ẩn hiện đánh giá', async ({ db, note }) => {
    const hidden = form.get('hidden') === '1';
    note(`Đánh giá số ${idOf(form)}: ${hidden ? 'ẩn' : 'hiện'}`);
    await db.update(reviews).set({ hidden }).where(eq(reviews.id, idOf(form)));
    revalidatePath('/', 'layout');
    return hidden ? 'Đã ẩn đánh giá.' : 'Đã hiện đánh giá.';
  });
}

export async function userAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('admin', 'Đổi quyền tài khoản', async ({ db, me, note }) => {
    const id = idOf(form);
    if (id === me.id) throw new UserError('Bạn không thể tự thay đổi quyền của chính mình.');
    const change = z.enum(['lock', 'unlock', 'promote', 'demote']).parse(form.get('change'));
    const [person] = await db.select({ email: users.email }).from(users).where(eq(users.id, id));
    note(`${person?.email}: ${{ lock: 'khóa', unlock: 'mở khóa', promote: 'cấp quyền quản trị', demote: 'bỏ quyền quản trị' }[change]}`);
    await db.transaction(async tx => {
      await tx.update(users).set({ lock: { locked: true }, unlock: { locked: false }, promote: { role: 'admin' as const }, demote: { role: 'customer' as const } }[change]).where(eq(users.id, id));
      if (change === 'lock' || change === 'demote') await tx.delete(sessions).where(eq(sessions.userId, id));
    });
    revalidatePath('/admin/khach-hang');
    return 'Đã cập nhật tài khoản.';
  });
}

export async function replyAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khach-hang', 'Trả lời góp ý', async ({ db, note }) => {
    const reply = fields.paragraph('nội dung trả lời', 5000, 5).parse(form.get('reply'));
    const [message] = await db.select().from(messages).where(eq(messages.id, idOf(form)));
    if (!message) throw new UserError('Không tìm thấy góp ý.');
    note(message.email);
    const status = await sendMail(db, replyMail(message.email, message.name, message.content, reply));
    if (status !== 'sent') throw new UserError(status === 'skipped' ? 'Chưa cấu hình email nên không gửi được câu trả lời.' : 'Gửi email không thành công. Xem lý do ở mục Email.');
    await db.update(messages).set({ reply, repliedAt: new Date() }).where(eq(messages.id, message.id));
    revalidatePath('/admin', 'layout');
    return 'Đã gửi câu trả lời.';
  });
}

export async function testMailAction(): Promise<ActionState> {
  return attempt(async () => {
    const me = await requireAdmin();
    if (!mailConfig()) throw new UserError('Chưa có SMTP_USER và SMTP_PASS.');
    const text = 'Nếu bạn đọc được thư này, chức năng gửi email của G-STAR Bookstore đã hoạt động.';
    const status = await sendMail(await getDb(), { to: me.email, subject: 'Email thử từ G-STAR Bookstore', html: `<p>${text}</p>`, text });
    revalidatePath('/admin/ket-noi');
    if (status !== 'sent') throw new UserError('Gửi thử không thành công. Xem lý do trong nhật ký bên dưới.');
    return `Đã gửi thư thử tới ${me.email}.`;
  });
}

export async function settingsAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('admin', 'Đổi cài đặt', async ({ db, note }) => {
    const input = read(z.object({
      announcement: z.string().trim().max(150, 'Tối đa 150 ký tự.'), shippingFee: fields.integer('Phí giao hàng', 0, 1_000_000), freeShippingFrom: fields.integer('Mức miễn phí', 0, 100_000_000), giftFee: fields.integer('Phí gói quà', 0, 1_000_000),
      contactEmail: z.union([z.literal(''), fields.email]), contactPhone: z.string().trim().max(20), season: z.enum(['tu-dong', 'noel', 'tet', 'tat']),
    }), form);
    note(Object.entries(input).map(([k, v]) => `${k}: ${v}`).join(', '));
    await db.transaction(async tx => {
      for (const [key, value] of Object.entries(input)) {
        await tx.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
      }
    });
    revalidatePath('/', 'layout');
    return 'Đã lưu cài đặt.';
  });
}

const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Vui lòng chọn ngày giờ.').transform(v => new Date(`${v}:00+07:00`));
const flashForm = z.object({ name: fields.line('tên đợt', 80), startsAt: localTime, endsAt: localTime, active: flag })
  .refine(v => v.endsAt > v.startsAt, { path: ['endsAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu.' });

export async function saveFlashSaleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Lưu đợt flash sale', async ({ db, note }) => {
    const input = read(flashForm, form);
    note(input.name);
    const id = Number(form.get('id')) || null;
    if (id) await db.update(flashSales).set(input).where(eq(flashSales.id, id));
    else await db.insert(flashSales).values(input);
    revalidatePath('/', 'layout');
    return id ? 'Đã lưu đợt flash sale.' : 'Đã tạo đợt flash sale. Hãy thêm sách vào đợt này.';
  });
}

export async function deleteFlashSaleAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Xóa đợt flash sale', async ({ db, note }) => {
    const [gone] = await db.delete(flashSales).where(eq(flashSales.id, idOf(form))).returning();
    note(gone?.name ?? '');
    revalidatePath('/', 'layout');
    return 'Đã xóa đợt flash sale.';
  });
}

export async function saveFlashItemAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Lưu sách flash sale', async ({ db, note }) => {
    const { saleId, bookId, price, quota } = read(z.object({
      saleId: z.coerce.number().int().positive(), bookId: z.coerce.number({ error: 'Vui lòng chọn sách.' }).int().positive('Vui lòng chọn sách.'),
      price: fields.integer('Giá flash', 1, 100_000_000), quota: fields.integer('Số suất', 1, 100_000),
    }), form);
    await db.transaction(async tx => {
      const [book] = await tx.select({ price: books.price, title: books.title }).from(books).where(eq(books.id, bookId));
      if (!book) throw new UserError('Không tìm thấy sách.', 'bookId');
      note(`${book.title}, giá ${price}, ${quota} suất`);
      if (price >= book.price) throw new UserError(`Giá flash phải thấp hơn giá bán ${book.price.toLocaleString('vi-VN')}₫.`, 'price');
      const [old] = await tx.select().from(flashItems).where(and(eq(flashItems.saleId, saleId), eq(flashItems.bookId, bookId))).for('update');
      if (old && quota < old.sold) throw new UserError(`Đã bán ${old.sold} suất nên không thể đặt thấp hơn.`, 'quota');
      if (old) await tx.update(flashItems).set({ price, quota }).where(eq(flashItems.id, old.id));
      else await tx.insert(flashItems).values({ saleId, bookId, price, quota });
    });
    revalidatePath('/', 'layout');
    return 'Đã lưu sách trong đợt flash sale.';
  });
}

export async function deleteFlashItemAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khuyen-mai', 'Bỏ sách khỏi flash sale', async ({ db, note }) => {
    const [gone] = await db.delete(flashItems).where(eq(flashItems.id, idOf(form))).returning();
    note(`Sách số ${gone?.bookId}`);
    revalidatePath('/', 'layout');
    return 'Đã bỏ sách khỏi đợt flash sale.';
  });
}

const bookList = (form: FormData) => [...new Set(form.getAll('books').map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, 100);

export async function saveCollectionAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Lưu bộ sưu tập', async ({ db, note }) => {
    const id = Number(form.get('id')) || null;
    const input = read(z.object({
      name: fields.line('tên bộ sưu tập', 80), description: z.string().transform(v => v.normalize('NFC').trim()).pipe(z.string().max(500, 'Tối đa 500 ký tự.')), position: fields.integer('Thứ tự', 0, 1000), active: flag,
    }), form);
    const chosen = bookList(form);
    if (!chosen.length) throw new UserError('Vui lòng chọn ít nhất một cuốn sách.');
    note(`${input.name}, ${chosen.length} cuốn`);
    await db.transaction(async tx => {
      let target = id;
      if (id) await tx.update(collections).set(input).where(eq(collections.id, id));
      else {
        const [row] = await tx.insert(collections).values({ ...input, slug: slugify(input.name) }).onConflictDoNothing().returning();
        if (!row) throw new UserError('Đã có bộ sưu tập trùng tên.', 'name');
        target = row.id;
      }
      const valid = (await tx.select({ id: books.id }).from(books).where(inArray(books.id, chosen))).map(b => b.id);
      await tx.delete(collectionBooks).where(eq(collectionBooks.collectionId, target!));
      if (valid.length) await tx.insert(collectionBooks).values(chosen.filter(b => valid.includes(b)).map((bookId, position) => ({ collectionId: target!, bookId, position })));
    });
    revalidatePath('/', 'layout');
    return 'Đã lưu bộ sưu tập.';
  });
}

export async function deleteCollectionAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Xóa bộ sưu tập', async ({ db, note }) => {
    const [gone] = await db.delete(collections).where(eq(collections.id, idOf(form))).returning();
    note(gone?.name ?? '');
    revalidatePath('/', 'layout');
    return 'Đã xóa bộ sưu tập.';
  });
}

export async function savePostAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Lưu bài viết', async ({ db, note }) => {
    const id = Number(form.get('id')) || null;
    const { active, ...input } = read(z.object({
      title: fields.line('tiêu đề', 150), excerpt: fields.line('tóm tắt', 300), body: fields.paragraph('nội dung', 30_000, 50), active: flag,
    }), form);
    const values = { ...input, published: active, bookIds: bookList(form) };
    note(input.title);
    if (id) await db.update(posts).set(values).where(eq(posts.id, id));
    else {
      const slug = slugify(input.title);
      const [taken] = await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, slug));
      await db.insert(posts).values({ ...values, slug: taken ? `${slug}-${randomUUID().slice(0, 6)}` : slug });
    }
    revalidatePath('/', 'layout');
    redirect('/admin/bai-viet?da-luu=1');
  });
}

export async function deletePostAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('noi-dung', 'Xóa bài viết', async ({ db, note }) => {
    const [gone] = await db.delete(posts).where(eq(posts.id, idOf(form))).returning();
    note(gone?.title ?? '');
    revalidatePath('/', 'layout');
    return 'Đã xóa bài viết.';
  });
}

export async function giveStarsAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run('khach-hang', 'Điều chỉnh sao', async ({ db, note }) => {
    const { id, amount, note: note_ } = read(z.object({ id: z.coerce.number().int().positive(), amount: fields.integer('Số sao', -100_000, 100_000).refine(v => v !== 0, 'Số sao phải khác 0.'), note: fields.line('lý do', 120) }), form);
    await db.transaction(async tx => {
      const [person] = await tx.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, id)).for('update');
      if (!person) throw new UserError('Không tìm thấy khách hàng.');
      note(`${person.email}: ${amount} sao, ${note_}`);
      if (await starBalance(tx, id) + amount < 0) throw new UserError('Khách không có đủ số sao để trừ.', 'amount');
      await tx.insert(starEvents).values({ userId: id, amount, kind: 'admin', note: note_ });
      await notify(tx, id, amount > 0 ? `Bạn được tặng ${amount} sao` : `Nhà sách điều chỉnh ${amount} sao`, note_, '/tai-khoan/sao-thuong');
    });
    revalidatePath('/admin/khach-hang');
    return 'Đã cập nhật sao thưởng.';
  });
}
