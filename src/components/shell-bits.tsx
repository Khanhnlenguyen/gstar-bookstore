'use client';

import { House, LayoutGrid, Star, UserRound, Zap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, ViewTransition, type ReactNode } from 'react';

/** Mờ trang cũ, đẩy trang mới lên nhẹ mỗi khi đổi đường dẫn */
export function PageMotion({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <ViewTransition key={path} enter="trang-vao" exit="trang-ra" default="none"><div>{children}</div></ViewTransition>;
}

export function NavLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const path = usePathname();
  return <Link href={href} aria-current={path === href || (href !== '/tai-khoan' && path.startsWith(`${href}/`)) ? 'page' : undefined} className={className}>{children}</Link>;
}

/** Menu trên điện thoại, tự đóng khi chuyển trang */
export function MobileMenu({ children, label }: { children: ReactNode; label: ReactNode }) {
  const path = usePathname();
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (box.current) box.current.open = false; }, [path]);
  return <details ref={box} className="group lg:hidden" onClick={e => { if ((e.target as Element).closest('a')) box.current!.open = false; }}>{label}{children}</details>;
}

/** Thanh điều hướng dưới cùng trên điện thoại */
export function BottomBar({ account }: { account: string }) {
  const path = usePathname();
  if (path === '/thanh-toan') return null;
  const items = [['/', 'Trang chủ', House], ['/sach', 'Sách', LayoutGrid], ['/flash-sale', 'Flash sale', Zap], ['/tai-khoan/sao-thuong', 'Sao thưởng', Star], [account, 'Tài khoản', UserRound]] as const;
  return (
    <nav aria-label="Điều hướng nhanh" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([href, label, Icon]) => {
          const on = href === '/' || href === '/tai-khoan' ? path === href : path.startsWith(href);
          return <li key={label}><Link href={href} aria-current={on ? 'page' : undefined} className={`grid justify-items-center gap-0.5 py-2 text-[0.68rem] font-medium ${on ? 'text-ruby' : 'text-ink-soft'}`}><Icon size={21} aria-hidden className={`transition-transform duration-300 ${on ? '-translate-y-0.5 scale-110' : ''}`} />{label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}

/** Ngôi sao đưa lên đầu trang, vòng viền cho biết đã cuộn đến đâu */
export function ScrollTop() {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const check = () => { if (button.current) button.current.dataset.on = String(window.scrollY > 700); };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return (
    <button ref={button} type="button" data-on="false" aria-label="Lên đầu trang" onClick={() => window.scrollTo({ top: 0 })}
      className="no-print group fixed right-4 bottom-37 z-30 grid size-14 md:right-5 place-items-center rounded-full bg-night shadow-xl transition duration-300 data-[on=false]:invisible data-[on=false]:translate-y-6 data-[on=false]:opacity-0 md:bottom-26">
      <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden><circle cx="18" cy="18" r="16" fill="none" stroke="rgb(255 255 255 / .18)" strokeWidth="2.4" /><circle className="scroll-ring" cx="18" cy="18" r="16" fill="none" stroke="#ffd91f" strokeWidth="2.4" strokeLinecap="round" pathLength="100" strokeDasharray="100" /></svg>
      <img src="/star.png" alt="" className="h-7 transition-transform duration-300 group-hover:-translate-y-1" />
    </button>
  );
}
