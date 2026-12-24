'use client';

import { useSyncExternalStore } from 'react';

type InstallEvent = Event & { prompt: () => Promise<void> };
let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (e: InstallEvent | null) => { waiting = e; listeners.forEach(l => l()); };

/** Trình duyệt báo website cài được như ứng dụng thì giữ lại, chỉ hỏi khi khách bấm nút */
export function watchInstall() {
  const offer = (e: Event) => { e.preventDefault(); set(e as InstallEvent); };
  const done = () => set(null);
  window.addEventListener('beforeinstallprompt', offer);
  window.addEventListener('appinstalled', done);
  return () => { window.removeEventListener('beforeinstallprompt', offer); window.removeEventListener('appinstalled', done); };
}
export const useCanInstall = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => waiting !== null, () => false);
export async function install() { const e = waiting; set(null); await e?.prompt(); }
