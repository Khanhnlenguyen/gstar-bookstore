'use client';

import Link from 'next/link';
import { useState, ViewTransition, type ComponentProps, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

/**
 * Liên kết bao quanh bìa sách. Khi bấm, bìa bay sang trang chi tiết.
 * Chỉ đặt tên cho bìa vừa bấm, vì một cuốn có thể xuất hiện nhiều lần trên cùng trang mà tên phải là duy nhất.
 */
export function CoverLink({ bookId: id, children, ...props }: { bookId: number; children: ReactNode } & Omit<ComponentProps<typeof Link>, 'children'>) {
  const [chosen, setChosen] = useState(false);
  return (
    <Link {...props} onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey) flushSync(() => setChosen(true)); }}>
      {chosen ? <ViewTransition name={`bia-${id}`} share="bia" default="none">{children}</ViewTransition> : children}
    </Link>
  );
}
