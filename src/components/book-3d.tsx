import type { CSSProperties, ReactNode } from 'react';
import { coverSet } from '@/lib/cover';
import { toneOf } from '@/lib/tone';

/** Thân sách ba chiều gồm bìa trước, gáy, mép giấy và bìa sau */
export function Book3D({ image, title, depth = 22, className = '', style, spineTitle, eager, sizes = '(min-width: 64rem) 15rem, 30vw', children }: {
  image: string; sizes?: string; title?: string; depth?: number; className?: string; style?: CSSProperties; spineTitle?: boolean; eager?: boolean | 'first'; children?: ReactNode;
}) {
  return (
    <span className={`book-body ${className}`} style={{ '--depth': `${depth}px`, '--tone': toneOf(image), ...style } as CSSProperties}>
      <span className="book-back" aria-hidden />
      <span className="book-spine" aria-hidden>{spineTitle && <span className="max-h-[88%] truncate font-display text-[0.7rem] font-semibold [writing-mode:vertical-rl]">{title}</span>}</span>
      <span className="book-pages" aria-hidden />
      <span className="book-front"><img {...coverSet(image, sizes)} fetchPriority={eager === 'first' ? 'high' : undefined} alt={title && !spineTitle ? title : ''} loading={eager ? 'eager' : 'lazy'} width={560} height={840} draggable={false} className="block aspect-[2/3] w-full object-cover" />{children}</span>
    </span>
  );
}
