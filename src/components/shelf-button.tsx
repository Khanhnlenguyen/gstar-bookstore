'use client';

import { LibraryBig } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { readingAction } from '@/actions/play';
import { toast } from '@/lib/toast';

/** Đưa một cuốn lên kệ cá nhân, kể cả sách mua ở nơi khác */
export function ShelfButton({ id, on }: { id: number; on: boolean }) {
  const [added, setAdded] = useState(on);
  const [pending, start] = useTransition();
  if (added) return <Link href="/tai-khoan/ke-sach" className="btn btn-line"><LibraryBig size={18} aria-hidden />Trên kệ của bạn</Link>;
  return (
    <button type="button" disabled={pending} className="btn btn-line" onClick={() => start(async () => {
      const result = await readingAction(id, 'cho').catch(() => ({ error: 'Chưa lưu được. Kiểm tra mạng rồi thử lại.' }));
      if (result.error) return toast(result.error, 'error');
      setAdded(true);
      toast('Đã đặt lên kệ sách của bạn.', 'ok', { href: '/tai-khoan/ke-sach', label: 'Xem kệ' });
    })}><LibraryBig size={18} aria-hidden />Thêm vào kệ</button>
  );
}
