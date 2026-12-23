import type { DB } from './db';
import { emails, orderItems, shipments, type Order, type OrderItem } from './db/schema';
import { eq } from 'drizzle-orm';
import { mailConfig, siteUrl } from './env';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from './order-status';
import { formatDate, money } from './text';

type Mail = { to: string; subject: string; html: string; text: string };

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Không bao giờ ném lỗi: email hỏng không được làm hỏng đơn hàng. Kết quả nằm trong Nhật ký email của trang quản trị. */
export async function sendMail(db: DB, mail: Mail): Promise<'sent' | 'failed' | 'skipped'> {
  const config = mailConfig();
  let status: 'sent' | 'failed' | 'skipped' = 'skipped';
  let error: string | null = null;
  if (config) {
    try {
      const { createTransport } = await import('nodemailer');
      const transport = createTransport({
        host: config.host, port: config.port, secure: config.port === 465, auth: { user: config.user, pass: config.pass },
        connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
      });
      await transport.sendMail({ from: { name: 'G-STAR Bookstore', address: config.from }, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text });
      status = 'sent';
    } catch (cause) {
      status = 'failed';
      error = cause instanceof Error ? cause.message.slice(0, 500) : 'Không rõ nguyên nhân';
      console.error('Gửi email thất bại:', error);
    }
  } else if (process.env.NODE_ENV === 'development') {
    console.log(`\n[Email chưa cấu hình] Gửi tới ${mail.to}: ${mail.subject}\n${mail.text}\n`);
  }
  await db.insert(emails).values({ recipient: mail.to, subject: mail.subject, status, error }).catch(cause => console.error(cause));
  return status;
}

function layout(title: string, body: string, button?: { label: string; url: string }): string {
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#eef5f2;font-family:Arial,Helvetica,sans-serif;color:#10231f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff" cellpadding="0" cellspacing="0">
<tr><td style="background:#062b27;color:#ffd91f;padding:18px 28px;font-size:20px;font-weight:bold">G-STAR Bookstore</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6"><h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(title)}</h1>${body}
${button ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="background:#d4144f;color:#fff;padding:12px 22px;text-decoration:none;font-weight:bold;border-radius:6px;display:inline-block">${escapeHtml(button.label)}</a></p><p style="font-size:13px;color:#5a6e69">Nếu nút không bấm được, hãy mở địa chỉ này: <br>${escapeHtml(button.url)}</p>` : ''}
</td></tr></table></td></tr></table></body></html>`;
}

const paragraph = (text: string) => `<p style="margin:0 0 12px">${escapeHtml(text)}</p>`;

function simple(to: string, subject: string, lines: string[], button?: { label: string; url: string }): Mail {
  return {
    to, subject, html: layout(subject, lines.map(paragraph).join(''), button),
    text: [subject, '', ...lines, ...(button ? ['', `${button.label}: ${button.url}`] : [])].join('\n'),
  };
}

export const verifyMail = (to: string, name: string, token: string) => simple(to, 'Xác thực địa chỉ email',
  [`Chào ${name}, cảm ơn bạn đã tạo tài khoản tại G-STAR Bookstore.`, 'Bấm nút bên dưới để xác thực email. Liên kết có hiệu lực trong 3 ngày.'],
  { label: 'Xác thực email', url: `${siteUrl()}/xac-thuc-email?token=${token}` });

export const resetMail = (to: string, name: string, token: string) => simple(to, 'Đặt lại mật khẩu',
  [`Chào ${name}, chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.`, 'Liên kết có hiệu lực trong 1 giờ và chỉ dùng được một lần. Nếu bạn không yêu cầu, hãy bỏ qua email này.'],
  { label: 'Đặt mật khẩu mới', url: `${siteUrl()}/dat-lai-mat-khau?token=${token}` });

export const replyMail = (to: string, name: string, question: string, reply: string): Mail => simple(to, 'Phản hồi từ G-STAR Bookstore',
  [`Chào ${name},`, ...reply.split(/\n+/), `Nội dung bạn đã gửi: “${question.slice(0, 500)}”`]);

export const restockMail = (to: string, title: string, slug: string) => simple(to, `“${title}” đã có hàng`,
  [`Cuốn sách bạn chờ, “${title}”, vừa về kho. Số lượng có hạn nên bạn hãy đặt sớm.`], { label: 'Xem sách', url: `${siteUrl()}/sach/${slug}` });

export const returnMail = (order: Order, code: string, news: string) => simple(order.email, `Đổi trả ${code}`,
  [`Chào ${order.receiver}, yêu cầu đổi trả ${code} của đơn ${order.code} vừa được cập nhật.`, news], { label: 'Xem đơn hàng', url: `${orderUrl(order)}#doi-tra` });

/** Chỉ gửi cho thành viên đã đồng ý nhận email ưu đãi, có sẵn đường dẫn để tắt */
export const cartMail = (to: string, name: string, titles: string[]) => simple(to, 'Giỏ hàng của bạn vẫn còn đây',
  [`Chào ${name}, bạn còn ${titles.length} đầu sách trong giỏ hàng: ${titles.slice(0, 5).map(t => `“${t}”`).join(', ')}${titles.length > 5 ? ' và một số cuốn khác' : ''}.`, 'Giỏ hàng không giữ chỗ tồn kho, nên bạn hãy đặt sớm nếu thật sự thích.', `Không muốn nhận thư này nữa? Hãy bỏ chọn “Nhận email” ở ${siteUrl()}/tai-khoan/ho-so.`],
  { label: 'Xem giỏ hàng', url: `${siteUrl()}/gio-hang` });

export const orderUrl = (order: Order) => `${siteUrl()}/don-hang/${order.code}?key=${order.accessKey}`;

function orderMail(order: Order, items: OrderItem[], subject: string, intro: string): Mail {
  const cell = 'padding:8px 0;border-bottom:1px solid #d9e6e1';
  const row = (label: string, value: string, bold = false) => `<tr><td style="padding:4px 0${bold ? ';font-weight:bold' : ''}">${escapeHtml(label)}</td><td align="right" style="padding:4px 0${bold ? ';font-weight:bold;color:#d4144f' : ''}">${escapeHtml(value)}</td></tr>`;
  const sums: [string, string, boolean?][] = [
    ['Tạm tính', money(order.subtotal)], ...(order.bundleDiscount ? [[`Combo ${order.bundleNote}`, `-${money(order.bundleDiscount)}`] as [string, string]] : []), ['Phí giao hàng', money(order.shipping)],
    ...(order.giftWrap ? [['Gói quà', money(order.giftFee)] as [string, string]] : []),
    ...(order.discount ? [[`Mã ${order.voucherCode}`, `-${money(order.discount)}`] as [string, string]] : []), ['Tổng cộng', money(order.total), true],
  ];
  const facts = [`Giao đến: ${order.receiver}, ${order.phone}, ${order.address}`, `Thanh toán: ${PAYMENT_METHOD[order.paymentMethod]} (${PAYMENT_STATUS[order.paymentStatus].toLowerCase()})`,
    ...(order.preorderAt && order.status !== 'completed' ? [`Đơn đặt trước, sách phát hành ngày ${formatDate(order.preorderAt)}`] : []), ...(order.giftMessage ? [`Lời nhắn trên thiệp: ${order.giftMessage}`] : [])];
  const body = `${paragraph(intro)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">
${items.map(i => `<tr><td style="${cell}">${escapeHtml(i.title)}<br><span style="color:#5a6e69">${i.quantity} x ${money(i.price)}</span></td><td align="right" style="${cell}">${money(i.price * i.quantity)}</td></tr>`).join('')}
${sums.map(s => row(...s)).join('')}</table>${facts.map(paragraph).join('')}`;
  const button = { label: 'Xem đơn hàng', url: orderUrl(order) };
  return {
    to: order.email, subject, html: layout(subject, body, button),
    text: [subject, '', intro, '', ...items.map(i => `- ${i.title}: ${i.quantity} x ${money(i.price)}`), '', ...sums.map(([l, v]) => `${l}: ${v}`), '', ...facts, '', button.url].join('\n'),
  };
}

export type OrderNotice = 'placed' | 'paid' | 'late' | 'status';

export async function sendOrderMail(db: DB, order: Order, notice: OrderNotice) {
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const [shipment] = await db.select().from(shipments).where(eq(shipments.orderId, order.id));
  const tracking = order.status === 'shipping' && shipment ? ` ${shipment.carrierName} giao hàng, mã vận đơn ${shipment.trackingCode}.` : '';
  const prepaid = order.paymentMethod !== 'cod';
  const [subject, intro] = {
    placed: [`Đã nhận đơn hàng ${order.code}`, prepaid
      ? `Chào ${order.receiver}, đơn hàng của bạn đang chờ thanh toán. Nếu chưa trả tiền, hãy mở đơn hàng để tiếp tục.`
      : `Chào ${order.receiver}, chúng tôi đã nhận đơn hàng và sẽ xác nhận sớm. Bạn trả tiền khi nhận sách.`],
    paid: [`Đã nhận thanh toán đơn hàng ${order.code}`, `Chào ${order.receiver}, chúng tôi đã nhận được ${money(order.total)}. Đơn hàng sẽ được chuẩn bị để giao.`],
    late: [`Hoàn tiền đơn hàng ${order.code}`, `Chào ${order.receiver}, chúng tôi nhận được tiền khi đơn hàng đã hủy hoặc đã được thanh toán trước đó. Nhà sách sẽ hoàn lại khoản này cho bạn.`],
    status: [`Đơn hàng ${order.code}: ${ORDER_STATUS[order.status].toLowerCase()}`, order.status === 'cancelled'
      ? `Chào ${order.receiver}, đơn hàng của bạn đã được hủy.${order.paymentStatus === 'refund_needed' ? ' Nhà sách sẽ hoàn tiền cho bạn.' : ''}`
      : `Chào ${order.receiver}, đơn hàng của bạn vừa chuyển sang trạng thái “${ORDER_STATUS[order.status].toLowerCase()}”.${tracking}`],
  }[notice] as [string, string];
  return sendMail(db, orderMail(order, items, subject, intro));
}
