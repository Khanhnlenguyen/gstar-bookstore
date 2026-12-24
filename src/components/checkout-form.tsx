'use client';

import { CalendarClock, Gift, Layers, Truck } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { placeOrderAction, quoteAction, type OrderState, type QuoteState } from '@/actions/shop';
import type { ActionState } from '@/lib/action';
import { cart } from '@/lib/cart-store';
import { starBurst } from '@/lib/effects';
import type { Address } from '@/lib/db/schema';
import { PAYMENT_METHOD, type PaymentMethod } from '@/lib/order-status';
import { smallCover } from '@/lib/cover';
import { money } from '@/lib/text';
import { useCartBooks } from './cart-view';
import { AddressFields } from './address-fields';
import { ActionForm, Field, SubmitButton, TextField } from './form';
import { Empty } from './ui';

const NOTES: Record<PaymentMethod, string> = {
  cod: 'Trả tiền mặt cho người giao hàng.', vnpay: 'Thẻ ATM, thẻ quốc tế hoặc quét mã VNPay-QR.', momo: 'Mở ứng dụng MoMo để quét mã.', bank: 'Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ.',
};

type Props = {
  user: { name: string; email: string; phone: string } | null; addresses: Address[];
  methods: { id: PaymentMethod; sandbox: boolean }[]; giftFee: number;
};

export function CheckoutForm({ user, addresses, methods, giftFee }: Props) {
  const { items, lines, loading, failed } = useCartBooks();
  const [placed, setPlaced] = useState(false);
  const [voucher, setVoucher] = useState('');
  const [applied, setApplied] = useState<string | null>(null);
  const [email, setEmail] = useState(user?.email ?? '');
  const [state, setState] = useState<QuoteState>({});
  const [gift, setGift] = useState(false);
  const [message, setMessage] = useState('');
  const [address, setAddress] = useState<Address | undefined>(addresses[0]);
  const [to, setTo] = useState({ province: '', ward: '' });
  const key = JSON.stringify(items);
  const latest = useRef(0);

  const refresh = useCallback(async (cartText: string, code: string | null, mail: string, wrap: boolean, place: { province: string; ward: string }) => {
    const turn = ++latest.current;
    const result = await quoteAction(JSON.parse(cartText), code, mail, wrap, place).catch((): QuoteState => ({ error: 'Chưa tính được tiền. Kiểm tra kết nối mạng rồi thử lại.' }));
    if (turn === latest.current) setState(previous => result.quote ? result : { ...previous, ...result });
    return result;
  }, []);

  useEffect(() => { if (!placed && key !== '[]') void refresh(key, applied, email, gift, to); }, [key, applied, placed, gift, to, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  async function applyVoucher() {
    const code = voucher.trim().toUpperCase();
    const result = await refresh(key, code || null, email, gift, to);
    if (result.quote) {
      setApplied(code || null);
      if (code) { const box = document.getElementById('ma-giam-gia')?.getBoundingClientRect(); if (box) starBurst(box.left + box.width / 2, box.top, 24); }
    }
    else if (applied) { setApplied(null); setState({ ...(await quoteAction(JSON.parse(key), null, email, gift, to)), error: result.error, field: result.field }); }
  }

  async function submit(previous: ActionState, form: FormData): Promise<OrderState> {
    const result = await placeOrderAction(previous, form);
    if (result.placed && result.redirect) {
      setPlaced(true);
      cart.clear();
      window.location.assign(result.redirect);
      return { ...result, ok: '' };
    }
    if (result.field === 'total' || result.field === 'voucher') await refresh(key, applied, email, gift, to);
    return result;
  }

  if (placed) return <Empty title="Đã nhận đơn hàng">Đang chuyển trang, vui lòng chờ trong giây lát.</Empty>;
  if (failed) return <Empty title="Chưa tải được giỏ hàng">Kiểm tra kết nối mạng rồi tải lại trang.</Empty>;
  if (loading) return <div aria-busy className="skeleton h-96 rounded-3xl"><span className="sr-only">Đang tải</span></div>;
  if (!items.length) return <Empty title="Giỏ hàng đang trống"><Link href="/sach" className="btn btn-primary mt-2">Chọn sách</Link></Empty>;

  const { quote } = state;
  const cartError = state.error && state.field !== 'voucher' ? state.error : null;
  return (
    <ActionForm action={submit} className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
      <input type="hidden" name="cart" value={key} />
      <input type="hidden" name="voucher" value={quote?.voucher ?? ''} />
      <input type="hidden" name="total" value={quote?.total ?? 0} />
      <div className="space-y-10">
        <section>
          <h2 className="text-2xl">Người nhận</h2>
          {!user && <p className="mt-1 text-sm text-ink-soft">Đã có tài khoản? <Link href="/dang-nhap?tiep=/thanh-toan" className="link">Đăng nhập</Link> để lưu đơn hàng và địa chỉ.</p>}
          {addresses.length > 0 && (
            <fieldset className="mt-4 grid gap-2">
              <legend className="mb-2 text-sm font-semibold">Địa chỉ đã lưu</legend>
              {addresses.map(a => (
                <label key={a.id} className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink-soft has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10">
                  <input type="radio" name="saved" checked={address?.id === a.id} onChange={() => setAddress(a)} className="mt-1 accent-emerald dark:accent-star" />
                  <span className="text-sm"><b>{a.receiver}</b>, {a.phone}<br />{a.street}, {a.ward}, {a.province}</span>
                </label>
              ))}
              <label className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink-soft has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10"><input type="radio" name="saved" checked={!address} onChange={() => setAddress(undefined)} className="accent-emerald dark:accent-star" /><span className="text-sm font-semibold">Giao đến địa chỉ khác</span></label>
            </fieldset>
          )}
          <div key={address?.id ?? 'moi'} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field name="receiver" label="Họ tên người nhận" defaultValue={address?.receiver ?? user?.name} autoComplete="name" maxLength={80} />
            <Field name="phone" label="Số điện thoại" type="tel" defaultValue={address?.phone ?? user?.phone} autoComplete="tel" maxLength={20} />
            {!user && <Field name="email" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" hint="Để nhận xác nhận và theo dõi đơn hàng" wrapClass="sm:col-span-2" maxLength={120} />}
            <AddressFields street={address?.street} ward={address?.ward} province={address?.province} onPlace={setTo} />
            <TextField name="note" label="Ghi chú cho người giao hàng (không bắt buộc)" rows={2} maxLength={500} wrapClass="sm:col-span-2" />
            {user && !address && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="save" defaultChecked className="size-4 accent-emerald dark:accent-star" />Lưu địa chỉ này cho lần sau</label>}
          </div>
        </section>
        <section>
          <h2 className="text-2xl">Gói quà</h2>
          <label className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink-soft has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10 mt-4"><input type="checkbox" name="giftWrap" checked={gift} onChange={e => setGift(e.target.checked)} className="mt-1 size-4 accent-emerald dark:accent-star" /><span><b>Gói quà và kèm thiệp</b><span className="block text-sm text-ink-soft">Bọc giấy, thắt nơ, in lời nhắn của bạn lên thiệp. Thêm {money(giftFee)} mỗi đơn.</span></span></label>
          <div className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: gift ? '1fr' : '0fr' }} inert={!gift}>
            <div className="overflow-hidden"><div className="grid gap-5 pt-5 sm:grid-cols-2">
              <TextField name="giftMessage" label="Lời nhắn trên thiệp (không bắt buộc)" rows={5} maxLength={300} value={message} onChange={e => setMessage(e.target.value)} hint={`${message.length}/300 chữ`} />
              <div aria-hidden className="relative grid min-h-44 place-items-center overflow-hidden rounded-2xl bg-ruby p-5 before:absolute before:inset-y-0 before:left-1/2 before:w-5 before:-translate-x-1/2 before:bg-star after:absolute after:inset-x-0 after:top-1/2 after:h-5 after:-translate-y-1/2 after:bg-star">
                <div className="relative z-10 w-full max-w-60 -rotate-2 rounded-lg bg-[#fffdf3] p-4 text-center text-night shadow-2xl"><Gift size={20} className="mx-auto text-[#d4144f]" /><p className="mt-2 line-clamp-5 font-display break-words whitespace-pre-line italic">{message.trim() || 'Lời nhắn của bạn sẽ nằm ở đây'}</p></div>
              </div>
            </div></div>
          </div>
        </section>
        <fieldset>
          <legend className="font-display text-2xl font-semibold">Cách thanh toán</legend>
          <div className="mt-4 grid gap-2">
            {methods.map((m, i) => (
              <label key={m.id} className="flex cursor-pointer gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink-soft has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10">
                <input type="radio" name="payment" value={m.id} defaultChecked={i === 0} className="mt-1 accent-emerald dark:accent-star" />
                <span><b>{PAYMENT_METHOD[m.id]}</b>{m.sandbox && <span className="ml-2 rounded-full bg-star px-2 py-0.5 text-xs font-semibold text-night">Môi trường thử</span>}<span className="block text-sm text-ink-soft">{NOTES[m.id]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <aside className="rounded-3xl bg-mist p-6 lg:sticky lg:top-24">
        <h2 className="text-xl">Đơn hàng</h2>
        <ul className="mt-4 max-h-72 space-y-3 overflow-auto">
          {lines.map(({ id, quantity, book, price }) => (
            <li key={id} className="flex gap-3 text-sm"><img src={smallCover(book.image)} alt="" className="h-16 w-[2.75rem] shrink-0 rounded-[2px_4px_4px_2px] object-cover shadow" /><span className="grow">{book.title}<span className="block text-ink-soft">{quantity} cuốn</span></span><span className="tabular-nums">{money(price * quantity)}</span></li>
          ))}
        </ul>
        <div className="mt-5">
          <label htmlFor="ma-giam-gia" className="mb-1.5 block text-sm font-semibold">Mã giảm giá</label>
          <div className="flex gap-2"><input id="ma-giam-gia" className="input uppercase placeholder:normal-case" value={voucher} maxLength={40} onChange={e => setVoucher(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void applyVoucher(); } }} aria-invalid={state.field === 'voucher' || undefined} aria-describedby="ma-ket-qua" /><button type="button" className="btn btn-dark shrink-0" onClick={() => void applyVoucher()}>Áp dụng</button></div>
          <p id="ma-ket-qua" role="status" className={`mt-1 text-sm ${state.field === 'voucher' ? 'text-ruby' : 'text-leaf'}`}>{state.field === 'voucher' ? state.error : quote?.voucher ? `Đã áp dụng ${quote.voucher}, giảm ${money(quote.discount)}.` : ''}</p>
        </div>
        {quote && (
          <dl className="mt-4 space-y-2 border-t border-line pt-4 tabular-nums">
            <div className="flex justify-between"><dt>Tạm tính</dt><dd>{money(quote.subtotal)}</dd></div>
            {quote.bundles.map(b => <div key={b.id} className="flex justify-between gap-3 text-leaf"><dt className="flex gap-1.5"><Layers size={17} aria-hidden className="mt-1 shrink-0" />{b.name}{b.sets > 1 && ` x${b.sets}`}</dt><dd>-{money(b.amount)}</dd></div>)}
            <div className="flex justify-between"><dt>Phí giao hàng{quote.shipping > 0 && quote.basis === 'ghn' && <span className="flex items-center gap-1.5 text-xs text-ink-soft"><Truck size={13} aria-hidden />Giao Hàng Nhanh báo theo địa chỉ</span>}{quote.shipping > 0 && quote.basis === 'uoc' && <span className="block text-xs text-ink-soft">Chọn phường để tính đúng phí</span>}</dt><dd key={quote.shipping} className="animate-lat-so">{quote.shipping ? money(quote.shipping) : 'Miễn phí'}</dd></div>
            {quote.gift > 0 && <div className="flex justify-between"><dt>Gói quà</dt><dd>{money(quote.gift)}</dd></div>}
            {quote.discount > 0 && <div className="flex justify-between text-leaf"><dt>Giảm giá</dt><dd>-{money(quote.discount)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-3 text-2xl font-bold"><dt>Tổng cộng</dt><dd className="text-ruby" data-testid="tong-cong">{money(quote.total)}</dd></div>
          </dl>
        )}
        {quote?.preorder && <p className="mt-4 flex gap-2.5 rounded-xl bg-star-soft px-4 py-3 text-sm"><CalendarClock size={18} aria-hidden className="mt-0.5 shrink-0" />Trong đơn có sách đặt trước. Cả đơn được giao sau ngày phát hành {quote.preorder}.</p>}
        {cartError && <p role="alert" className="mt-4 rounded-xl bg-ruby-soft px-4 py-3 text-sm text-ruby-deep">{cartError} <Link href="/gio-hang" className="link">Xem giỏ hàng</Link></p>}
        <SubmitButton className="btn-primary mt-5 w-full" disabled={!quote || Boolean(cartError)}>Đặt hàng</SubmitButton>
        <p className="mt-3 text-xs text-ink-soft">Khi đặt hàng, bạn đồng ý với <Link href="/chinh-sach/dieu-khoan" className="underline">điều khoản sử dụng</Link>.</p>
      </aside>
    </ActionForm>
  );
}
