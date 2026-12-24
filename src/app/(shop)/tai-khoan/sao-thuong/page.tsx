import { desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckIn, Rewards } from '@/components/star-bits';
import { Stardust } from '@/components/stardust';
import { VoucherTicket } from '@/components/voucher-ticket';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { starEvents } from '@/lib/db/schema';
import { myVouchers } from '@/lib/queries';
import { PRIZES } from '@/lib/services/game';
import { checkinState, starBalance, yearlySpend } from '@/lib/services/stars';
import { formatDate, money } from '@/lib/text';
import { nextTier, REVIEW_STARS, tierOf, TIERS } from '@/lib/tiers';

export const metadata: Metadata = { title: 'Sao thưởng' };

export default async function StarsPage() {
  const user = await requireUser('/tai-khoan/sao-thuong');
  const db = await getDb();
  const [balance, spent, checkin, vouchers, events] = await Promise.all([
    starBalance(db, user.id), yearlySpend(db, user.id), checkinState(db, user.id), myVouchers(user.id), db.select().from(starEvents).where(eq(starEvents.userId, user.id)).orderBy(desc(starEvents.id)).limit(30),
  ]);
  const tier = tierOf(spent);
  const next = nextTier(spent);
  return (
    <>
      <h1 className="mb-6 text-3xl">Sao thưởng</h1>
      <section className="relative overflow-hidden rounded-3xl bg-[radial-gradient(28rem_18rem_at_85%_0,#14806f,#062b27_80%)] p-6 text-white sm:p-9">
        <Stardust count={36} />
        <img src="/star.png" alt="" className="absolute -right-5 -bottom-8 h-32 rotate-12 opacity-90 sm:right-8 sm:h-52" />
        <div className="relative max-w-md">
          <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Hạng {tier.name}</p>
          <p className="mt-4 font-display text-6xl font-semibold text-star tabular-nums" data-testid="so-sao">{balance.toLocaleString('vi-VN')}</p><p className="text-white/80">sao đang có. {tier.perk}.</p>
          {next && <><div aria-hidden className="mt-5 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-star" style={{ width: `${Math.max(3, (spent - tier.from) / (next.from - tier.from) * 100)}%` }} /></div><p className="mt-2 max-w-[75%] text-sm text-white/80">Mua và nhận thêm {money(next.from - spent)} tiền sách để lên hạng {next.name}.</p></>}
        </div>
      </section>

      <section className="mt-10"><h2 className="text-2xl">Điểm danh mỗi ngày</h2><p className="mt-1 mb-5 text-ink-soft">{checkin.streak ? `Bạn đang có chuỗi ${checkin.streak} ngày. Bỏ một ngày thì chuỗi bắt đầu lại.` : 'Điểm danh liên tiếp 7 ngày, ngày cuối được nhiều sao nhất.'}</p><CheckIn done={checkin.done} position={checkin.position} /></section>
      <p className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-mist px-5 py-4"><span><b>Đoán sách mỗi ngày</b><span className="block text-sm text-ink-soft">Nhận ra bìa sách sau những ô vuông, thêm đến {PRIZES[0]} sao.</span></span><Link href="/doan-sach" className="btn btn-dark btn-small">Chơi hôm nay</Link></p>
      <section className="mt-12"><h2 className="mb-5 text-2xl">Đổi quà</h2><Rewards balance={balance} /></section>
      {vouchers.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">Mã của tôi</h2><ul className="grid gap-4 xl:grid-cols-2">{vouchers.map(v => <VoucherTicket key={v.code} voucher={v} />)}</ul></section>}
      <section className="mt-12">
        <h2 className="mb-5 text-2xl">Cách nhận sao</h2>
        <ul className="grid gap-3 sm:grid-cols-3">{TIERS.map(t => <li key={t.key} className={`rounded-2xl p-5 ${t.key === tier.key ? 'bg-star text-night' : 'bg-mist'}`}><p className="font-display text-xl font-semibold">{t.name}</p><p className="mt-1 text-sm">{t.from ? `Từ ${money(t.from)} trong 12 tháng` : 'Khi tạo tài khoản'}</p><p className="mt-2 text-sm font-medium">{t.perk}</p></li>)}</ul>
        <p className="mt-4 text-ink-soft">Sao từ đơn hàng được cộng khi giao xong. Mỗi cuốn bạn đánh giá được thêm {REVIEW_STARS} sao. <Link href="/tai-khoan" className="link">Xem đơn hàng</Link></p>
      </section>
      {events.length > 0 && <section className="mt-12"><h2 className="mb-3 text-2xl">Lịch sử</h2><ul className="divide-y divide-line">{events.map(e => <li key={e.id} className="flex items-baseline justify-between gap-4 py-3"><span>{e.note}<span className="block text-sm text-ink-soft">{formatDate(e.createdAt)}</span></span><b className={`tabular-nums ${e.amount > 0 ? 'text-leaf' : 'text-ruby'}`}>{e.amount > 0 && '+'}{e.amount.toLocaleString('vi-VN')}</b></li>)}</ul></section>}
    </>
  );
}
