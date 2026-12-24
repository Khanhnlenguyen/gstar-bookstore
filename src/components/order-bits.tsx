'use client';

import { Printer, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { reorderItems } from '@/actions/shop';
import { cart } from '@/lib/cart-store';
import { toast } from '@/lib/toast';

export function Reorder({ code, accessKey, small }: { code: string; accessKey?: string; small?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={`btn btn-line ${small ? 'btn-small' : ''}`} aria-label={`Mua lại đơn ${code}`} onClick={() => start(async () => {
      const items = await reorderItems(code, accessKey).catch(() => []);
      if (!items.length) return toast('Các sách trong đơn này hiện không còn bán.', 'error');
      items.forEach(i => cart.add(i.id, i.quantity, i.stock));
      router.push('/gio-hang');
    })}><RotateCcw size={17} aria-hidden />Mua lại</button>
  );
}

export const PrintButton = () => <button type="button" className="btn btn-line no-print" onClick={() => window.print()}><Printer size={17} aria-hidden />In phiếu</button>;
