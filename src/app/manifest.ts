import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'G-STAR Bookstore', short_name: 'G-STAR', description: 'Nhà sách trực tuyến với văn học và manga Việt ngữ', lang: 'vi', id: '/', start_url: '/', scope: '/', categories: ['books', 'shopping'], display: 'standalone', background_color: '#062b27', theme_color: '#062b27',
    shortcuts: [{ name: 'Đoán sách hôm nay', url: '/doan-sach' }, { name: 'Kệ sách của tôi', url: '/tai-khoan/ke-sach' }, { name: 'Flash sale', url: '/flash-sale' }],
    icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-che.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  };
}
