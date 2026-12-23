import type { ghnConfig } from '../env';
import { UserError } from '../errors';
import { fold } from '../text';

type Config = NonNullable<ReturnType<typeof ghnConfig>>;
type Place = { _id: number; name: string; extension_names?: string[]; status?: number };

/** GHN trả lời { code, message, data }. Lỗi nghiệp vụ nằm trong message_display hoặc message. */
async function call<T>(config: Config, method: 'GET' | 'POST', path: string, body?: unknown, timeout = 8000): Promise<T> {
  let reply: { code?: number; message?: string; message_display?: string; data?: T };
  try {
    const response = await fetch(`${config.endpoint}/shiip/public-api${path}`, {
      method, headers: { 'Content-Type': 'application/json', Token: config.token, ShopId: String(config.shopId) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeout), cache: 'no-store',
    });
    reply = await response.json();
  } catch (error) {
    console.error('GHN không phản hồi:', error instanceof Error ? error.message : error);
    throw new UserError('Giao Hàng Nhanh chưa phản hồi. Vui lòng thử lại sau ít phút.');
  }
  if (reply.code !== 200 || reply.data === undefined || reply.data === null) {
    throw new UserError(`Giao Hàng Nhanh báo: ${reply.message_display || reply.message || 'không rõ lỗi'}`);
  }
  return reply.data;
}

/** Tên tỉnh, phường viết khác nhau giữa các nguồn: 'TP. Hồ Chí Minh', 'Hồ Chí Minh', 'ho chi minh' */
const bare = (name: string) => fold(name).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(thanh pho|tinh|tp|phuong|xa|dac khu) /, '');
const same = (place: Place, name: string) => [place.name, ...(place.extension_names ?? [])].some(n => bare(n) === bare(name));

const cache = new Map<string, { at: number; places: Place[] }>();
async function places(config: Config, path: string): Promise<Place[]> {
  const key = config.endpoint + path;
  const old = cache.get(key);
  if (old && Date.now() - old.at < 86400_000) return old.places;
  const list = (await call<Place[]>(config, 'GET', path, undefined, 5000)).filter(p => (p.status ?? 1) === 1);
  cache.set(key, { at: Date.now(), places: list });
  return list;
}

async function resolve(config: Config, province: string, ward: string) {
  const p = (await places(config, '/v3/master-data/province/all')).find(x => same(x, province));
  if (!p) throw new UserError(`Giao Hàng Nhanh chưa hỗ trợ ${province}.`);
  const wards = await places(config, `/v3/master-data/ward/all-by-province-id?province_id=${p._id}&offset=0&limit=200`);
  // Phường và xã có thể trùng tên trong một tỉnh, nên ưu tiên đúng cả loại đơn vị
  const w = wards.find(x => fold(x.name) === fold(ward)) ?? wards.find(x => same(x, ward));
  if (!w) throw new UserError(`Giao Hàng Nhanh chưa nhận ra ${ward}.`);
  return { province: p.name, ward: w.name, wardId: w._id };
}

export type Parcel = { weight: number; length: number; width: number; height: number };
const service = (parcel: Parcel) => parcel.weight < 20_000 ? 2 : 5;

export async function ghnFee(config: Config, to: { province: string; ward: string; street: string }, parcel: Parcel, value: number): Promise<number> {
  const place = await resolve(config, to.province, to.ward);
  const { total } = await call<{ total: number }>(config, 'POST', '/v2/shipping-order/fee', {
    is_new_to_address: true, to_ward_id_v2: place.wardId, to_address_v2: `${to.street}, ${place.ward}, ${place.province}`,
    service_type_id: service(parcel), ...parcel, insurance_value: Math.min(value, 5_000_000),
  }, 5000);
  if (!Number.isInteger(total) || total < 0) throw new UserError('Giao Hàng Nhanh trả về phí không hợp lệ.');
  return total;
}

export type GhnOrder = {
  code: string; name: string; phone: string; street: string; ward: string; province: string; note: string;
  cod: number; value: number; parcel: Parcel; items: { name: string; quantity: number; price: number; weight: number }[];
};

/** Gửi lại cùng một mã đơn thì GHN trả về vận đơn cũ, nên bấm hai lần không tạo hai vận đơn */
export async function ghnCreate(config: Config, order: GhnOrder) {
  const place = await resolve(config, order.province, order.ward);
  const data = await call<{ order_code: string; total_fee: number; expected_delivery_time?: string }>(config, 'POST', '/v2/shipping-order/create', {
    to_name: order.name, to_phone: order.phone, to_address: `${order.street}, ${place.ward}, ${place.province}`, to_ward_name: place.ward, to_province_name: place.province, is_new_to_address: true,
    client_order_code: order.code, payment_type_id: 1, required_note: 'CHOXEMHANGKHONGTHU', service_type_id: service(order.parcel), ...order.parcel,
    cod_amount: order.cod, insurance_value: Math.min(order.value, 5_000_000), note: order.note.slice(0, 500), content: `Sách, đơn ${order.code}`,
    items: order.items.map(i => ({ ...i, name: i.name.slice(0, 200), ...(service(order.parcel) === 5 ? { length: 24, width: 17, height: 5 } : {}) })),
  }, 15_000);
  return { trackingCode: data.order_code, fee: Number(data.total_fee) || 0, expectedAt: data.expected_delivery_time ? new Date(data.expected_delivery_time) : null };
}

export async function ghnStatus(config: Config, trackingCode: string) {
  const data = await call<{ status: string; leadtime?: string }>(config, 'GET', `/v2/shipping-order/detail?order_code=${encodeURIComponent(trackingCode)}`);
  return { status: data.status, expectedAt: data.leadtime ? new Date(data.leadtime) : null };
}

export async function ghnCancel(config: Config, trackingCode: string): Promise<void> {
  const [row] = await call<{ result: boolean; message: string }[]>(config, 'POST', '/v2/switch-status/cancel', { order_codes: [trackingCode] });
  if (!row?.result) throw new UserError(`Giao Hàng Nhanh không cho hủy: ${row?.message ?? 'không rõ lý do'}`);
}

export async function ghnLabel(config: Config, trackingCode: string): Promise<string> {
  const { token } = await call<{ token: string }>(config, 'POST', '/v2/a5/gen-token', { order_codes: [trackingCode] });
  return `${config.endpoint}/a5/public-api/print80x80?token=${encodeURIComponent(token)}`;
}

/** Mã trạng thái của GHN và câu nói với khách */
export const GHN_STATUS: Record<string, string> = {
  ready_to_pick: 'Đã tạo vận đơn, chờ lấy hàng', picking: 'Shipper đang đến lấy hàng', money_collect_picking: 'Shipper đang làm việc với nhà sách', picked: 'Shipper đã lấy hàng',
  storing: 'Hàng đang ở kho', sorting: 'Hàng đang được phân loại', transporting: 'Hàng đang được trung chuyển', delivering: 'Shipper đang giao đến bạn', money_collect_delivering: 'Shipper đang giao và thu tiền',
  delivered: 'Đã giao thành công', delivery_fail: 'Lần giao này chưa thành công', waiting_to_return: 'Chờ chuyển hàng về nhà sách', return: 'Bắt đầu chuyển hàng về nhà sách',
  return_transporting: 'Hàng đang trên đường về nhà sách', return_sorting: 'Hàng hoàn đang được phân loại', returning: 'Shipper đang trả hàng về nhà sách', return_fail: 'Chưa trả được hàng về nhà sách', returned: 'Hàng đã về lại nhà sách',
  cancel: 'Vận đơn đã hủy', exception: 'Hãng vận chuyển đang xử lý sự cố', lost: 'Hãng vận chuyển báo thất lạc', damage: 'Hãng vận chuyển báo hư hỏng', scrap: 'Hãng vận chuyển báo hủy hàng',
};
/** Quãng đường đã đi, từ 0 đến 1, để vẽ xe chạy trên trang đơn hàng */
export const GHN_PROGRESS: Record<string, number> = { ready_to_pick: .05, picking: .1, money_collect_picking: .12, picked: .22, storing: .34, sorting: .42, transporting: .58, delivering: .84, money_collect_delivering: .9, delivery_fail: .84, delivered: 1 };
export const GHN_CANCELLABLE = ['ready_to_pick', 'picking', 'money_collect_picking'];
