'use client';

import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { starBurst } from '@/lib/effects';

/** Hỏi máy chủ vài giây một lần xem tiền đã về chưa, chỉ hỏi khi khách đang nhìn trang */
export function WaitMoney({ code, accessKey }: { code: string; accessKey?: string }) {
  const router = useRouter();
  const [paid, setPaid] = useState(false);
  useEffect(() => {
    if (paid) return;
    const until = Date.now() + 30 * 60_000;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      if (Date.now() > until) return clearInterval(timer);
      const state = await fetch(`/api/don-hang/${code}${accessKey ? `?key=${encodeURIComponent(accessKey)}` : ''}`).then(r => r.ok ? r.json() as Promise<{ payment: string }> : null).catch(() => null);
      if (!state || state.payment === 'unpaid') return;
      clearInterval(timer);
      setPaid(true);
      starBurst(window.innerWidth / 2, 260, 44);
      router.refresh();
    }, 4000);
    return () => clearInterval(timer);
  }, [code, accessKey, paid, router]);
  return <p role="status" className="mt-5 flex items-center gap-2.5 text-sm font-medium">{paid ? 'Đã nhận được tiền. Cảm ơn bạn!' : <><LoaderCircle size={18} aria-hidden className="animate-spin" />Trang này tự chuyển sang “Đã thanh toán” vài giây sau khi tiền về.</>}</p>;
}
