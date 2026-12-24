'use client';

import { Download } from 'lucide-react';
import { useEffect } from 'react';
import { install, useCanInstall, watchInstall } from '@/lib/install';

/** Đăng ký phần chạy nền để website mở được khi mất mạng */
export function AppSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => { /* chế độ riêng tư có thể chặn */ });
    return watchInstall();
  }, []);
  return null;
}

export function InstallButton() {
  const can = useCanInstall();
  if (!can) return null;
  return <button type="button" onClick={() => void install()} className="btn btn-small btn-ghost mt-5"><Download size={16} aria-hidden />Cài G-STAR vào máy</button>;
}
