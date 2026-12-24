/* Chạy nền: giữ ảnh bìa và tệp giao diện để lần sau mở nhanh, và có trang dự phòng khi mất mạng.
   Không giữ trang có thông tin cá nhân, giỏ hàng, đơn hàng hay trang quản trị. */
const VERSION = 'gstar-1';
const SHELL = `${VERSION}-khung`;
const MEDIA = `${VERSION}-anh`;
const OFFLINE = '/ngoai-tuyen';

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(SHELL);
  const page = await fetch(OFFLINE, { cache: 'reload' });
  const html = await page.clone().text();
  await cache.put(OFFLINE, page);
  const files = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\ )]+/g)].map(m => m[0]))];
  await Promise.allSettled([...files, '/star.png', '/logo-toi.png'].map(file => cache.add(file)));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (!name.startsWith(`${VERSION}-`)) await caches.delete(name);
  await self.clients.claim();
})()));

async function keepFirst(request, name, most) {
  const cache = await caches.open(name);
  const kept = await cache.match(request);
  if (kept) return kept;
  const fresh = await fetch(request);
  if (fresh.ok) {
    await cache.put(request, fresh.clone());
    const keys = await cache.keys();
    if (keys.length > most) await Promise.all(keys.slice(0, keys.length - most).filter(k => new URL(k.url).pathname !== OFFLINE).map(k => cache.delete(k)));
  }
  return fresh;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/_next/static/')) event.respondWith(keepFirst(request, SHELL, 260));
  else if (url.pathname.startsWith('/sach/') && url.pathname.endsWith('.webp')) event.respondWith(keepFirst(request, MEDIA, 320));
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
});
