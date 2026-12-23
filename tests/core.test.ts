import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { books, orderEvents, orders, payments, sessions, users, vouchers } from '@/lib/db/schema';
import type { DB } from '@/lib/db';
import * as accounts from '@/lib/services/accounts';
import {
  cancelByCustomer, cancelExpiredOrders, changeStatus, confirmMoney, parseCart, placeOrder, quoteCart,
} from '@/lib/services/orders';
import { settlePayment, startPayment } from '@/lib/payments';
import { readVnpayResult, vnpayPaymentUrl } from '@/lib/payments/vnpay';
import { readMomoResult } from '@/lib/payments/momo';
import { fold, safePath, slugify } from '@/lib/text';
import { verifyPassword } from '@/lib/crypto';
import { bookBySlug, freshDb, hmac, orderInput } from './helpers';

let pg: Awaited<ReturnType<typeof freshDb>>;
let db: DB;
beforeEach(async () => { pg = await freshDb(); db = pg.db; });
afterEach(async () => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); await pg.close(); });

const stockOf = async (id: number) => (await db.select().from(books).where(eq(books.id, id)))[0]!.stock;
const orderOf = async (id: number) => (await db.select().from(orders).where(eq(orders.id, id)))[0]!;

describe('văn bản', () => {
  it('bỏ dấu, tạo slug và chặn chuyển hướng ra ngoài', () => {
    expect(fold('  Đồi  GIÓ hú ')).toBe('doi gio hu');
    expect(fold('Nguyễn'.normalize('NFD'))).toBe('nguyen');
    expect(slugify('Zoey & Xá xị – Tập 8!')).toBe('zoey-xa-xi-tap-8');
    expect(safePath('/tai-khoan?a=1')).toBe('/tai-khoan?a=1');
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/a b', null]) expect(safePath(bad)).toBe('/');
  });
});

describe('tài khoản', () => {
  const me = { name: 'Nguyễn Khánh', email: 'khanh@example.com', password: 'matkhau123' };

  it('băm mật khẩu, đăng nhập và phiên làm việc', async () => {
    const user = await accounts.register(db, me, 'ip');
    expect(user.passwordHash).not.toContain(me.password);
    expect(await verifyPassword(me.password, user.passwordHash)).toBe(true);
    await expect(accounts.register(db, me, 'ip')).rejects.toThrow('đã có tài khoản');
    const token = await accounts.createSession(db, user.id);
    expect((await accounts.findSession(db, token))?.email).toBe(me.email);
    expect((await db.select().from(sessions))[0]!.tokenHash).not.toBe(token);
    await accounts.endSession(db, token);
    expect(await accounts.findSession(db, token)).toBeNull();
  });

  it('khóa tạm sau 5 lần sai, thông báo giống nhau cho email không tồn tại', async () => {
    await accounts.register(db, me, 'ip');
    const wrong = await accounts.login(db, me.email, 'sai', 'ip').catch(e => e.message);
    const unknown = await accounts.login(db, 'la@example.com', 'sai', 'ip').catch(e => e.message);
    expect(wrong).toBe(unknown);
    for (let i = 0; i < 4; i++) await accounts.login(db, me.email, 'sai', 'ip').catch(() => {});
    await expect(accounts.login(db, me.email, me.password, 'ip')).rejects.toThrow('quá nhiều lần');
    expect((await accounts.login(db, me.email, me.password, 'ip-khac')).email).toBe(me.email);
  });

  it('đặt lại mật khẩu: liên kết dùng một lần và đăng xuất mọi thiết bị', async () => {
    const user = await accounts.register(db, me, 'ip');
    const session = await accounts.createSession(db, user.id);
    const old = await accounts.issueToken(db, user.id, 'reset');
    const token = await accounts.issueToken(db, user.id, 'reset');
    await expect(accounts.resetPassword(db, old, 'moi456789')).rejects.toThrow('hết hạn');
    await expect(accounts.verifyEmail(db, token)).rejects.toThrow('hết hạn');
    await accounts.resetPassword(db, token, 'moi456789');
    await expect(accounts.resetPassword(db, token, 'khac456789')).rejects.toThrow('hết hạn');
    expect(await accounts.findSession(db, session)).toBeNull();
    expect((await accounts.login(db, me.email, 'moi456789', 'ip')).emailVerifiedAt).not.toBeNull();
  });

  it('đơn của khách vãng lai chỉ gắn vào tài khoản sau khi xác thực email', async () => {
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { email: me.email }));
    const user = await accounts.register(db, me, 'ip');
    expect((await orderOf(order.id)).userId).toBeNull();
    await accounts.verifyEmail(db, await accounts.issueToken(db, user.id, 'verify'));
    expect((await orderOf(order.id)).userId).toBe(user.id);
  });

  it('chỉ tạo được một quản trị viên đầu tiên, tài khoản bị khóa mất phiên', async () => {
    const admin = await accounts.createFirstAdmin(db, me);
    expect(admin.role).toBe('admin');
    await expect(accounts.createFirstAdmin(db, { ...me, email: 'b@example.com' })).rejects.toThrow('đã có quản trị viên');
    const token = await accounts.createSession(db, admin.id);
    await db.update(users).set({ locked: true });
    expect(await accounts.findSession(db, token)).toBeNull();
    await expect(accounts.login(db, me.email, me.password, 'ip')).rejects.toThrow('bị khóa');
  });
});

describe('đơn hàng', () => {
  it('từ chối giỏ hàng sai', () => {
    for (const bad of [null, [], 'x', [1], [{ id: 1, quantity: 0 }], [{ id: 1, quantity: -1 }], [{ id: 1, quantity: 21 }], [{ id: 1, quantity: 1.5 }],
      [{ id: '1', quantity: 1 }], [{ id: 1, quantity: 1 }, { id: 1, quantity: 1 }], [{ id: 2 ** 40, quantity: 1 }]]) expect(() => parseCart(bad)).toThrow();
  });

  it('tính tiền ở máy chủ, trừ kho, hủy thì trả kho', async () => {
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const input = await orderInput(db, [{ id: book.id, quantity: 2 }]);
    await expect(placeOrder(db, { ...input, expectedTotal: 1 })).rejects.toThrow('vừa thay đổi');
    expect(await stockOf(book.id)).toBe(50);
    const order = await placeOrder(db, input);
    expect(order.total).toBe(22_500 * 2 + 30_000);
    expect(order.code).toMatch(/^GS\d{6}[2-9A-Z]{4}$/);
    expect(await stockOf(book.id)).toBe(48);
    await cancelByCustomer(db, order.id);
    await expect(cancelByCustomer(db, order.id)).rejects.toThrow();
    expect(await stockOf(book.id)).toBe(50);
  });

  it('miễn phí giao hàng khi đủ mức, báo hết hàng', async () => {
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const many = await quoteCart(db, [{ id: book.id, quantity: 20 }], null);
    expect(many.shipping).toBe(30_000);
    await db.update(books).set({ price: 25_000 }).where(eq(books.id, book.id));
    expect((await quoteCart(db, [{ id: book.id, quantity: 20 }], null)).shipping).toBe(0);
    await db.update(books).set({ stock: 1 }).where(eq(books.id, book.id));
    await expect(quoteCart(db, [{ id: book.id, quantity: 2 }], null)).rejects.toThrow('chỉ còn 1 cuốn');
    await db.update(books).set({ active: false }).where(eq(books.id, book.id));
    await expect(quoteCart(db, [{ id: book.id, quantity: 1 }], null)).rejects.toThrow('không còn được bán');
  });

  it('mã giảm giá: điều kiện, mức trần, mỗi khách một lần', async () => {
    const manga = await bookBySlug(db, 'one-piece-tap-32');
    const vn = await bookBySlug(db, 'vo-quang-mot-doi-tho-van');
    const quote = (id: number, quantity: number, code: string) => quoteCart(db, [{ id, quantity }], code);
    expect((await quote(manga.id, 10, ' pdbmc01t12 ')).discount).toBe(20_000);
    await expect(quote(vn.id, 10, 'PDBMC01T12')).rejects.toThrow('đúng thể loại');
    expect((await quote(vn.id, 3, 'PDBVN17T10')).discount).toBe(15_000);
    await expect(quote(vn.id, 10, 'PDBVN17T10')).rejects.toThrow('đã được miễn phí');
    expect((await quote(vn.id, 20, 'PDBTD14T10')).discount).toBe(70_000);
    await expect(quote(manga.id, 1, 'KHONGCO')).rejects.toThrow('không tồn tại');
    const items = [{ id: manga.id, quantity: 10 }];
    const first = await placeOrder(db, await orderInput(db, items, { voucher: 'PDBTS27T03' }));
    await expect(placeOrder(db, await orderInput(db, items, { voucher: 'PDBTS27T03' }))).rejects.toThrow('dùng mã giảm giá này rồi');
    await cancelByCustomer(db, first.id);
    await placeOrder(db, await orderInput(db, items, { voucher: 'PDBTS27T03' }));
    expect((await db.select().from(vouchers).where(eq(vouchers.code, 'PDBTS27T03')))[0]!.used).toBe(1);
  });

  it('quy trình trạng thái và hoàn tiền', async () => {
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const cod = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }]));
    await expect(changeStatus(db, cod.id, 'completed')).rejects.toThrow('không thể chuyển');
    await changeStatus(db, cod.id, 'confirmed');
    await expect(cancelByCustomer(db, cod.id)).rejects.toThrow('không thể tự hủy');
    await changeStatus(db, cod.id, 'shipping');
    expect((await changeStatus(db, cod.id, 'completed')).paymentStatus).toBe('paid');
    const bank = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { paymentMethod: 'bank' }));
    await expect(changeStatus(db, bank.id, 'confirmed')).rejects.toThrow('cần được thanh toán');
    expect((await confirmMoney(db, bank.id)).paymentStatus).toBe('paid');
    expect((await changeStatus(db, bank.id, 'cancelled')).paymentStatus).toBe('refund_needed');
    expect((await confirmMoney(db, bank.id)).paymentStatus).toBe('refunded');
    await expect(confirmMoney(db, bank.id)).rejects.toThrow('không cần');
  });

  it('tự hủy đơn trả trước quá hạn và trả sách về kho', async () => {
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 3 }], { paymentMethod: 'vnpay' }));
    expect(await cancelExpiredOrders(db)).toHaveLength(0);
    await db.update(orders).set({ expiresAt: new Date(Date.now() - 6 * 60_000) }).where(eq(orders.id, order.id));
    expect(await cancelExpiredOrders(db)).toHaveLength(1);
    expect(await stockOf(book.id)).toBe(50);
    expect((await orderOf(order.id)).status).toBe('cancelled');
  });
});

describe('VNPay', () => {
  const config = { tmnCode: 'TESTCODE', secret: 'bi-mat', url: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html', sandbox: true };
  const reply = (params: Record<string, string>, secret = config.secret) => {
    const query = Object.keys(params).sort().map(k => `${k}=${encodeURIComponent(params[k]!).replace(/%20/g, '+')}`).join('&');
    return new URLSearchParams(`${query}&vnp_SecureHash=${hmac('sha512', secret, query)}`);
  };

  it('tạo địa chỉ thanh toán đúng tài liệu', () => {
    const url = new URL(vnpayPaymentUrl(config, {
      txnRef: 'GS1T1', amount: 75_000, orderInfo: 'Thanh toan don hang GS1', returnUrl: 'https://a.vn/api/vnpay/return', ip: '1.2.3.4',
      createdAt: new Date('2026-12-23T18:30:00Z'), expiresAt: new Date('2026-12-23T18:45:00Z'),
    }));
    expect(url.searchParams.get('vnp_Amount')).toBe('7500000');
    expect(url.searchParams.get('vnp_CreateDate')).toBe('20261224013000');
    expect(url.searchParams.get('vnp_ExpireDate')).toBe('20261224014500');
    const [signed, hash] = url.search.slice(1).split('&vnp_SecureHash=');
    expect(signed).toContain('vnp_OrderInfo=Thanh+toan+don+hang+GS1');
    expect(signed).toContain('vnp_ReturnUrl=https%3A%2F%2Fa.vn%2Fapi%2Fvnpay%2Freturn');
    expect(signed!.split('&')).toEqual([...signed!.split('&')].sort());
    expect(hash).toBe(hmac('sha512', config.secret, signed!));
  });

  it('ghi nhận một lần duy nhất, từ chối chữ ký và số tiền sai', async () => {
    vi.stubEnv('VNPAY_TMN_CODE', config.tmnCode); vi.stubEnv('VNPAY_HASH_SECRET', config.secret);
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { paymentMethod: 'vnpay' }));
    const txnRef = new URL(await startPayment(db, order.id, '1.1.1.1')).searchParams.get('vnp_TxnRef')!;
    const params = {
      vnp_TxnRef: txnRef, vnp_Amount: String(order.total * 100), vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: '1414',
      vnp_TmnCode: config.tmnCode, vnp_OrderInfo: 'Thanh toan don hang', vnp_BankCode: 'NCB',
    };
    expect(readVnpayResult(config, reply(params, 'khoa-gia'))).toBeNull();
    const tampered = reply(params); tampered.set('vnp_Amount', '100');
    expect(readVnpayResult(config, tampered)).toBeNull();
    const ok = readVnpayResult(config, reply(params))!;
    expect((await settlePayment(db, 'vnpay', { ...ok, amount: 1 })).outcome).toBe('wrong_amount');
    expect((await settlePayment(db, 'momo', ok)).outcome).toBe('not_found');
    const results = await Promise.all([settlePayment(db, 'vnpay', ok), settlePayment(db, 'vnpay', ok), settlePayment(db, 'vnpay', ok)]);
    expect(results.map(r => r.outcome).sort()).toEqual(['already', 'already', 'paid']);
    expect((await orderOf(order.id)).paymentStatus).toBe('paid');
    await expect(startPayment(db, order.id, '1.1.1.1')).rejects.toThrow('đã được thanh toán');
  });

  it('trả hỏng thì thử lại được, tiền về muộn thì đánh dấu hoàn', async () => {
    vi.stubEnv('VNPAY_TMN_CODE', config.tmnCode); vi.stubEnv('VNPAY_HASH_SECRET', config.secret);
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { paymentMethod: 'vnpay' }));
    const start = async () => new URL(await startPayment(db, order.id, '1.1.1.1')).searchParams.get('vnp_TxnRef')!;
    const first = await start();
    await new Promise(r => setTimeout(r, 5));
    const second = await start();
    expect(second).not.toBe(first);
    const result = (txnRef: string, success: boolean) => settlePayment(db, 'vnpay', { txnRef, success, amount: order.total, providerTxn: '9', raw: {} });
    expect((await result(first, false)).outcome).toBe('failed');
    expect((await orderOf(order.id)).status).toBe('pending');
    await cancelByCustomer(db, order.id);
    expect((await result(second, true)).outcome).toBe('late');
    expect((await orderOf(order.id)).paymentStatus).toBe('refund_needed');
    expect((await db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id))).at(-1)!.message).toContain('cần hoàn lại');
    await expect(start()).rejects.toThrow('đã hủy hoặc quá hạn');
  });
});

describe('MoMo', () => {
  const env = { MOMO_PARTNER_CODE: 'PARTNER', MOMO_ACCESS_KEY: 'access', MOMO_SECRET_KEY: 'secret' };

  it('ký yêu cầu đúng thứ tự trường và đọc kết quả', async () => {
    Object.entries(env).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.stubEnv('SITE_URL', 'https://gstar.example');
    let sent: Record<string, string | number> = {};
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      expect(url).toBe('https://test-payment.momo.vn/v2/gateway/api/create');
      sent = JSON.parse(String(init.body));
      return Response.json({ resultCode: 0, payUrl: 'https://test-payment.momo.vn/v2/gateway/pay?t=abc' });
    });
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { paymentMethod: 'momo' }));
    expect(await startPayment(db, order.id, '1.1.1.1')).toContain('test-payment.momo.vn');
    const raw = `accessKey=access&amount=${sent.amount}&extraData=&ipnUrl=https://gstar.example/api/momo/ipn&orderId=${sent.orderId}&orderInfo=${sent.orderInfo}&partnerCode=PARTNER&redirectUrl=https://gstar.example/api/momo/return&requestId=${sent.requestId}&requestType=captureWallet`;
    expect(sent.signature).toBe(hmac('sha256', 'secret', raw));

    const config = { partnerCode: 'PARTNER', accessKey: 'access', secret: 'secret', endpoint: '', sandbox: true };
    const ipn: Record<string, unknown> = {
      partnerCode: 'PARTNER', orderId: sent.orderId, requestId: sent.requestId, amount: sent.amount, orderInfo: sent.orderInfo, orderType: 'momo_wallet',
      transId: 2147483650, resultCode: 0, message: 'Thành công.', payType: 'qr', responseTime: 1766460000000, extraData: '',
    };
    const text = `accessKey=access&amount=${ipn.amount}&extraData=&message=Thành công.&orderId=${ipn.orderId}&orderInfo=${ipn.orderInfo}&orderType=momo_wallet&partnerCode=PARTNER&payType=qr&requestId=${ipn.requestId}&responseTime=1766460000000&resultCode=0&transId=2147483650`;
    ipn.signature = hmac('sha256', 'secret', text);
    expect(readMomoResult(config, { ...ipn, amount: 1 })).toBeNull();
    expect(readMomoResult(config, { ...ipn, resultCode: 9000 })).toBeNull();
    const result = readMomoResult(config, ipn)!;
    expect((await settlePayment(db, 'momo', result)).outcome).toBe('paid');
    expect((await db.select().from(payments))[0]).toMatchObject({ status: 'success', providerTxn: '2147483650' });
  });

  it('MoMo từ chối thì giữ đơn và báo khách thử lại', async () => {
    Object.entries(env).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.stubGlobal('fetch', async () => new Response('<html>403</html>', { status: 403 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const book = await bookBySlug(db, 'one-piece-tap-32');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { paymentMethod: 'momo' }));
    await expect(startPayment(db, order.id, '1.1.1.1')).rejects.toThrow('Chưa kết nối được MoMo');
    expect((await orderOf(order.id)).status).toBe('pending');
  });
});
