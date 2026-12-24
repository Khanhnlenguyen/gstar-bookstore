'use client';

import { useEffect, useRef } from 'react';
import { calm, whenIdle } from '@/lib/effects';

/** Bụi sao lơ lửng trong luồng sáng. Dừng vẽ khi khuất màn hình. */
export function Stardust({ count = 46, className = '' }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen || calm()) return;
    let frame = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    let stars: { x: number; y: number; size: number; speed: number; phase: number; drift: number }[] = [];
    const scatter = () => Array.from({ length: width < 640 ? Math.ceil(count / 2) : count }, () => ({ x: Math.random(), y: Math.random(), size: 0.6 + Math.random() * 2, speed: 0.00006 + Math.random() * 0.00016, phase: Math.random() * 6.3, drift: (Math.random() - 0.5) * 0.00012 }));
    let last = 0;
    const draw = (time: number) => {
      frame = visible ? requestAnimationFrame(draw) : 0;
      // Điện thoại vẽ 30 hình mỗi giây là đủ mượt và đỡ tốn pin
      if (width < 640 && time - last < 30) return;
      last = time;
      pen.clearRect(0, 0, width, height);
      for (const s of stars) {
        s.y -= s.speed; s.x += s.drift;
        if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(time / 1100 + s.phase));
        const [x, y, r] = [s.x * width, s.y * height, s.size * (0.7 + glow * 0.6)];
        pen.globalAlpha = glow * 0.85;
        pen.fillStyle = '#ffe88a';
        pen.beginPath();
        // Hình ánh sao bốn cánh giống hai ánh sao trong logo
        pen.moveTo(x, y - r * 2.6); pen.quadraticCurveTo(x, y, x + r * 2.6, y); pen.quadraticCurveTo(x, y, x, y + r * 2.6); pen.quadraticCurveTo(x, y, x - r * 2.6, y); pen.quadraticCurveTo(x, y, x, y - r * 2.6);
        pen.fill();
      }
      pen.globalAlpha = 1;
    };
    const watch = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting) && !document.hidden; if (visible && !frame) frame = requestAnimationFrame(draw); });
    const cancel = whenIdle(() => { resize(); stars = scatter(); watch.observe(canvas); });
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); cancel(); window.removeEventListener('resize', resize); visible = false; };
  }, [count]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}
