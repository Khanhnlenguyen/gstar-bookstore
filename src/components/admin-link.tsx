'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function AdminLink({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const active = href === '/admin' ? path === href : path === href || path.startsWith(`${href}/`);
  return <Link href={href} aria-current={active ? 'page' : undefined} className={`flex items-center rounded-full px-4 py-2 transition-colors text-[0.95rem] whitespace-nowrap ${active ? 'bg-star font-semibold text-night' : 'text-white/85 hover:bg-white/10'}`}>{children}</Link>;
}
