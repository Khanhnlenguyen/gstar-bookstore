'use client';

import { ArrowLeft, ArrowRight, BellRing, Check, Plus, Share2, ShoppingBag, ThumbsUp, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useRef, useState, useTransition } from 'react';
import { stockAlertAction, voteAction } from '@/actions/shop';
import { cart } from '@/lib/cart-store';
import { flyToCart } from '@/lib/effects';
import { unitPrice } from '@/lib/pricing';
import type { BookCardData, BookReview } from '@/lib/queries';
import { formatDate, money } from '@/lib/text';
import { smallCover } from '@/lib/cover';
import { toast } from '@/lib/toast';
import { Stars } from './book-card';
import { ActionForm, Field, SubmitButton } from './form';

export function StockAlert({ bookId, email, canMail }: { bookId: number; email?: string; canMail: boolean }) {
  return (
    <div className="rounded-2xl bg-mist p-5">
      <p className="flex items-center gap-2 font-semibold"><BellRing size={20} aria-hidden className="text-ruby" />Sách tạm hết hàng</p>
      {email || canMail ? (
        <ActionForm action={stockAlertAction} inlineSuccess className="mt-3">
          <input type="hidden" name="bookId" value={bookId} />
          <div className="flex flex-wrap items-end gap-3">{!email && <Field name="email" label="Email của bạn" type="email" autoComplete="email" wrapClass="min-w-56 grow" />}<SubmitButton>Báo tôi khi có hàng</SubmitButton></div>
        </ActionForm>
      ) : <p className="mt-2 text-ink-soft"><Link href="/dang-nhap" className="link">Đăng nhập</Link> để được báo khi sách có hàng trở lại.</p>}
    </div>
  );
}

export function ShareButton({ title }: { title: string }) {
  return (
    <button type="button" className="btn btn-line" onClick={async () => {
      const url = window.location.href.split('#')[0]!;
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url });
        else { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết.'); }
      } catch (error) { if ((error as Error).name !== 'AbortError') toast('Trình duyệt không cho sao chép liên kết.', 'error'); }
    }}><Share2 size={18} aria-hidden />Chia sẻ</button>
  );
}

/** Mua kèm: chọn hoặc bỏ từng cuốn rồi thêm cả bộ vào giỏ */
export function Together({ main, others, real }: { main: BookCardData; others: BookCardData[]; real: boolean }) {
  const all = [main, ...others];
  const [picked, setPicked] = useState(() => new Set(all.map(b => b.id)));
  const chosen = all.filter(b => picked.has(b.id));
  const total = chosen.reduce((sum, b) => sum + unitPrice(b), 0);
  return (
    <section className="mt-20" data-book={main.id}>
      <h2 className="text-3xl sm:text-4xl">{real ? 'Thường được mua cùng nhau' : 'Đọc cùng một mạch'}</h2>
      <div className="mt-8 flex flex-col gap-8 rounded-3xl bg-mist p-5 sm:p-8 lg:flex-row lg:items-center">
        <ul className="flex grow items-start justify-center gap-2 sm:gap-5">
          {all.map((book, i) => {
            const on = picked.has(book.id);
            return (
              <Fragment key={book.id}>
                {i > 0 && <li aria-hidden className="mt-16 text-ink-soft sm:mt-24"><Plus /></li>}
                <li className="w-1/4 max-w-36">
                  <label className="block cursor-pointer">
                    <span className={`cover transition duration-300 ${on ? '' : 'scale-95 opacity-40 grayscale'}`}><img src={smallCover(book.image)} alt="" width={560} height={840} className="aspect-[2/3] w-full object-cover" /></span>
                    <span className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={on} onChange={() => setPicked(p => { const next = new Set(p); if (!next.delete(book.id)) next.add(book.id); return next; })} className="mt-0.5 size-4 shrink-0 accent-[#d4144f]" /><span className="line-clamp-2 font-medium">{i ? book.title : 'Cuốn đang xem'}</span></span>
                  </label>
                  <p className="mt-1 text-sm font-semibold text-ruby">{money(unitPrice(book))}</p>
                </li>
              </Fragment>
            );
          })}
        </ul>
        <div className="text-center lg:w-56 lg:text-left">
          <p className="text-ink-soft">Tổng {chosen.length} cuốn</p><p className="font-display text-3xl font-semibold tabular-nums">{money(total)}</p>
          <button type="button" className="btn btn-primary mt-4 w-full max-w-72" disabled={!chosen.length} onClick={e => { chosen.forEach(b => cart.add(b.id, 1, b.stock)); flyToCart(e.currentTarget); toast(`Đã thêm ${chosen.length} cuốn vào giỏ hàng.`, 'ok', { href: '/gio-hang', label: 'Xem giỏ hàng' }); }}><ShoppingBag size={18} aria-hidden />Thêm cả bộ</button>
        </div>
      </div>
    </section>
  );
}

export function ReviewList({ reviews }: { reviews: BookReview[] }) {
  const [only, setOnly] = useState(0);
  const list = only ? reviews.filter(r => r.rating === only) : reviews;
  const average = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
        <div className="text-center"><p className="font-display text-6xl font-semibold">{average.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</p><Stars value={average} size={20} /><p className="mt-1 text-sm text-ink-soft">{reviews.length} đánh giá</p></div>
        <ul className="min-w-60 grow space-y-1.5" aria-label="Lọc theo số sao">
          {[5, 4, 3, 2, 1].map(star => {
            const n = reviews.filter(r => r.rating === star).length;
            return (
              <li key={star}><button type="button" disabled={!n} aria-pressed={only === star} onClick={() => setOnly(o => (o === star ? 0 : star))} className="flex w-full items-center gap-3 rounded-lg px-2 py-0.5 text-sm transition-colors enabled:hover:bg-mist aria-pressed:bg-mist aria-pressed:font-semibold">
                <span className="w-11 text-left whitespace-nowrap">{star} sao</span><span aria-hidden className="h-2.5 grow overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-star transition-[width] duration-700" style={{ width: `${n / reviews.length * 100}%` }} /></span><span className="w-6 text-right tabular-nums">{n}</span>
              </button></li>
            );
          })}
        </ul>
      </div>
      {only > 0 && <p className="mt-5 text-sm">Đang xem đánh giá {only} sao. <button type="button" className="link" onClick={() => setOnly(0)}>Xem tất cả</button></p>}
      <ul className="mt-8 space-y-6">{list.map(r => (
        <li key={r.id} className="animate-hien-len flex gap-4 border-b border-line pb-6">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald font-display text-lg font-semibold text-star">{r.name.split(' ').at(-1)?.[0]}</span>
          <div className="min-w-0 grow">
            <p className="flex flex-wrap items-center gap-x-3"><b>{r.name}</b><Stars value={r.rating} /><span className="text-sm text-ink-soft">{formatDate(r.createdAt)}</span></p>
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-leaf"><Check size={15} aria-hidden />Đã mua tại G-STAR</p>
            <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{r.content}</p>
            {r.images.length > 0 && <Photos images={r.images} name={r.name} />}
            <VoteButton review={r} />
          </div>
        </li>
      ))}</ul>
    </>
  );
}

/** Ảnh trong đánh giá, bấm để xem lớn */
function Photos({ images, name }: { images: string[]; name: string }) {
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  const step = (n: number) => setAt(i => (i + n + images.length) % images.length);
  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2.5">{images.map((src, i) => <li key={src}><button type="button" onClick={() => { setAt(i); box.current?.showModal(); }} aria-label={`Xem ảnh ${i + 1} của ${name}`} className="block overflow-hidden rounded-xl"><img src={src} alt="" loading="lazy" className="size-24 object-cover transition-transform duration-500 hover:scale-110" /></button></li>)}</ul>
      <dialog ref={box} aria-label={`Ảnh của ${name}`} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }} onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}
        className="m-auto max-h-none max-w-none bg-transparent backdrop:bg-night/90 open:animate-mo-dan">
        <div className="relative"><img key={at} src={images[at]} alt={`Ảnh ${at + 1} trên ${images.length} của ${name}`} className="animate-hien-len max-h-[86dvh] max-w-[92vw] rounded-2xl" />
          <button type="button" onClick={() => box.current?.close()} aria-label="Đóng ảnh" className="btn-icon absolute top-3 right-3 bg-night/80 text-white hover:bg-ruby"><X /></button>
          {images.length > 1 && <><button type="button" onClick={() => step(-1)} aria-label="Ảnh trước" className="btn-icon absolute top-1/2 left-3 -translate-y-1/2 bg-night/80 text-white hover:bg-emerald"><ArrowLeft /></button><button type="button" onClick={() => step(1)} aria-label="Ảnh sau" className="btn-icon absolute top-1/2 right-3 -translate-y-1/2 bg-night/80 text-white hover:bg-emerald"><ArrowRight /></button></>}
        </div>
      </dialog>
    </>
  );
}

function VoteButton({ review }: { review: BookReview }) {
  const router = useRouter();
  const [voted, setVoted] = useState(review.voted);
  const [pending, start] = useTransition();
  const votes = review.votes + Number(voted) - Number(review.voted);
  if (review.mine) return votes ? <p className="mt-3 text-sm text-ink-soft">{votes} người thấy hữu ích</p> : null;
  return (
    <button type="button" disabled={pending} aria-pressed={voted} className={`btn btn-small mt-3 ${voted ? 'bg-star text-night' : 'btn-line'}`}
      onClick={() => start(async () => { const result = await voteAction(review.id); if (result.login) return router.push(`/dang-nhap?tiep=${encodeURIComponent(window.location.pathname)}`); if (result.voted !== undefined) setVoted(result.voted); })}>
      <ThumbsUp key={String(voted)} size={15} aria-hidden className={voted ? 'animate-nay' : ''} />Hữu ích{votes > 0 && ` (${votes})`}
    </button>
  );
}
