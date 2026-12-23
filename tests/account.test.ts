import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeBackup, openBackup, restoreBackup, tablesInOrder } from '@/lib/backup';
import type { DB } from '@/lib/db';
import { auditLogs, books, cartItems, errorLogs, images, notifications, orders, pageViews, sessions, users, visitors, wishlists } from '@/lib/db/schema';
import { seedExtras } from '@/lib/db/seed-extras';
import { seedMore } from '@/lib/db/seed-more';
import { can } from '@/lib/permissions';
import { remindCarts } from '@/lib/remind';
import { seasonNow } from '@/lib/season';
import { createSession, login, register } from '@/lib/services/accounts';
import { replaceCart } from '@/lib/services/cart';
import { googleProfile, signInWithGoogle } from '@/lib/services/google';
import { cleanPath, countView, logError, salesReport } from '@/lib/services/insight';
import { changeStatus, placeOrder } from '@/lib/services/orders';
import { enableTotp, issueTicket, passSecondStep } from '@/lib/services/two-factor';
import { checkTotp, currentStep, newTotpSecret, totpAt } from '@/lib/totp';
import { bookBySlug, freshDb, orderInput } from './helpers';

let pg: Awaited<ReturnType<typeof freshDb>>;
let db: DB;
beforeAll(async () => { pg = await freshDb(); db = pg.db; }, 60_000);
afterAll(() => pg.close());
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const person = async (email: string, extra = {}) => (await db.insert(users).values({ name: 'Người Thử', email, passwordHash: '', ...extra }).returning())[0]!;

describe('xác thực hai lớp', () => {
  it('khớp bộ số mẫu của RFC 6238', () => {
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
    expect(totpAt(secret, Math.floor(59 / 30))).toBe('287082');
    expect(totpAt(secret, Math.floor(1111111109 / 30))).toBe('081804');
    expect(totpAt(secret, Math.floor(20000000000 / 30))).toBe('353130');
    expect(newTotpSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });

  it('mỗi mã dùng một lần, mã dự phòng cũng vậy, sai quá nhiều thì bị chặn', async () => {
    const user = await person('2fa@example.com');
    const secret = newTotpSecret();
    await expect(enableTotp(db, user, secret, '000000')).rejects.toThrow('Mã chưa đúng');
    const codes = await enableTotp(db, user, secret, totpAt(secret, currentStep()));
    expect(new Set(codes).size).toBe(8);
    const ticket = await issueTicket(db, user.id);
    await expect(passSecondStep(db, ticket, totpAt(secret, currentStep()))).rejects.toThrow('đã được dùng');
    expect((await passSecondStep(db, ticket, codes[0]!.toLowerCase())).id).toBe(user.id);
    await expect(passSecondStep(db, ticket, codes[1]!)).rejects.toThrow('hết hạn');
    const again = await issueTicket(db, user.id);
    await expect(passSecondStep(db, again, codes[0]!)).rejects.toThrow('đã được dùng');
    for (let i = 0; i < 3; i++) await expect(passSecondStep(db, again, '123456')).rejects.toThrow();
    await expect(passSecondStep(db, again, codes[1]!)).rejects.toThrow(/quá nhiều|thử lại/i);
    expect(checkTotp(secret, totpAt(secret, currentStep() - 1), currentStep() - 1)).toBeNull();
  });
});

describe('đăng nhập Google', () => {
  const config = { clientId: 'app', clientSecret: 's', authUrl: 'https://g.test/auth', tokenUrl: 'https://g.test/token' };
  const claims = { iss: 'https://accounts.google.com', aud: 'app', sub: '1001', email: 'Moi@Gmail.com', email_verified: true, name: 'Người Mới', nonce: 'n1', exp: Date.now() / 1000 + 600 };
  const answer = (change = {}) => vi.stubGlobal('fetch', vi.fn(async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify({ ...claims, ...change })).toString('base64url')}.y` })));
  const ask = () => googleProfile(config, { code: 'c', verifier: 'v', nonce: 'n1', redirectUri: 'https://shop.test/cb' });

  it('từ chối thông tin sai người nhận, sai nonce, hết hạn hoặc email chưa xác thực', async () => {
    answer();
    expect(await ask()).toEqual({ sub: '1001', email: 'moi@gmail.com', name: 'Người Mới' });
    for (const bad of [{ aud: 'khac' }, { nonce: 'n2' }, { exp: 1 }, { email_verified: false }, { iss: 'https://evil.test' }]) { answer(bad); await expect(ask()).rejects.toThrow('không hợp lệ'); }
  });

  it('tạo tài khoản, nhận đơn cũ, và vô hiệu mật khẩu do người khác đặt trước', async () => {
    const book = await bookBySlug(db, 'co-be-matilda');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { email: 'chu@gmail.com' }));
    const squatter = await register(db, { name: 'Kẻ Giành', email: 'chu@gmail.com', password: 'matkhau123' }, '1.1.1.1');
    await createSession(db, squatter.id);
    const user = await signInWithGoogle(db, { sub: '77', email: 'chu@gmail.com', name: 'Chủ' });
    expect(user.id).toBe(squatter.id);
    expect(await db.select().from(sessions).where(eq(sessions.userId, user.id))).toHaveLength(0);
    await expect(login(db, 'chu@gmail.com', 'matkhau123', '1.1.1.1')).rejects.toThrow('không đúng');
    expect((await db.select().from(orders).where(eq(orders.id, order.id)))[0]!.userId).toBe(user.id);
    expect((await signInWithGoogle(db, { sub: '77', email: 'doi@gmail.com', name: 'Chủ' })).id).toBe(user.id);
    await db.update(users).set({ locked: true }).where(eq(users.id, user.id));
    await expect(signInWithGoogle(db, { sub: '77', email: 'chu@gmail.com', name: 'Chủ' })).rejects.toThrow('khóa');
  });
});

it('nhân viên chỉ làm được phần việc được giao', () => {
  const staff = { role: 'staff' as const, permissions: ['kho'] };
  expect([can(staff, 'kho'), can(staff, 'don-hang'), can({ role: 'admin', permissions: [] }, 'don-hang'), can({ role: 'customer', permissions: ['kho'] }, 'kho')]).toEqual([true, false, true, false]);
});

it('nhắc giỏ hàng bỏ quên đúng một lần', async () => {
  const user = await person('gio@example.com');
  await replaceCart(db, user.id, [{ id: (await bookBySlug(db, 'co-be-matilda')).id, quantity: 1 }]);
  expect(await remindCarts(db)).toBe(0);
  const later = Date.now() + 30 * 3600_000;
  expect(await remindCarts(db, later)).toBe(1);
  expect(await remindCarts(db, later + 3600_000)).toBe(0);
  expect((await db.select().from(notifications).where(eq(notifications.userId, user.id)))[0]!.title).toContain('Giỏ hàng');
});

describe('thống kê và báo cáo', () => {
  it('đếm khách theo ngày, không lưu địa chỉ mạng hay đường dẫn riêng', async () => {
    expect(['/sach/abc?x=1', '/don-hang/GS1?key=2', '/admin/kho', '//evil', '/a b'].map(cleanPath)).toEqual(['/sach/abc', '/don-hang', null, '//evil', null]);
    for (const ip of ['1.2.3.4', '1.2.3.4', '5.6.7.8']) await countView(db, '/sach', ip, 'Firefox');
    await countView(db, '/sach', '9.9.9.9', 'Googlebot');
    expect((await db.select().from(pageViews))[0]!.views).toBe(3);
    const seen = await db.select().from(visitors);
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen)).not.toContain('1.2.3.4');
  });

  it('gộp lỗi giống nhau và mở lại khi lỗi quay lại', async () => {
    await logError(db, 'server', { message: 'Hỏng ở dòng 12', path: '/x?key=mat' });
    await db.update(errorLogs).set({ resolved: true });
    await logError(db, 'server', { message: 'Hỏng ở dòng 15' });
    const rows = await db.select().from(errorLogs);
    expect(rows.map(r => [r.times, r.resolved, r.path])).toEqual([[2, false, '/x']]);
  });

  it('lãi gộp bằng tiền thu được trừ giá vốn', async () => {
    const book = await bookBySlug(db, 'khong-gia-dinh');
    await db.update(books).set({ cost: 80_000 }).where(eq(books.id, book.id));
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 2 }]));
    for (const s of ['confirmed', 'shipping', 'completed'] as const) await changeStatus(db, order.id, s);
    const report = await salesReport(db, 7);
    expect(report.total).toMatchObject({ revenue: order.total, cost: 160_000, profit: order.total - 160_000, orders: 1 });
    expect(report.days).toHaveLength(7);
    expect(report.days.at(-1)!.revenue).toBe(order.total);
  });
});

it('hiệu ứng mùa đổi theo ngày Việt Nam', () => {
  const at = (day: string) => seasonNow('tu-dong', new Date(`${day}T12:00:00+07:00`));
  expect([at('2026-12-24'), at('2027-01-05'), at('2027-01-25'), at('2027-02-15'), at('2027-02-16'), at('2027-07-01')]).toEqual(['noel', null, 'tet', 'tet', null, null]);
  expect([seasonNow('tat'), seasonNow('tet')]).toEqual([null, 'tet']);
});

it('sao lưu rồi khôi phục sang cơ sở dữ liệu trống, giữ nguyên mọi bảng', async () => {
  await seedExtras(db);
  expect(await seedMore(db)).toBe(true);
  expect(await seedMore(db)).toBe(false);
  const user = await person('luu@example.com', { permissions: ['kho'], role: 'staff' });
  await db.insert(wishlists).values({ userId: user.id, bookId: (await bookBySlug(db, 'co-be-matilda')).id });
  await db.insert(images).values({ id: 'anh-1', mime: 'image/png', data: Buffer.from([0, 255, 10, 92, 34]) });
  await db.insert(auditLogs).values({ userId: user.id, userName: 'A "b" \\ c', action: 'x', detail: 'Dòng 1\nDòng 2' });
  const file = await makeBackup(db, 'mat khau rat dai');
  expect(file.includes(Buffer.from('luu@example.com'))).toBe(false);
  await expect(openBackup(file, 'sai mat khau roi')).rejects.toThrow('Sai mật khẩu');
  const backup = await openBackup(file, 'mat khau rat dai');
  const other = await freshDb();
  try {
    await restoreBackup(other.db, backup);
    const dump = async (which: DB) => JSON.stringify([await which.select().from(users).orderBy(users.id), await which.select().from(images), await which.select().from(auditLogs).orderBy(auditLogs.id), await which.select().from(books).orderBy(books.id), await which.select().from(orders).orderBy(orders.id), await which.select().from(cartItems)]);
    expect(await dump(other.db)).toBe(await dump(db));
    // Mã tự tăng tiếp nối đúng chỗ, không đụng dòng cũ
    const [next] = await other.db.insert(users).values({ name: 'Sau', email: 'sau@example.com', passwordHash: '' }).returning();
    expect(next!.id).toBeGreaterThan(user.id);
  } finally { await other.close(); }
  const order = tablesInOrder();
  expect(order.indexOf('users')).toBeLessThan(order.indexOf('orders'));
  expect(order.indexOf('orders')).toBeLessThan(order.indexOf('returns'));
}, 60_000);
