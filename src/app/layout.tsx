import type { Metadata, Viewport } from 'next';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource-variable/literata/opsz.css';
import './globals.css';
import { Toaster } from '@/components/toaster';
import { ErrorCatcher } from '@/components/track';
import { siteUrl } from '@/lib/env';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'G-STAR Bookstore - Nhà sách trực tuyến', template: '%s | G-STAR Bookstore' },
  description: 'Mua sách văn học Việt Nam, văn học nước ngoài, manga và comic trực tuyến. Flash sale, tích sao đổi quà, gói quà tặng.',
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'G-STAR Bookstore' },
};
export const viewport: Viewport = { themeColor: '#062b27' };

/** Chạy trước khi vẽ trang để không bị nháy sáng khi khách đã chọn giao diện tối */
const THEME = "try{if(localStorage.getItem('gstar-den')==='tat')document.documentElement.dataset.theme='toi'}catch(e){}";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        {children}
        <Toaster />
        <ErrorCatcher />
      </body>
    </html>
  );
}
