import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import sharp from 'sharp';
import { coverFile } from '@/lib/cover-file';
import { getDb } from '@/lib/db';
import { getBook } from '@/lib/queries';
import { toneOf } from '@/lib/tone';

export const alt = 'Bìa sách và tên sách tại G-STAR Bookstore';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const font = (subset: string, weight: 500 | 700) => readFile(path.join(process.cwd(), 'node_modules', '@fontsource', 'be-vietnam-pro', 'files', `be-vietnam-pro-${subset}-${weight}-normal.woff`)).then(data => ({ name: `BeVietnam-${subset}`, data, weight, style: 'normal' as const }));

/** Ảnh hiện ra khi khách gửi liên kết sách qua Zalo, Messenger, Facebook */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { book, category } = (await getBook(decodeURIComponent((await params).slug))) ?? notFound();
  const [file, star, fonts] = await Promise.all([
    coverFile(await getDb(), book.image), readFile(path.join(process.cwd(), 'public', 'star.png')),
    Promise.all([font('latin', 500), font('vietnamese', 500), font('latin', 700), font('vietnamese', 700)]),
  ]);
  // Bộ vẽ ảnh không đọc được webp nên đổi sang jpeg
  const cover = file && `data:image/jpeg;base64,${(await sharp(file).resize(640, 960, { fit: 'cover' }).jpeg({ quality: 86 }).toBuffer()).toString('base64')}`;
  const tone = toneOf(book.image);
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', padding: '0 84px', color: '#fff', fontFamily: 'BeVietnam-latin, BeVietnam-vietnamese', backgroundColor: '#062b27', backgroundImage: `radial-gradient(circle at 22% 45%, ${tone} 0%, #0b4f45 38%, #062b27 74%)` }}>
      <div style={{ display: 'flex', boxShadow: '26px 30px 60px rgba(0,0,0,.6)' }}><div style={{ display: 'flex', width: 26, height: 480, backgroundColor: tone, backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,.45), rgba(0,0,0,.1))', borderRadius: '4px 0 0 4px' }} />{cover && <img src={cover} width={320} height={480} alt="" style={{ borderRadius: '0 8px 8px 0' }} />}</div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, marginLeft: 72 }}>
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: '#ffd91f' }}>{category.name}</div>
        <div style={{ display: 'block', lineClamp: 4, marginTop: 14, fontSize: book.title.length > 60 ? 46 : book.title.length > 32 ? 56 : 68, lineHeight: 1.16, fontWeight: 700 }}>{book.title}</div>
        <div style={{ display: 'block', lineClamp: 2, marginTop: 20, fontSize: 30, fontWeight: 500, color: 'rgba(255,255,255,.85)' }}>{book.author}</div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 40, fontSize: 28, fontWeight: 700 }}><img src={`data:image/png;base64,${star.toString('base64')}`} height={52} alt="" style={{ marginRight: 16 }} />G-STAR Bookstore</div>
      </div>
    </div>,
    { ...size, fonts, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  );
}
