'use client';

import { useEffect, useState } from 'react';
import { Field } from './form';

export function ImageField({ current }: { current?: string }) {
  const [preview, setPreview] = useState<string>();
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  return (
    <div className="flex items-start gap-4 sm:col-span-6">
      {(preview ?? current) && <img src={preview ?? current} alt="Ảnh bìa" className="h-36 w-24 bg-sand object-cover" />}
      <Field name="file" label="Ảnh bìa" type="file" accept="image/png,image/jpeg,image/webp" hint="PNG, JPG hoặc WebP, tối đa 2 MB, tỉ lệ dọc 2:3" className="py-2" wrapClass="grow" onChange={e => { const file = e.target.files?.[0]; setPreview(file && URL.createObjectURL(file)); }} />
    </div>
  );
}
