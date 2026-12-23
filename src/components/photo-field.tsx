'use client';

import { ImagePlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { useField } from './form';

const LONG_SIDE = 1280;

/** Thu nhỏ và nén ảnh ngay trên máy khách, vì ảnh chụp điện thoại thường nặng 3 đến 8 MB. Vẽ lại cũng bỏ luôn vị trí chụp ẩn trong ảnh. */
async function shrink(file: File): Promise<File> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONG_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size < 700 * 1024) return new File([blob], 'anh.jpg', { type: 'image/jpeg' });
  }
  throw new Error('Ảnh quá lớn');
}

export function PhotoField({ name, label, hint, max = 4 }: { name: string; label: string; hint?: string; max?: number }) {
  const field = useField(name);
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const real = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);
  // Ô chọn tệp thật luôn giữ đúng các ảnh đang hiện, nên biểu mẫu gửi đi như bình thường
  useEffect(() => {
    if (!real.current) return;
    const data = new DataTransfer();
    photos.forEach(p => data.items.add(p.file));
    real.current.files = data.files;
  }, [photos]);
  useEffect(() => {
    const form = real.current?.form;
    const clear = () => setPhotos([]);
    form?.addEventListener('reset', clear);
    return () => form?.removeEventListener('reset', clear);
  }, []);

  async function add(files: FileList | null) {
    const chosen = [...files ?? []].slice(0, max - photos.length);
    if (!chosen.length) return;
    setBusy(true);
    const ready = await Promise.all(chosen.map(f => shrink(f).catch(() => null)));
    setBusy(false);
    if (ready.includes(null)) toast('Có ảnh không đọc được. Hãy dùng ảnh PNG, JPG hoặc WebP.', 'error');
    setPhotos(old => [...old, ...ready.flatMap(file => { if (!file) return []; const url = URL.createObjectURL(file); urls.current.push(url); return [{ file, url }]; })].slice(0, max));
  }

  return (
    <div>
      <p id={`${field.id}-ten`} className="mb-1.5 text-sm font-semibold">{label}</p>
      <input ref={real} type="file" name={name} multiple hidden tabIndex={-1} aria-hidden />
      <ul className="flex flex-wrap gap-3" aria-labelledby={`${field.id}-ten`}>
        {photos.map((p, i) => (
          <li key={p.url} className="animate-hien-len relative"><img src={p.url} alt={`Ảnh ${i + 1}`} className="size-20 rounded-xl object-cover" />
            <button type="button" aria-label={`Bỏ ảnh ${i + 1}`} onClick={() => setPhotos(old => old.filter(x => x.url !== p.url))} className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-night text-white shadow-lg hover:bg-ruby"><X size={15} /></button></li>
        ))}
        {photos.length < max && (
          <li><label className={`grid size-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed transition-colors hover:border-emerald hover:bg-mist has-focus-visible:outline-3 has-focus-visible:outline-star dark:hover:border-star ${field.error ? 'border-ruby' : 'border-ink/25'} ${busy ? 'animate-pulse' : ''}`}>
            <ImagePlus size={24} aria-hidden className="text-ink-soft" /><span className="sr-only">{busy ? 'Đang xử lý ảnh' : `Thêm ảnh, còn ${max - photos.length} ảnh`}</span>
            <input {...field.props} name={`${name}-chon`} data-field={name} type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={e => { void add(e.target.files); e.target.value = ''; }} />
          </label></li>
        )}
      </ul>
      {hint && !field.error && <p className="mt-2 text-sm text-ink-soft">{hint}</p>}
      {field.error && <p id={`${field.id}-loi`} role="alert" className="mt-2 text-sm font-medium text-ruby">{field.error}</p>}
    </div>
  );
}
