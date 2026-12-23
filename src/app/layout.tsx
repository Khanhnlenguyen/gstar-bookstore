import type { Metadata, Viewport } from 'next';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource-variable/bricolage-grotesque';
import './globals.css';
import { Toaster } from '@/components/toaster';
import { siteUrl } from '@/lib/env';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'G-STAR Bookstore - Nhà sách trực tuyến', template: '%s | G-STAR Bookstore' },
  description: 'Mua sách văn học Việt Nam, văn học nước ngoài, manga và comic trực tuyến. Giao hàng toàn quốc.',
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'G-STAR Bookstore' },
};
export const viewport: Viewport = { themeColor: '#ffdf1b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
