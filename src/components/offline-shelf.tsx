'use client';

import { useEffect, useState } from 'react';

/** Những bìa sách khách từng xem, lấy từ bộ nhớ của trình duyệt */
export function OfflineShelf() {
  const [covers, setCovers] = useState<string[]>([]);
  useEffect(() => {
    // Máy báo có mạng chưa chắc đã vào được website, nên hỏi thử một tệp nhỏ trước khi tải lại
    const back = async () => {
      const ok = await fetch('/manifest.webmanifest', { cache: 'no-store' }).then(r => r.ok, () => false);
      if (ok && window.location.pathname !== '/ngoai-tuyen') window.location.reload();
    };
    const timer = setInterval(() => void back(), 5000);
    const online = () => void back();
    window.addEventListener('online', online);
    let alive = true;
    void (async () => {
      if (!('caches' in window)) return;
      const names = (await caches.keys()).filter(n => n.endsWith('-anh'));
      const files = (await Promise.all(names.map(async n => (await (await caches.open(n)).keys()).map(k => new URL(k.url).pathname)))).flat();
      if (alive) setCovers([...new Set(files.filter(f => f.startsWith('/sach/nho/')))].slice(-7));
    })().catch(() => {});
    return () => { alive = false; clearInterval(timer); window.removeEventListener('online', online); };
  }, []);
  return (
    <>
      <button type="button" className="btn btn-star mt-7" onClick={() => window.location.reload()}>Thử kết nối lại</button>
      {covers.length > 2 && <div className="mt-12"><p className="text-sm text-white/75">Vài cuốn bạn đã ghé xem</p><ul className="mt-4 flex items-end justify-center gap-2 px-2 sm:gap-3">{covers.map((c, i) => <li key={c} className="animate-hien-len w-[12%]" style={{ animationDelay: `${i * 70}ms` }}><img src={c} alt="" className="w-full rounded-[2px_4px_0_0] shadow-lg" /></li>)}</ul><div className="wall-board" /></div>}
    </>
  );
}
