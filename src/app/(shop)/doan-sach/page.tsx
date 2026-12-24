import type { Metadata } from 'next';
import { GuessGame } from '@/components/guess-game';
import { Stardust } from '@/components/stardust';
import { getDb } from '@/lib/db';
import { currentPlayer } from '@/lib/player';
import { gameToday, guessTitles, PRIZES } from '@/lib/services/game';

export const metadata: Metadata = { title: 'Đoán sách mỗi ngày', description: 'Mỗi ngày một bìa sách bị che bằng những ô vuông. Bạn có sáu lượt để nhận ra, đoán càng sớm càng nhiều sao.' };

export default async function GuessPage() {
  const db = await getDb();
  const player = await currentPlayer();
  const [game, titles] = await Promise.all([gameToday(db, player), guessTitles(db)]);
  return (
    <div className="relative -mb-24 overflow-hidden bg-[radial-gradient(60rem_34rem_at_22%_18%,#14806f,#062b27_72%)] pb-24 text-white">
      <Stardust count={40} />
      <div className="wrap relative max-w-6xl pt-12">
        <h1 className="text-4xl sm:text-6xl">Đoán sách mỗi ngày</h1>
        <p className="mt-3 mb-10 max-w-xl text-lg text-white/85">Một cuốn trên kệ đang trốn sau những ô vuông. Bạn có {PRIZES.length} lượt để gọi đúng tên nó.</p>
        <GuessGame key={`${game.day}-${player.userId ?? 'khach'}`} initial={game} titles={titles} signedIn={Boolean(player.userId)} prizes={PRIZES} />
      </div>
    </div>
  );
}
