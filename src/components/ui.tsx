import Link from 'next/link';
import type { ReactNode } from 'react';
import { ORDER_STATUS, PAYMENT_STATUS, type OrderStatus, type PaymentStatus } from '@/lib/order-status';

const TONES: Record<OrderStatus | PaymentStatus, string> = {
  pending: 'bg-star-soft text-cocoa', confirmed: 'bg-[#e5effb] text-[#1b4b82]', shipping: 'bg-[#e5effb] text-[#1b4b82]', completed: 'bg-leaf-soft text-leaf',
  cancelled: 'bg-sand text-cocoa-soft', unpaid: 'bg-sand text-cocoa-soft', paid: 'bg-leaf-soft text-leaf', refund_needed: 'bg-berry-soft text-berry-deep', refunded: 'bg-sand text-cocoa-soft',
};
export const Badge = ({ status }: { status: OrderStatus | PaymentStatus }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[status]}`}>{{ ...ORDER_STATUS, ...PAYMENT_STATUS }[status]}</span>
);

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="bg-sand px-6 py-14 text-center"><p className="font-display text-xl font-bold">{title}</p>{children && <div className="mx-auto mt-3 max-w-md text-cocoa-soft">{children}</div>}</div>
);

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages < 2) return null;
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Phân trang" className="mt-10 flex flex-wrap justify-center gap-1.5">
      {near.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - near[i - 1]! > 1 && <span aria-hidden className="px-1">…</span>}
          <Link href={href(p)} aria-label={`Trang ${p}`} aria-current={p === page ? 'page' : undefined}
            className={`grid size-11 place-items-center rounded-lg font-semibold ${p === page ? 'bg-cocoa text-white' : 'hover:bg-sand'}`}>{p}</Link>
        </span>
      ))}
    </nav>
  );
}

export const PageTitle = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <div className="mb-8"><h1 className="text-3xl sm:text-4xl">{children}</h1>{note && <p className="mt-2 max-w-2xl text-cocoa-soft">{note}</p>}</div>
);
