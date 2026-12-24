import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BookGrid } from '@/components/book-card';
import { getUser } from '@/lib/auth';
import { smallCover } from '@/lib/cover';
import { collectionBySlug, wishlistIds } from '@/lib/queries';
import { collectionTone } from '@/components/home-bits';

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (props: Props) => (await collectionBySlug(decodeURIComponent((await props.params).slug))) ?? notFound());

export async function generateMetadata(props: Props): Promise<Metadata> {
  const c = await load(props);
  return { title: c.name, description: c.description };
}

export default async function CollectionPage(props: Props) {
  const c = await load(props);
  const user = await getUser();
  const [from, to] = collectionTone(c.id);
  return (
    <>
      <div className="relative overflow-hidden text-white" style={{ background: `radial-gradient(50rem 30rem at 85% 0, color-mix(in oklab, ${from} 70%, white 14%), transparent 62%), linear-gradient(150deg, ${from}, ${to})` }}>
        <div className="wrap relative flex min-h-80 flex-col justify-center py-14">
          <nav aria-label="Đường dẫn" className="text-sm text-white/75"><Link href="/bo-suu-tap" className="hover:underline">Bộ sưu tập</Link></nav>
          <h1 className="mt-3 max-w-xl text-4xl sm:text-6xl">{c.name}</h1><p className="mt-4 max-w-lg text-lg text-white/85">{c.description}</p>
        </div>
        <div aria-hidden className="pointer-events-none absolute right-0 -bottom-16 hidden items-end pr-24 md:flex">{c.books.slice(0, 4).map((b, i) => <img key={b.id} src={smallCover(b.image)} alt="" className="-mr-14 w-44 rounded-[2px_5px_5px_2px] shadow-2xl" style={{ transform: `rotate(${(i - 1.5) * 7}deg) translateY(${Math.abs(i - 1.5) * 12}px)` }} />)}</div>
      </div>
      <div className="wrap mt-12"><h2 className="sr-only">Sách trong bộ</h2><BookGrid books={c.books} saved={user ? await wishlistIds(user.id) : []} /></div>
    </>
  );
}
