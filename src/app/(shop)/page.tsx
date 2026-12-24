import { ArrowRight, Gift, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import Link from 'next/link';
import { BookGrid } from '@/components/book-card';
import { Tabs } from '@/components/book-tabs';
import { Countdown } from '@/components/countdown';
import { HeroShelf } from '@/components/hero-shelf';
import { CategoryTile, CollectionCard, FlashCard, FlashTitle, PostCard } from '@/components/home-bits';
import { BundleCard } from '@/components/bundle-bits';
import { BookTree, LuckyBranch } from '@/components/season-gift';
import { WallTeaser } from '@/components/book-wall';
import { ForYou } from '@/components/for-you';
import { Near } from '@/components/near';
import { RecentBooks } from '@/components/recent';
import { SeasonFall } from '@/components/season';
import { VoucherTicket } from '@/components/voucher-ticket';
import { getUser } from '@/lib/auth';
import { unitPrice } from '@/lib/pricing';
import { activeVouchers, booksByIds, currentFlashSale, findBooks, getBundles, getCategories, getCollections, getPosts, upcomingBooks, wallBooks, wishlistIds } from '@/lib/queries';
import { seasonNow } from '@/lib/season';
import { PRIZES } from '@/lib/services/game';
import { getSettings } from '@/lib/settings';
import { money } from '@/lib/text';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [sale, best, fresh, categories, vouchers, user, flash, collections, posts, settings, bundles, upcoming, wall] = await Promise.all([
    findBooks({ sort: 'giam-gia', inStock: true, perPage: 14 }), findBooks({ sort: 'ban-chay', inStock: true, perPage: 10 }), findBooks({ sort: 'moi', inStock: true, perPage: 10 }),
    getCategories(), activeVouchers(), getUser(), currentFlashSale(), getCollections(), getPosts(3), getSettings(), getBundles(), upcomingBooks(5), wallBooks(),
  ]);
  const season = seasonNow(settings.season);
  const shown = categories.filter(c => c.total > 0).slice(0, 4);
  const [saved, groups, postBooks] = await Promise.all([
    user ? wishlistIds(user.id) : [] as number[], Promise.all(shown.map(async c => ({ ...c, covers: (await findBooks({ category: c.slug, sort: 'ban-chay', perPage: 3 })).items.map(b => b.image) }))),
    booksByIds(posts.flatMap(p => p.bookIds.slice(0, 1))),
  ]);
  // Kệ xoay trộn sách giảm giá và sách mới để màu bìa đa dạng
  const mixed = [...fresh.items.slice(0, 5), ...sale.items].filter((b, i, all) => all.findIndex(x => x.id === b.id) === i).slice(0, 9)
    .map(b => ({ id: b.id, slug: b.slug, title: b.title, author: b.author, image: b.image, price: unitPrice(b), oldPrice: b.oldPrice }));
  const total = categories.reduce((sum, c) => sum + c.total, 0);
  const hot = best.items.filter(b => b.sold > 0);
  const perks = [
    [Truck, settings.freeShippingFrom ? `Miễn phí giao từ ${money(settings.freeShippingFrom)}` : `Phí giao ${money(settings.shippingFee)}`, '/chinh-sach/giao-hang'], [Star, 'Tích sao, đổi mã giảm giá', '/tai-khoan/sao-thuong'],
    [Gift, 'Gói quà kèm thiệp', '/thanh-toan'], [ShieldCheck, 'Đổi trả rõ ràng', '/chinh-sach/doi-tra'],
  ] as const;

  return (
    <>
      <div className="relative">
      {season && <SeasonFall season={season} />}
      <HeroShelf books={mixed}>
        <h1 className="text-[2.9rem] leading-[1.04] sm:text-6xl xl:text-[4.6rem]">Tối nay bạn đọc gì?</h1>
        <p className="mx-auto mt-5 hidden max-w-md sm:block text-lg text-white/85 lg:mx-0">Kệ sách đang có {total} cuốn văn học và manga. Chọn một cuốn, bật đèn lên và bắt đầu trang đầu tiên.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 max-[379px]:flex-col max-[379px]:items-center lg:justify-start">
          <Link href="/sach" className="btn btn-star min-h-12 max-sm:px-5 sm:px-7">Khám phá kệ sách</Link>
          <Link href="/tim-sach-hop-ban" className="btn btn-ghost min-h-12 max-sm:px-5 sm:px-7"><Sparkles size={18} aria-hidden />Gợi ý cho tôi</Link>
        </div>
      </HeroShelf>
      </div>

      <ul className="border-b border-line bg-card"><li className="wrap grid grid-cols-2 lg:grid-cols-4">{perks.map(([Icon, text, href]) => <Link key={text} href={href} className="group flex items-center gap-3 py-4 text-sm font-medium sm:justify-center sm:py-5 sm:text-[0.95rem]"><Icon aria-hidden className="shrink-0 text-emerald transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 dark:text-star" />{text}</Link>)}</li></ul>

      {flash && (
        <section className="relative mt-14 overflow-hidden bg-[linear-gradient(105deg,#8f0a35,#d4144f_55%,#ff5a3c)] py-12 text-white">
          <div className="wrap">
            <div className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <h2 className="text-3xl sm:text-4xl"><FlashTitle sale={flash} /></h2>
              <div className="flex items-center gap-3 text-sm"><span>{flash.running ? 'Kết thúc sau' : 'Mở bán sau'}</span><Countdown to={(flash.running ? flash.sale.endsAt : flash.sale.startsAt).toISOString()} label={flash.running ? 'Flash sale kết thúc sau' : 'Flash sale mở sau'} /></div>
              <Link href="/flash-sale" className="group ml-auto inline-flex items-center gap-2 font-semibold hover:text-star">Xem tất cả<ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" /></Link>
            </div>
            <ul className="no-bar -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-3 pb-4 sm:-mx-6 sm:scroll-px-6 sm:gap-5 sm:px-6">{flash.items.map(x => <FlashCard key={x.item.id} {...x} running={flash.running} />)}</ul>
          </div>
        </section>
      )}

      {season === 'noel' && wall.length >= 8 && <Near className="mt-20 h-[61rem] sm:h-[58rem] md:h-[55.25rem] lg:h-[37.25rem]"><BookTree books={wall.filter((_, i) => i % 3 !== 1)} /></Near>}
      {season === 'tet' && wall.length >= 6 && <Near className="mt-20 h-[42.6rem] sm:h-[29.5rem] md:h-[32.25rem] lg:h-[34.4rem]"><LuckyBranch books={wall.filter((_, i) => i % 5 === 2)} /></Near>}

      <section className="wrap mt-20">
        <h2 className="mb-8 text-3xl sm:text-4xl">Chọn kệ sách của bạn</h2>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{groups.map((g, i) => <CategoryTile key={g.id} {...g} index={i} wide={groups.length % 3 === 1 && i === 0} />)}</ul>
      </section>

      {wall.length >= 12 && <Near className="mt-20 h-[42rem] sm:h-[38rem] xl:h-[42.7rem]"><WallTeaser books={wall.slice(0, 26)} total={total} /></Near>}

      <section className="wrap mt-20">
        <Tabs title="Đang được chú ý" tabs={[
          { label: 'Giảm nhiều', content: <BookGrid books={sale.items.slice(0, 10)} saved={saved} /> },
          { label: 'Mới lên kệ', content: <BookGrid books={fresh.items} saved={saved} /> },
          ...(hot.length >= 5 ? [{ label: 'Bán chạy', content: <BookGrid books={hot} saved={saved} /> }] : []),
        ]} />
        <p className="mt-10 text-center"><Link href="/sach" className="btn btn-line">Xem tất cả {total} cuốn</Link></p>
      </section>

      {upcoming.length > 0 && (
        <section className="wrap mt-24">
          <h2 className="text-3xl sm:text-4xl">Sắp phát hành</h2><p className="mt-2 mb-8 text-ink-soft">Đặt trước để nhận sách ngay ngày đầu tiên.</p>
          <BookGrid books={upcoming} saved={saved} />
        </section>
      )}

      <section className="wrap mt-24">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[2rem] bg-[radial-gradient(34rem_22rem_at_12%_20%,#c2184a,#5d0a26_90%)] p-7 text-white sm:grid-cols-[11rem_1fr] sm:p-10 lg:gap-12 lg:px-16">
          <Link href="/doan-sach" tabIndex={-1} aria-hidden className="mx-auto block w-36 -rotate-6 rounded-xl bg-[linear-gradient(135deg,#ffe97a,#c99a1c_45%,#fff1b0_60%,#a9790d)] p-2 shadow-2xl transition-transform duration-500 hover:rotate-0 sm:w-full"><img src="/api/doan-sach" alt="" loading="lazy" width={200} height={300} className="pixel aspect-[2/3] w-full rounded-md" /></Link>
          <div><h2 className="text-3xl sm:text-4xl">Bạn nhận ra cuốn này không?</h2><p className="mt-3 max-w-lg text-lg text-white/90">Mỗi ngày một cuốn sách trốn sau những ô vuông. Đoán trúng sớm được đến {PRIZES[0]} sao.</p><Link href="/doan-sach" className="btn btn-star mt-6 min-h-12 px-7">Đoán sách hôm nay</Link></div>
        </div>
      </section>

      <ForYou saved={saved} />

      {bundles.length > 0 && (
        <section className="wrap mt-24">
          <Head title="Combo trọn bộ" href="/combo" note="Mua đủ bộ, giỏ hàng tự giảm giá." />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{bundles.slice(0, 3).map(b => <BundleCard key={b.id} bundle={b} />)}</ul>
        </section>
      )}

      {collections.length > 0 && (
        <section className="wrap mt-24">
          <Head title="Bộ sưu tập" href="/bo-suu-tap" note="Nhà sách xếp sẵn theo chủ đề, bạn chỉ cần chọn." />
          <ul className="grid gap-5 md:grid-cols-2">{collections.slice(0, 4).map(c => <CollectionCard key={c.id} collection={c} />)}</ul>
        </section>
      )}

      <section className="mt-24 bg-mist py-16">
        <div className="wrap grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div className="rise">
            <img src="/star.png" alt="" className="h-20 motion-safe:animate-bounce motion-safe:[animation-duration:3s]" />
            <h2 className="mt-5 text-3xl sm:text-4xl">Mua sách, nhận sao</h2>
            <p className="mt-3 max-w-md text-lg text-ink-soft">Mỗi 1.000₫ tiền sách được 1 sao. Điểm danh mỗi ngày và viết đánh giá để có thêm, rồi đổi lấy mã giảm giá.</p>
            <Link href="/tai-khoan/sao-thuong" className="btn btn-primary mt-6">{user ? 'Điểm danh hôm nay' : 'Bắt đầu tích sao'}</Link>
          </div>
          <ul className="grid min-w-0 gap-4 sm:grid-cols-2">{vouchers.slice(0, 4).map(v => <VoucherTicket key={v.voucher.code} {...v} />)}</ul>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="wrap mt-24">
          <Head title="Góc đọc sách" href="/goc-doc-sach" />
          <ul className="grid gap-8 md:grid-cols-3">{posts.map(p => <PostCard key={p.id} post={p} image={postBooks.find(b => b.id === p.bookIds[0])?.image} />)}</ul>
        </section>
      )}
      <RecentBooks />
    </>
  );
}

const Head = ({ title, href, note }: { title: string; href: string; note?: string }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-3xl sm:text-4xl">{title}</h2>{note && <p className="mt-2 text-ink-soft">{note}</p>}</div><Link href={href} className="link group inline-flex items-center gap-1.5 whitespace-nowrap" aria-label={`Xem tất cả: ${title}`}>Xem tất cả<ArrowRight size={17} aria-hidden className="transition-transform group-hover:translate-x-1" /></Link></div>
);
