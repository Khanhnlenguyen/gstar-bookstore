'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function AdminLink({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const active = href === '/admin' ? path === href : path.startsWith(href);
  return <Link href={href} aria-current={active ? 'page' : undefined} className={`flex items-center rounded-md px-3 py-2.5 text-[0.95rem] whitespace-nowrap ${active ? 'bg-white/15 font-semibold' : 'text-white/85 hover:bg-white/10'}`}>{children}</Link>;
}
