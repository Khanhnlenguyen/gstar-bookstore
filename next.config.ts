import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV === 'development';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://img.vietqr.io",
  "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  images: { unoptimized: true },
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'nodemailer'],
  // PGlite chỉ dùng khi chạy trên máy cá nhân, không cần đưa lên Vercel
  outputFileTracingExcludes: process.env.VERCEL ? { '/*': ['node_modules/@electric-sql/**'] } : {},
  // Hai chỗ này đọc ảnh bìa và phông chữ từ ổ đĩa lúc chạy, nên phải đóng gói kèm
  outputFileTracingIncludes: { '/api/doan-sach': ['./public/sach/**'], '/sach/[slug]/opengraph-image': ['./public/sach/**', './public/star.png', './node_modules/@fontsource/be-vietnam-pro/files/*-{latin,vietnamese}-{500,700}-normal.woff'] },
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      { source: '/sach/:file*.webp', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};

export default config;
