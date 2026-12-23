import type { Metadata } from 'next';
import Link from 'next/link';
import { Countdown } from '@/components/countdown';
import { FlashCard, FlashTitle } from '@/components/home-bits';
import { Stardust } from '@/components/stardust';
import { currentFlashSale } from '@/lib/queries';
import { FLASH_PER_ORDER } from '@/lib/pricing';
import { formatDateTime } from '@/lib/text';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Flash sale' };

export default async function FlashSalePage() {
  const flash = await currentFlashSale();
  if (!flash) {
    return (
      <div className="wrap pt-10"><div className="rounded-3xl bg-mist px-6 py-20 text-center"><img src="/star.png" alt="" className="mx-auto h-24" /><h1 className="mt-6 text-3xl">Chưa có đợt flash sale nào</h1><p className="mt-3 text-ink-soft">Trong lúc chờ, bạn có thể xem sách đang giảm giá hoặc lấy mã giảm giá.</p>
        <p className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/sach?sap-xep=giam-gia" className="btn btn-primary">Sách giảm giá</Link><Link href="/khuyen-mai" className="btn btn-line">Mã giảm giá</Link></p></div></div>
    );
  }
  return (
    <div className="relative -mb-24 overflow-hidden bg-[linear-gradient(160deg,#8f0a35,#d4144f_45%,#ff5a3c)] pb-24 text-white">
      <Stardust count={40} />
      <div className="wrap relative pt-14 text-center">
        <h1 className="flex justify-center text-4xl sm:text-6xl"><FlashTitle sale={flash} /></h1>
        <p className="mt-4 text-white/90">{flash.running ? `Kết thúc lúc ${formatDateTime(flash.sale.endsAt)}` : `Mở bán lúc ${formatDateTime(flash.sale.startsAt)}`}. Mỗi đơn mua tối đa {FLASH_PER_ORDER} cuốn cùng loại theo giá flash.</p>
        <div className="mt-6 flex justify-center"><Countdown to={(flash.running ? flash.sale.endsAt : flash.sale.startsAt).toISOString()} label={flash.running ? 'Flash sale kết thúc sau' : 'Flash sale mở sau'} /></div>
        <h2 className="sr-only">Sách trong đợt này</h2>
        <ul className={`mx-auto mt-12 flex flex-wrap justify-center gap-5 text-left ${flash.items.length > 6 && flash.items.length < 9 ? 'max-w-4xl' : ''}`}>{flash.items.map(x => <FlashCard key={x.item.id} {...x} running={flash.running} />)}</ul>
      </div>
    </div>
  );
}
