'use client';

import { Rotate3d } from 'lucide-react';
import { useRef, useState, ViewTransition } from 'react';
import { Book3D } from './book-3d';

/** Cuốn sách ba chiều ở trang chi tiết: kéo ngang để xoay, xem được gáy và mép giấy */
export function BookViewer({ id, image, title, pages }: { id: number; image: string; title: string; pages: number }) {
  const [turn, setTurn] = useState({ y: -16, x: 4 });
  const [held, setHeld] = useState(false);
  const from = useRef<{ x: number; y: number; turn: { x: number; y: number } } | null>(null);
  const depth = Math.round(Math.min(62, Math.max(16, (pages || 200) / 8)));
  const release = () => { from.current = null; setHeld(false); };
  return (
    <div>
      <div
        className="mx-auto w-[74%] max-w-80 cursor-grab touch-pan-y [perspective:1500px] select-none active:cursor-grabbing"
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, turn }; setHeld(true); }}
        onPointerMove={e => { const s = from.current; if (s) setTurn({ y: s.turn.y + (e.clientX - s.x) * 0.55, x: Math.max(-25, Math.min(25, s.turn.x - (e.clientY - s.y) * 0.25)) }); }}
        onPointerUp={release} onPointerCancel={release}
      >
        <ViewTransition name={`bia-${id}`} share="bia" default="none">
          <div className="[transform-style:preserve-3d]">
            <Book3D image={image} title={`Bìa sách ${title}`} depth={depth} eager="first" sizes="20rem" style={{ transform: `rotateX(${turn.x}deg) rotateY(${turn.y}deg)`, transition: held ? 'none' : undefined }} />
          </div>
        </ViewTransition>
      </div>
      <div aria-hidden className="mx-auto mt-5 h-5 w-3/5 rounded-[50%] bg-night/40 blur-lg" />
      <p className="mt-4 flex justify-center gap-2 text-sm text-ink-soft"><Rotate3d size={18} aria-hidden />Kéo để xoay sách
        <button type="button" className="link" onClick={() => setTurn(t => (Math.abs(((t.y % 360) + 360) % 360 - 55) < 2 ? { y: -16, x: 4 } : { y: 55, x: 2 }))}>Xem gáy</button></p>
    </div>
  );
}
