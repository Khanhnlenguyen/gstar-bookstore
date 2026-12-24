/** Các hiệu ứng nhỏ chạy bằng Web Animations, tự tắt khi người dùng chọn giảm chuyển động */
export const calm = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Để phần trang trí chạy sau khi trang đã hiện xong và trình duyệt rảnh tay */
export function whenIdle(work: () => void): () => void {
  if (!('requestIdleCallback' in window)) { const timer = setTimeout(work, 1200); return () => clearTimeout(timer); }
  const id = window.requestIdleCallback(work, { timeout: 2500 });
  return () => window.cancelIdleCallback(id);
}

/** Bìa sách bay theo đường cong vào biểu tượng giỏ hàng */
export function flyToCart(from: Element | null | undefined) {
  const target = document.getElementById('nut-gio');
  const image = from?.closest('[data-book]')?.querySelector('img');
  window.dispatchEvent(new Event('gstar-nay-gio'));
  if (!target || !image || calm()) return;
  const a = image.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (!a.width) return;
  const ghost = image.cloneNode() as HTMLImageElement;
  Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, zIndex: '60', pointerEvents: 'none', borderRadius: '4px', objectFit: 'cover', boxShadow: '0 20px 40px -10px rgb(0 0 0 / 0.5)', margin: '0', maxWidth: 'none' });
  ghost.alt = '';
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const end = 28 / a.width;
  ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 90}px) scale(${(1 + end) / 2.2}) rotate(-10deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(14deg)`, opacity: 0.35 },
  ], { duration: 720, easing: 'cubic-bezier(.45,.05,.35,1)' }).finished.finally(() => ghost.remove());
}

/** Chùm sao bung ra từ một điểm, dùng khi đặt hàng xong, nhận sao hoặc áp được mã giảm giá */
export function starBurst(x = window.innerWidth / 2, y = window.innerHeight / 3, count = 28) {
  if (calm()) return;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '70', overflow: 'hidden' });
  const colors = ['#ffd91f', '#ffe97a', '#d4144f', '#ff7d9f', '#1c8f78'];
  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    const size = 10 + Math.random() * 16;
    Object.assign(star.style, {
      position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, background: colors[i % colors.length],
      clipPath: 'polygon(50% 0, 62% 36%, 100% 38%, 70% 60%, 81% 97%, 50% 76%, 19% 97%, 30% 60%, 0 38%, 38% 36%)',
    });
    layer.append(star);
    const angle = Math.random() * Math.PI * 2;
    const power = 120 + Math.random() * 260;
    const dx = Math.cos(angle) * power;
    const dy = Math.sin(angle) * power - 120;
    star.animate([
      { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
      { transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(1) rotate(${Math.random() * 240}deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${dx}px, ${dy + 320}px) scale(0.6) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards' });
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2600);
}

/** Bật hoặc tắt đèn đọc sách: giao diện mới lan ra từ vị trí chiếc đèn */
export function toggleLamp(origin?: Element | null) {
  const root = document.documentElement;
  const off = root.dataset.theme !== 'toi';
  const apply = () => {
    if (off) root.dataset.theme = 'toi'; else delete root.dataset.theme;
    try { localStorage.setItem('gstar-den', off ? 'tat' : 'bat'); } catch { /* trình duyệt chặn lưu trữ */ }
    window.dispatchEvent(new Event('gstar-den'));
  };
  if (!document.startViewTransition || calm()) return apply();
  const box = origin?.getBoundingClientRect();
  root.style.setProperty('--den-x', `${box ? box.left + box.width / 2 : window.innerWidth / 2}px`);
  root.style.setProperty('--den-y', `${box ? box.top + box.height / 2 : 0}px`);
  root.classList.add('doi-den');
  document.startViewTransition(apply).finished.finally(() => root.classList.remove('doi-den'));
}
