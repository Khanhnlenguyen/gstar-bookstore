import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '@/components/ui';
import { getAuthors } from '@/lib/queries';
import { smallCover } from '@/lib/cover';
import { fold } from '@/lib/text';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tác giả' };

export default async function AuthorsPage() {
  const authors = await getAuthors();
  const letters = [...new Set(authors.map(a => fold(a.name)[0]!.toUpperCase()))];
  return (
    <div className="wrap pt-12">
      <PageTitle note={`${authors.length} tác giả đang có sách trên kệ.`}>Tác giả</PageTitle>
      <nav aria-label="Chữ cái đầu" className="no-bar sticky top-[4.6rem] z-20 -mx-4 flex gap-1 overflow-x-auto bg-page/90 px-4 py-3 backdrop-blur">{letters.map(l => <a key={l} href={`#chu-${l}`} className="grid size-10 shrink-0 place-items-center rounded-full font-semibold transition-colors hover:bg-star hover:text-night">{l}</a>)}</nav>
      {letters.map(l => (
        <section key={l} id={`chu-${l}`} className="mt-8 scroll-mt-36 border-t border-line pt-6 md:grid md:grid-cols-[6rem_1fr]">
          <h2 className="mb-4 text-4xl text-ruby">{l}</h2>
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {authors.filter(a => fold(a.name)[0]!.toUpperCase() === l).map(a => (
              <li key={a.slug}><Link href={`/tac-gia/${a.slug}`} className="group flex items-center gap-4 rounded-2xl p-2 transition-colors hover:bg-mist">
                <span className="relative h-20 w-14 shrink-0">{a.images.slice(0, 2).reverse().map((src, i, all) => <img key={src} src={smallCover(src)} alt="" loading="lazy" className="absolute inset-0 h-20 w-[3.35rem] rounded-[2px_4px_4px_2px] object-cover shadow-md transition-transform duration-300 group-hover:[transform:rotate(var(--r))]" style={{ '--r': `${(all.length - 1 - i) * 9 - 4}deg` } as React.CSSProperties} />)}</span>
                <span><span className="block font-semibold group-hover:text-ruby">{a.name}</span><span className="text-sm text-ink-soft">{a.ids.length} cuốn</span></span>
              </Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
