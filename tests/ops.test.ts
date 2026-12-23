import { createHmac } from 'node:crypto';
import { asc, eq, sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { DB } from '@/lib/db';
import { bankTransactions, books, bundleBooks, bundles, orders, returnItems, shipments, starEvents, stockMoves, users, type User } from '@/lib/db/schema';
import { matchReceipt, importBooks } from '@/lib/import';
import { bundleHits } from '@/lib/pricing';
import { readSepay, sepayTrusted } from '@/lib/sepay';
import { codesIn, assignTransfer, receiveTransfer } from '@/lib/services/bank';
import { changeStatus, placeOrder, quoteCart } from '@/lib/services/orders';
import { decideReturn, finishReturn, receiveReturn, requestReturn, returnable } from '@/lib/services/returns';
import { applyNews, cancelShipment, carrierFee, shipManually, shipWithGhn } from '@/lib/services/shipping';
import { starBalance } from '@/lib/services/stars';
import { countStock, createReceipt, moveStock, openingMoves } from '@/lib/services/stock';
import { readNumber, readTable, writeXlsx } from '@/lib/sheet';
import { bookBySlug, freshDb, orderInput } from './helpers';

let pg: Awaited<ReturnType<typeof freshDb>>;
let db: DB;
let khach: User;
beforeAll(async () => {
  pg = await freshDb();
  db = pg.db;
  await openingMoves(db);
  khach = (await db.insert(users).values({ name: 'Khánh', email: 'khach@example.com', passwordHash: 'x' }).returning())[0]!;
}, 60_000);
afterAll(() => pg.close());
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const photo = { mime: 'image/png', data: Buffer.from('x') };
const place = { street: '12 Nguyễn Văn Bảo', ward: 'Phường Hạnh Thông', province: 'TP. Hồ Chí Minh' };
async function delivered(items: { id: number; quantity: number }[], extra = {}) {
  const order = await placeOrder(db, await orderInput(db, items, { userId: khach.id, ...extra }));
  await changeStatus(db, order.id, 'confirmed');
  await changeStatus(db, order.id, 'shipping');
  return changeStatus(db, order.id, 'completed');
}

describe('kho hàng', () => {
  it('thẻ kho luôn khớp với tồn kho sau khi bán, hủy và nhập', async () => {
    const book = await bookBySlug(db, 'mia-va-trang-trai-de-cua-noi');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 3 }]));
    await changeStatus(db, order.id, 'cancelled');
    await createReceipt(db, { supplierId: null, note: '', userId: null, items: [{ bookId: book.id, quantity: 5, cost: 20_000 }] });
    await countStock(db, book.id, book.stock + 4, 'Mất một cuốn', khach.id);
    const now = await bookBySlug(db, book.slug);
    const moves = await db.select().from(stockMoves).where(eq(stockMoves.bookId, book.id)).orderBy(asc(stockMoves.id));
    expect(now.stock).toBe(book.stock + 4);
    expect(moves.map(m => m.kind)).toEqual(['adjust', 'order', 'cancel', 'receipt', 'adjust']);
    expect(moves.reduce((s, m) => s + m.change, 0)).toBe(now.stock);
    expect(moves.at(-1)!.after).toBe(now.stock);
  });

  it('tính giá vốn bình quân và không cho tồn kho xuống dưới 0', async () => {
    const book = await bookBySlug(db, 'cau-be-dong-song');
    await db.update(books).set({ stock: 10, cost: 30_000 }).where(eq(books.id, book.id));
    await createReceipt(db, { supplierId: null, note: '', userId: null, items: [{ bookId: book.id, quantity: 30, cost: 34_000 }] });
    expect((await bookBySlug(db, book.slug)).cost).toBe(33_000);
    await expect(db.transaction(tx => moveStock(tx, { bookId: book.id, change: -41, kind: 'adjust' }))).rejects.toThrow('chỉ còn 40');
  });
});

describe('combo', () => {
  const rules = [{ id: 1, slug: 'a', name: 'A', percent: 10, bookIds: [1, 2] }, { id: 2, slug: 'b', name: 'B', percent: 20, bookIds: [2, 3] }];
  const line = (id: number, quantity: number, flash = false) => ({ id, quantity, price: 100_000, flash });

  it('mỗi cuốn chỉ tính vào một bộ, ưu tiên bộ giảm nhiều hơn', () => {
    expect(bundleHits([line(1, 1), line(2, 1), line(3, 1)], rules)).toEqual([{ id: 2, name: 'B', sets: 1, amount: 40_000 }]);
    expect(bundleHits([line(1, 2), line(2, 3), line(3, 1)], rules).map(h => [h.name, h.sets, h.amount])).toEqual([['B', 1, 40_000], ['A', 2, 40_000]]);
    expect(bundleHits([line(1, 1), line(2, 1, true)], rules)).toEqual([]);
  });

  it('giảm giá trong đơn hàng và chia đúng tiền hoàn khi trả một phần', async () => {
    const [a, b] = [await bookBySlug(db, 'zoey-va-xa-xi-tap-1-keo-deo-va-nhung-chu-rong'), await bookBySlug(db, 'zoey-va-xa-xi-tap-8-bip-va-hoa-hong')];
    const [set] = await db.insert(bundles).values({ slug: 'zoey', name: 'Zoey', percent: 10 }).returning();
    await db.insert(bundleBooks).values([{ bundleId: set!.id, bookId: a.id }, { bundleId: set!.id, bookId: b.id }]);
    const order = await delivered([{ id: a.id, quantity: 1 }, { id: b.id, quantity: 1 }]);
    expect(order.bundleDiscount).toBe(5400);
    expect(order.total).toBe(54_000 - 5400 + order.shipping);
    const { items } = await returnable(db, order);
    expect(items.map(i => i.back)).toEqual([24_300, 24_300]);
    await db.delete(bundles).where(eq(bundles.id, set!.id));
  });
});

describe('đổi trả', () => {
  it('hoàn tiền: đi đủ các bước, trừ lại sao, không trả quá số đã mua', async () => {
    const book = await bookBySlug(db, 'co-be-matilda');
    const before = await starBalance(db, khach.id);
    const order = await delivered([{ id: book.id, quantity: 2 }]);
    expect(await starBalance(db, khach.id)).toBe(before + 108);
    const ask = (quantity: number, extra = {}) => requestReturn(db, order.id, { kind: 'refund', reason: 'loi-in', detail: 'Mờ chữ từ trang 10', refundTo: 'VCB 001', items: [{ bookId: book.id, quantity }], pictures: [photo], ...extra });
    await expect(ask(1, { pictures: [] })).rejects.toThrow('ít nhất một ảnh');
    await expect(ask(3)).rejects.toThrow('chỉ còn 2');
    const first = await ask(1);
    expect(first.refundAmount).toBe(54_000);
    await expect(ask(2)).rejects.toThrow('chỉ còn 1');
    await decideReturn(db, first.id, true, 'Gửi về kho');
    await expect(decideReturn(db, first.id, true, '')).rejects.toThrow('đã được xử lý');
    const stock = (await bookBySlug(db, book.slug)).stock;
    await receiveReturn(db, first.id, true, khach.id);
    expect((await bookBySlug(db, book.slug)).stock).toBe(stock + 1);
    await expect(finishReturn(db, first.id, order.total + 1, khach.id)).rejects.toThrow('Số tiền hoàn');
    const { order: done, row } = await finishReturn(db, first.id, 54_000, khach.id);
    expect([done.id, row.status, row.refundTo]).toEqual([order.id, 'done', '']);
    const [saved] = await db.select().from(orders).where(eq(orders.id, order.id));
    expect([saved!.refunded, saved!.paymentStatus]).toEqual([54_000, 'paid']);
    expect(await starBalance(db, khach.id)).toBe(before + 54);
    // Trả nốt cuốn còn lại vì lỗi của nhà sách, tiền không vượt quá phần chưa hoàn
    const second = await ask(1);
    expect(second.refundAmount).toBeLessThanOrEqual(order.total - 54_000);
  });

  it('trả cả đơn vì lỗi nhà sách thì hoàn cả phí giao, đổi ý thì không', async () => {
    const book = await bookBySlug(db, 'cong-chua-nho');
    const order = await delivered([{ id: book.id, quantity: 1 }]);
    const ask = (reason: 'giao-sai' | 'doi-y') => requestReturn(db, order.id, { kind: 'refund', reason, detail: 'Không đúng sách', refundTo: 'VCB', items: [{ bookId: book.id, quantity: 1 }], pictures: [photo] });
    const mind = await ask('doi-y');
    expect(mind.refundAmount).toBe(67_500);
    await decideReturn(db, mind.id, false, 'Sách đã viết vẽ');
    expect((await ask('giao-sai')).refundAmount).toBe(67_500 + order.shipping);
  });

  it('đổi sách thì xuất kho cuốn mới, quá 7 ngày thì không nhận', async () => {
    const book = await bookBySlug(db, 'nguoi-thang-long');
    const order = await delivered([{ id: book.id, quantity: 1 }]);
    const stock = (await bookBySlug(db, book.slug)).stock;
    const row = await requestReturn(db, order.id, { kind: 'exchange', reason: 'hu-hong', detail: 'Rách bìa sau', refundTo: '', items: [{ bookId: book.id, quantity: 1 }], pictures: [photo] });
    await decideReturn(db, row.id, true, '');
    await receiveReturn(db, row.id, false, khach.id);
    await finishReturn(db, row.id, 0, khach.id);
    expect((await bookBySlug(db, book.slug)).stock).toBe(stock - 1);
    expect(await db.select().from(returnItems).where(eq(returnItems.returnId, row.id))).toHaveLength(1);
    const old = await delivered([{ id: book.id, quantity: 1 }]);
    await db.update(orders).set({ completedAt: new Date(Date.now() - 8 * 86400_000) }).where(eq(orders.id, old.id));
    await expect(requestReturn(db, old.id, { kind: 'exchange', reason: 'hu-hong', detail: 'Rách bìa sau', refundTo: '', items: [{ bookId: book.id, quantity: 1 }], pictures: [photo] })).rejects.toThrow('quá 7 ngày');
  });
});

describe('đối soát chuyển khoản', () => {
  let n = 0;
  const transfer = (amount: number, content: string, providerId = `gd-${++n}`) => ({ providerId, bank: 'MBBank', amount, content, reference: '', paidAt: new Date() });
  const bankOrder = async () => placeOrder(db, await orderInput(db, [{ id: (await bookBySlug(db, 'khong-gia-dinh')).id, quantity: 1 }], { paymentMethod: 'bank' }));

  it('tìm được mã đơn dù ngân hàng thêm chữ hoặc bỏ dấu cách', () => {
    expect(codesIn('MBVCB.123.GS261224AB2C.CT tu 001')).toEqual(['GS261224AB2C']);
    expect(codesIn('chuyen tien gs 261224 ab2c')).toEqual(['GS261224AB2C']);
    expect(codesIn('tra tien sach')).toEqual([]);
  });

  it('khớp đơn, bỏ qua tin lặp, cộng dồn khi chuyển thiếu', async () => {
    const order = await bankOrder();
    const first = await receiveTransfer(db, transfer(order.total - 10_000, order.code, 'lap'));
    expect([first.outcome, first.justPaid]).toEqual(['partial', false]);
    expect((await receiveTransfer(db, transfer(order.total - 10_000, order.code, 'lap'))).outcome).toBe('repeat');
    const rest = await receiveTransfer(db, transfer(10_000, `bu ${order.code}`));
    expect([rest.outcome, rest.justPaid, rest.order!.paymentStatus]).toEqual(['paid', true, 'paid']);
    expect((await receiveTransfer(db, transfer(5000, order.code))).outcome).toBe('extra');
  });

  it('tiền về sau khi hủy thì chờ hoàn, sai nội dung thì gắn tay được', async () => {
    const late = await bankOrder();
    await changeStatus(db, late.id, 'cancelled');
    const result = await receiveTransfer(db, transfer(late.total, late.code));
    expect([result.outcome, result.order!.paymentStatus]).toEqual(['late', 'refund_needed']);
    const order = await bankOrder();
    expect((await receiveTransfer(db, transfer(order.total, 'mua sach', 'quen-ma'))).outcome).toBe('unknown');
    const [row] = await db.select().from(bankTransactions).where(eq(bankTransactions.providerId, 'quen-ma'));
    expect((await assignTransfer(db, row!.id, order.code.toLowerCase())).justPaid).toBe(true);
    await expect(assignTransfer(db, row!.id, order.code)).rejects.toThrow('đã được xử lý');
  });

  it('chỉ tin SePay khi chữ ký đúng và còn mới', () => {
    const body = JSON.stringify({ id: 92704, gateway: 'Vietcombank', transactionDate: '2026-12-24 09:02:37', accountNumber: '0123', code: null, content: 'GS261224AB2C', transferType: 'in', transferAmount: 277_000, accumulated: 1, referenceCode: 'FT1', description: '' });
    const now = Date.UTC(2026, 11, 24, 2, 3);
    const stamp = String(Math.floor(now / 1000));
    const sign = (secret: string, s = stamp) => new Headers({ 'x-sepay-timestamp': s, 'x-sepay-signature': `sha256=${createHmac('sha256', secret).update(`${s}.${body}`).digest('hex')}` });
    const config = { secret: 'khoa', apiKey: undefined };
    expect(sepayTrusted(config, sign('khoa'), body, now)).toBe(true);
    expect(sepayTrusted(config, sign('khac'), body, now)).toBe(false);
    expect(sepayTrusted(config, sign('khoa'), `${body} `, now)).toBe(false);
    expect(sepayTrusted(config, sign('khoa', String(Number(stamp) - 301)), body, now)).toBe(false);
    expect(sepayTrusted({ secret: undefined, apiKey: 'k1' }, new Headers({ authorization: 'Apikey k1' }), body)).toBe(true);
    expect(sepayTrusted({ secret: undefined, apiKey: 'k1' }, new Headers(), body)).toBe(false);
    expect(readSepay(body)).toMatchObject({ providerId: 'sepay-92704', amount: 277_000, paidAt: new Date('2026-12-24T02:02:37Z') });
    expect(readSepay(body.replace('"in"', '"out"'))).toBeNull();
  });
});

describe('vận chuyển', () => {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  function fakeGhn(replies: Record<string, unknown> = {}) {
    vi.stubEnv('GHN_TOKEN', 't'); vi.stubEnv('GHN_SHOP_ID', '99'); vi.stubEnv('GHN_ENDPOINT', 'https://ghn.test');
    calls.length = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname.replace('/shiip/public-api', '');
      calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : {} });
      const data = replies[path] ?? ({
        '/v3/master-data/province/all': [{ _id: 202, name: 'Thành phố Hồ Chí Minh', extension_names: ['TP. Hồ Chí Minh', 'HCM'], status: 1 }],
        '/v3/master-data/ward/all-by-province-id': [{ _id: 7001, name: 'Phường Hạnh Thông', status: 1 }],
        '/v2/shipping-order/fee': { total: 22_000 }, '/v2/shipping-order/create': { order_code: `GHN${calls.length}${Date.now()}`, total_fee: 22_000, expected_delivery_time: '2026-12-27T16:59:59Z' },
        '/v2/switch-status/cancel': [{ result: true, message: 'OK' }],
      } as Record<string, unknown>)[path];
      return data ? Response.json({ code: 200, message: 'Success', data }) : Response.json({ code: 400, message: 'Lỗi', data: null }, { status: 400 });
    }));
  }

  it('lấy phí theo địa chỉ, giữ lại một ngày, hãng lỗi thì trả về null', async () => {
    const items = [{ id: (await bookBySlug(db, 'co-be-matilda')).id, quantity: 1 }];
    expect(await carrierFee(db, place, items)).toBeNull();
    fakeGhn();
    expect(await carrierFee(db, place, items)).toBe(22_000);
    const asked = calls.length;
    expect(await carrierFee(db, place, items)).toBe(22_000);
    expect(calls.length).toBe(asked);
    const quote = await quoteCart(db, items, null, { shippingFee: 22_000 });
    expect(quote.shipping).toBe(22_000);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('mất mạng'); }));
    expect(await carrierFee(db, { ...place, ward: 'Phường Gò Vấp' }, items)).toBeNull();
  });

  it('tạo vận đơn, nhận tin giao hàng theo đúng thứ tự, tin lặp không cộng sao hai lần', async () => {
    fakeGhn();
    const book = await bookBySlug(db, 'con-chim-mat-tich');
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }], { userId: khach.id, ...place }));
    await expect(shipWithGhn(db, order.id)).rejects.toThrow('đã xác nhận');
    await changeStatus(db, order.id, 'confirmed');
    expect((await shipWithGhn(db, order.id)).status).toBe('shipping');
    const made = calls.find(c => c.path.endsWith('/create'))!.body;
    expect([made.cod_amount, made.client_order_code, made.is_new_to_address]).toEqual([order.total, order.code, true]);
    const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, order.id));
    const news = (status: string, minute: number, key = status) => applyNews(db, { trackingCode: shipment!.trackingCode, status, at: new Date(Date.now() + minute * 60_000), key });
    expect(await news('delivering', 3)).toBeNull();
    expect(await news('picked', 1)).toBeNull(); // tin cũ đến muộn
    expect((await db.select().from(shipments).where(eq(shipments.orderId, order.id)))[0]!.status).toBe('delivering');
    expect((await news('delivered', 5))!.status).toBe('completed');
    expect(await news('delivered', 5)).toBeNull();
    expect(await news('returned', 9)).toBeNull();
    expect((await db.select().from(starEvents).where(eq(starEvents.onceKey, `don-${order.id}`)))).toHaveLength(1);
  });

  it('hàng hoàn về thì hủy đơn và trả sách vào kho, hủy vận đơn thì đơn quay lại', async () => {
    fakeGhn();
    const book = await bookBySlug(db, 'to-ten-la-hy-vong');
    const make = async () => { const o = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 2 }], place)); await changeStatus(db, o.id, 'confirmed'); return o; };
    const first = await make();
    await shipManually(db, first.id, { carrierName: 'Tự giao', trackingCode: 'TG-1', trackingUrl: '' });
    expect((await applyNews(db, { trackingCode: 'TG-1', status: 'returned', at: new Date(), key: 'x' }))!.status).toBe('cancelled');
    expect((await bookBySlug(db, book.slug)).stock).toBe(book.stock);
    const second = await make();
    await shipWithGhn(db, second.id);
    await cancelShipment(db, second.id);
    expect((await db.select().from(orders).where(eq(orders.id, second.id)))[0]!.status).toBe('confirmed');
    await shipWithGhn(db, second.id); // tạo lại được
  });

  it('không giao sách chưa phát hành', async () => {
    const book = await bookBySlug(db, 'dai-nao-nha-ong-ngoai');
    await db.update(books).set({ releaseAt: new Date(Date.now() + 5 * 86400_000) }).where(eq(books.id, book.id));
    const order = await placeOrder(db, await orderInput(db, [{ id: book.id, quantity: 1 }]));
    expect(order.preorderAt).not.toBeNull();
    await changeStatus(db, order.id, 'confirmed');
    await expect(changeStatus(db, order.id, 'shipping')).rejects.toThrow('phát hành ngày');
  });
});

describe('nhập từ Excel', () => {
  const xlsx = (rows: (string | number)[][]) => new File([new Uint8Array(writeXlsx(rows, rows[0]!.map(() => 12)))], 'sach.xlsx');

  it('đọc được .xlsx và .csv, hiểu số có dấu chấm', async () => {
    const [row] = await readTable(xlsx([['Tên sách', 'Giá bán', 'Ghi chú'], ['Truyện <hay> & lạ', 45000, 'x']]));
    expect(row).toEqual({ 'ten sach': 'Truyện <hay> & lạ', 'gia ban': '45000', 'ghi chu': 'x' });
    const csv = await readTable(new File(['\uFEFFTên sách;Giá bán\r\n"Một; hai ""ba""";45.000\r\n'], 'a.csv'));
    expect(csv).toEqual([{ 'ten sach': 'Một; hai "ba"', 'gia ban': '45.000' }]);
    expect(['45.000', '45,000 ₫', '45000.0', '', 'abc', '4.5'].map(readNumber)).toEqual([45_000, 45_000, 45_000, null, NaN, NaN]);
    await expect(readTable(new File([new Uint8Array([0x50, 0x4b, 1, 2, 3])], 'hong.xlsx'))).rejects.toThrow('Không đọc được');
  });

  it('xem trước không ghi gì, nhập thật thì tạo sách ẩn và giữ nguyên tồn kho sách cũ', async () => {
    const old = await bookBySlug(db, 'me-oi-con-muon-bay');
    const table = await readTable(xlsx([['Tên sách', 'Tác giả', 'Thể loại', 'Giá bán', 'Tồn kho'], ['Sách hoàn toàn mới', 'Ai Đó', 'Manga - Comic', 50_000, 7], [old.title, old.author, '', 30_000, 999], ['Thiếu giá', 'A', 'Manga - Comic', '', 1], ['Sai loại', 'A', 'Nấu ăn', 1000, 1]]));
    const total = async () => (await db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(books))[0]!.n;
    const before = await total();
    expect((await importBooks(db, table, khach.id, false)).map(r => r.status)).toEqual(['new', 'update', 'error', 'error']);
    expect(await total()).toBe(before);
    await importBooks(db, table, khach.id, true);
    expect(await total()).toBe(before + 1);
    const made = await bookBySlug(db, 'sach-hoan-toan-moi');
    expect([made.active, made.stock]).toEqual([false, 7]);
    expect((await bookBySlug(db, old.slug))).toMatchObject({ stock: old.stock, price: 30_000 });
    const receipt = await matchReceipt(db, await readTable(xlsx([['Tên sách', 'Số lượng', 'Giá nhập'], ['sach hoan toan MOI', 3, 20_000], ['Không có', 1, 1]])));
    expect(receipt.lines).toEqual([{ bookId: made.id, quantity: 3, cost: 20_000 }]);
    expect(receipt.problems).toHaveLength(1);
  });
});
