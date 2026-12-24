'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Khối nặng ở phía dưới trang chỉ được dựng khi khách sắp cuộn tới. Chỗ trống giữ sẵn chiều cao để trang không giật. */
export function Near({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setNear(true); watch.disconnect(); } }, { rootMargin: '900px 0px' });
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);
  return <div ref={ref} className={near ? undefined : className}>{near && children}</div>;
}
