import Link from 'next/link';
import type { ReactNode } from 'react';
import { ORDER_STATUS, PAYMENT_STATUS, type OrderStatus, type PaymentStatus } from '@/lib/order-status';

const BLUE = 'bg-[#dcecff] text-[#164a86] dark:bg-[#143a63] dark:text-[#bcdcff]';
const TONES: Record<OrderStatus | PaymentStatus, string> = {
  pending: 'bg-star-soft text-ink', confirmed: BLUE, shipping: BLUE, completed: 'bg-leaf-soft text-leaf',
  cancelled: 'bg-mist text-ink-soft', unpaid: 'bg-mist text-ink-soft', paid: 'bg-leaf-soft text-leaf', refund_needed: 'bg-ruby-soft text-ruby-deep', refunded: 'bg-mist text-ink-soft',
};
export const Badge = ({ status }: { status: OrderStatus | PaymentStatus }) => (
  <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[status]}`}>{{ ...ORDER_STATUS, ...PAYMENT_STATUS }[status]}</span>
);

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-3xl bg-mist px-6 py-14 text-center"><img src="/star.png" alt="" className="mx-auto mb-5 h-20" /><p className="font-display text-2xl font-semibold">{title}</p>{children && <div className="mx-auto mt-3 max-w-md text-ink-soft">{children}</div>}</div>
);

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages < 2) return null;
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Phân trang" className="mt-12 flex flex-wrap justify-center gap-1.5">
      {near.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - near[i - 1]! > 1 && <span aria-hidden className="px-1">…</span>}
          <Link href={href(p)} aria-label={`Trang ${p}`} aria-current={p === page ? 'page' : undefined}
            className={`btn-icon font-semibold ${p === page ? 'bg-night text-white dark:bg-star dark:text-night' : 'hover:bg-mist'}`}>{p}</Link>
        </span>
      ))}
    </nav>
  );
}

export const PageTitle = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <div className="mb-9"><h1 className="text-4xl sm:text-5xl">{children}</h1>{note && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{note}</p>}</div>
);
