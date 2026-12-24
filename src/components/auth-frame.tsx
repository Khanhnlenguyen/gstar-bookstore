import type { ReactNode } from 'react';
import { smallCover } from '@/lib/cover';
import { featuredCovers } from '@/lib/queries';
import { Stardust } from './stardust';
import { PageTitle } from './ui';

/** Khung hai cột cho các trang đăng nhập: biểu mẫu bên trái, kệ sách đêm bên phải */
export async function AuthFrame({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  const covers = await featuredCovers(5);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <div className="overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-line lg:grid lg:min-h-[38rem] lg:grid-cols-2">
        <div className="flex flex-col justify-center p-6 sm:p-12"><div className="mx-auto w-full max-w-sm"><PageTitle note={note}>{title}</PageTitle>{children}</div></div>
        <div aria-hidden className="relative hidden overflow-hidden bg-[radial-gradient(30rem_24rem_at_50%_20%,#14806f,#062b27_78%)] lg:block">
          <Stardust count={44} />
          <img src="/star.png" alt="" className="absolute top-16 left-1/2 h-28 -translate-x-1/2 drop-shadow-[0_0_40px_rgb(255_217_31/.55)]" />
          <div className="absolute inset-x-0 bottom-20 flex items-end justify-center gap-3 px-8">{covers.map((src, i) => <img key={src} src={smallCover(src)} alt="" className="w-[17%] rounded-[2px_5px_5px_2px] shadow-2xl" style={{ transform: `rotate(${i === 4 ? 9 : 0}deg) translateX(${i === 4 ? 10 : 0}px)`, transformOrigin: 'bottom right' }} />)}</div>
          <div className="absolute inset-x-8 bottom-16 h-4 rounded-full bg-[linear-gradient(#d6a94a,#8d6420)] shadow-2xl" />
        </div>
      </div>
    </div>
  );
}
