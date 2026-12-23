import { and, eq, gt, inArray, lt } from 'drizzle-orm';
import type { DB } from '../db';
import { books, orderItems, orders, shipmentEvents, shipments, shippingQuotes, type Order } from '../db/schema';
import { ghnConfig } from '../env';
import { UserError } from '../errors';
import { GHN_CANCELLABLE, GHN_STATUS, ghnCancel, ghnCreate, ghnFee, ghnStatus, type Parcel } from '../shipping/ghn';
import { addEvent, advance, lockOrder, type CartItem } from './orders';

/** Sách chưa nhập trọng lượng thì tạm tính 300 g */
const DEFAULT_WEIGHT = 300;
const DAY = 86400_000;

export function parcelOf(items: { weight: number; quantity: number }[]): Parcel {
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const weight = items.reduce((sum, i) => sum + (i.weight || DEFAULT_WEIGHT) * i.quantity, 0) + 100; // thêm hộp giấy
  return { weight: Math.min(50_000, weight), length: 24, width: 17, height: Math.min(150, 3 + count * 2) };
}

export type Destination = { province: string; ward: string; street: string };

/**
 * Phí giao cho một địa chỉ. Trả về null khi chưa nối hãng vận chuyển hoặc hãng không phản hồi, lúc đó cửa hàng dùng phí cố định.
 * Kết quả được giữ một ngày theo phường và cân nặng, để số tiền lúc xem và lúc đặt luôn giống nhau.
 */
export async function carrierFee(db: DB, to: Destination, items: CartItem[]): Promise<number | null> {
  const config = ghnConfig();
  if (!config || !to.province || !to.ward) return null;
  const rows = await db.select({ id: books.id, weight: books.weight, price: books.price }).from(books).where(inArray(books.id, items.map(i => i.id)));
  const lines = items.flatMap(i => { const b = rows.find(r => r.id === i.id); return b ? [{ ...b, quantity: i.quantity }] : []; });
  if (!lines.length) return null;
  const parcel = parcelOf(lines);
  const key = `${config.shopId}|${to.province}|${to.ward}|${Math.ceil(parcel.weight / 100)}`;
  const [saved] = await db.select().from(shippingQuotes).where(and(eq(shippingQuotes.key, key), gt(shippingQuotes.createdAt, new Date(Date.now() - DAY))));
  if (saved) return saved.fee;
  try {
    const fee = await ghnFee(config, to, { ...parcel, weight: Math.ceil(parcel.weight / 100) * 100 }, lines.reduce((s, l) => s + l.price * l.quantity, 0));
    await db.insert(shippingQuotes).values({ key, fee }).onConflictDoUpdate({ target: shippingQuotes.key, set: { fee, createdAt: new Date() } });
    return fee;
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return null;
  }
}

export const forgetOldQuotes = (db: DB) => db.delete(shippingQuotes).where(lt(shippingQuotes.createdAt, new Date(Date.now() - DAY)));

const labelOf = (carrier: 'ghn' | 'khac', status: string) => carrier === 'ghn' ? GHN_STATUS[status] ?? status : status;

/** Tạo vận đơn ở GHN rồi chuyển đơn sang “Đang giao” */
export async function shipWithGhn(db: DB, orderId: number): Promise<Order> {
  const config = ghnConfig();
  if (!config) throw new UserError('Chưa khai báo GHN_TOKEN và GHN_SHOP_ID.');
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order || order.status !== 'confirmed') throw new UserError('Chỉ tạo vận đơn cho đơn đã xác nhận.');
  if (!order.ward || !order.province) throw new UserError('Đơn này đặt trước khi website lưu địa chỉ theo phường. Hãy tạo vận đơn trên trang của GHN rồi nhập mã vào ô bên dưới.');
  const items = await db.select({ name: orderItems.title, quantity: orderItems.quantity, price: orderItems.price, weight: books.weight }).from(orderItems).innerJoin(books, eq(books.id, orderItems.bookId)).where(eq(orderItems.orderId, orderId));
  const made = await ghnCreate(config, {
    code: order.code, name: order.receiver, phone: order.phone, street: order.street, ward: order.ward, province: order.province, note: order.note,
    cod: order.paymentStatus === 'paid' ? 0 : order.total, value: order.subtotal, parcel: parcelOf(items), items: items.map(i => ({ ...i, weight: i.weight || DEFAULT_WEIGHT })),
  });
  return attach(db, orderId, { carrier: 'ghn', carrierName: 'Giao Hàng Nhanh', trackingCode: made.trackingCode, trackingUrl: `https://donhang.ghn.vn/?order_code=${encodeURIComponent(made.trackingCode)}`, fee: made.fee, expectedAt: made.expectedAt, status: 'ready_to_pick' });
}

/** Giao bằng hãng khác hoặc tự giao: nhập tên hãng và mã vận đơn */
export const shipManually = (db: DB, orderId: number, input: { carrierName: string; trackingCode: string; trackingUrl: string }) =>
  attach(db, orderId, { ...input, carrier: 'khac', fee: 0, expectedAt: null, status: 'Đã bàn giao cho đơn vị vận chuyển' });

const attach = (db: DB, orderId: number, values: Omit<typeof shipments.$inferInsert, 'orderId'> & { status: string }) => db.transaction(async tx => {
  const order = await lockOrder(tx, eq(orders.id, orderId));
  await tx.delete(shipments).where(eq(shipments.orderId, orderId));
  const [shipment] = await tx.insert(shipments).values({ ...values, orderId }).returning();
  await tx.insert(shipmentEvents).values({ shipmentId: shipment!.id, status: values.status, note: labelOf(values.carrier, values.status), at: shipment!.createdAt, onceKey: `${shipment!.id}|tao` });
  const updated = await advance(tx, order, 'shipping');
  await addEvent(tx, orderId, `${values.carrierName}, mã vận đơn ${values.trackingCode}.`);
  return updated;
});

/** Hủy vận đơn khi shipper chưa lấy hàng, đưa đơn về “Đã xác nhận” */
export async function cancelShipment(db: DB, orderId: number): Promise<void> {
  const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, orderId));
  if (!shipment) throw new UserError('Đơn này chưa có vận đơn.');
  if (shipment.carrier === 'ghn') {
    const config = ghnConfig();
    if (!config) throw new UserError('Chưa khai báo GHN_TOKEN và GHN_SHOP_ID.');
    if (!GHN_CANCELLABLE.includes(shipment.status)) throw new UserError('Shipper đã lấy hàng nên không hủy vận đơn được nữa.');
    await ghnCancel(config, shipment.trackingCode);
  }
  await db.transaction(async tx => {
    const order = await lockOrder(tx, eq(orders.id, orderId));
    if (order.status !== 'shipping') throw new UserError('Đơn hàng không còn ở trạng thái đang giao.');
    await tx.delete(shipments).where(eq(shipments.id, shipment.id));
    await tx.update(orders).set({ status: 'confirmed' }).where(eq(orders.id, orderId));
    await addEvent(tx, orderId, `Đã hủy vận đơn ${shipment.trackingCode}.`);
  });
}

export type ShipmentNews = { trackingCode: string; status: string; at: Date; note?: string; key: string };

/**
 * Ghi nhận tin của hãng vận chuyển. Giao xong thì hoàn tất đơn, hàng hoàn về thì trả sách vào kho.
 * Tin lặp lại hoặc đến sai thứ tự không làm đổi kết quả. Trả về đơn hàng nếu trạng thái đơn vừa đổi.
 */
export const applyNews = (db: DB, news: ShipmentNews): Promise<Order | null> => db.transaction(async tx => {
  const [shipment] = await tx.select().from(shipments).where(eq(shipments.trackingCode, news.trackingCode)).for('update');
  if (!shipment) return null;
  // Giờ của hãng chỉ chính xác đến giây và có thể lệch với máy chủ, nên không để tin nào đứng trước lúc tạo vận đơn
  const at = new Date(Math.max(news.at.getTime(), shipment.createdAt.getTime() + 1));
  const added = await tx.insert(shipmentEvents)
    .values({ shipmentId: shipment.id, status: news.status, note: news.note || labelOf(shipment.carrier, news.status), at, onceKey: `${shipment.id}|${news.key}` }).onConflictDoNothing().returning();
  if (!added.length) return null;
  const [latest] = await tx.select({ id: shipmentEvents.id }).from(shipmentEvents).where(and(eq(shipmentEvents.shipmentId, shipment.id), gt(shipmentEvents.at, at))).limit(1);
  const final = ['delivered', 'returned', 'lost', 'damage', 'scrap'].includes(shipment.status);
  if (latest || final) return null;
  await tx.update(shipments).set({ status: news.status }).where(eq(shipments.id, shipment.id));
  const order = await lockOrder(tx, eq(orders.id, shipment.orderId));
  if (order.status !== 'shipping') return null;
  if (news.status === 'delivered') return advance(tx, order, 'completed');
  if (news.status === 'returned') return advance(tx, order, 'cancelled');
  return null;
});

/** Hỏi GHN trạng thái mới nhất, dùng khi chưa cài webhook hoặc muốn cập nhật ngay */
export async function refreshShipment(db: DB, orderId: number): Promise<Order | null> {
  const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, orderId));
  const config = ghnConfig();
  if (!shipment || shipment.carrier !== 'ghn' || !config) throw new UserError('Đơn này không có vận đơn GHN.');
  const { status, expectedAt } = await ghnStatus(config, shipment.trackingCode);
  if (expectedAt) await db.update(shipments).set({ expectedAt }).where(eq(shipments.id, shipment.id));
  return status === shipment.status ? null : applyNews(db, { trackingCode: shipment.trackingCode, status, at: new Date(), key: `hoi|${status}|${new Date().toISOString().slice(0, 13)}` });
}

export async function shipmentOf(db: DB, orderId: number) {
  const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, orderId));
  if (!shipment) return null;
  const events = await db.select().from(shipmentEvents).where(eq(shipmentEvents.shipmentId, shipment.id)).orderBy(shipmentEvents.at, shipmentEvents.id);
  return { ...shipment, label: labelOf(shipment.carrier, shipment.status), events };
}
