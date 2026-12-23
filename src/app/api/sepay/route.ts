import { after } from 'next/server';
import { getDb } from '@/lib/db';
import { sepayConfig } from '@/lib/env';
import { sendOrderMail } from '@/lib/mail';
import { readSepay, sepayTrusted } from '@/lib/sepay';
import { receiveTransfer } from '@/lib/services/bank';
import { staffWith } from '@/lib/staff-notice';
import { money } from '@/lib/text';

/** SePay báo có tiền vào tài khoản. Chỉ trả lời thành công khi đã ghi xong, nếu không SePay sẽ gửi lại. */
export async function POST(request: Request) {
  const config = sepayConfig();
  if (!config) return Response.json({ success: false }, { status: 404 });
  const body = await request.text();
  if (body.length > 20_000 || !sepayTrusted(config, request.headers, body)) return Response.json({ success: false }, { status: 401 });
  let transfer;
  try { transfer = readSepay(body); } catch { return Response.json({ success: false }, { status: 400 }); }
  if (transfer) {
    const db = await getDb();
    const { outcome, order, justPaid } = await receiveTransfer(db, transfer);
    if (order && justPaid) after(() => sendOrderMail(db, order, 'paid'));
    if (order && outcome === 'late') after(() => sendOrderMail(db, order, 'late'));
    if (outcome === 'unknown' || outcome === 'extra' || outcome === 'late') await staffWith(db, 'don-hang', 'Có khoản chuyển khoản cần xem', `${money(transfer.amount)}, nội dung “${transfer.content.slice(0, 80)}”`, '/admin/giao-dich');
  }
  return Response.json({ success: true });
}
