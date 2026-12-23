'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { reviewAction } from '@/actions/shop';
import { starBurst } from '@/lib/effects';
import { ActionForm, SubmitButton, TextField } from './form';
import { PhotoField } from './photo-field';

export function ReviewForm({ bookId }: { bookId: number }) {
  const [rating, setRating] = useState(0);
  return (
    <ActionForm action={reviewAction} className="panel h-fit" resetOnSuccess onSuccess={() => { setRating(0); starBurst(); }}>
      <h3 className="text-xl">Viết đánh giá</h3>
      <input type="hidden" name="bookId" value={bookId} />
      <fieldset className="my-4">
        <legend className="mb-1 text-sm font-semibold">Số sao</legend>
        <div className="flex">{[1, 2, 3, 4, 5].map(i => (
          <label key={i} className="cursor-pointer p-1 has-focus-visible:outline-3 has-focus-visible:outline-ruby">
            <input type="radio" name="rating" value={i} checked={rating === i} onChange={() => setRating(i)} className="sr-only" aria-label={`${i} sao`} />
            <Star size={34} aria-hidden className={i <= rating ? 'scale-110 fill-star text-[#c99a00] transition-transform' : 'text-ink/30 transition-transform hover:scale-110'} />
          </label>
        ))}</div>
      </fieldset>
      <TextField name="content" label="Nhận xét" maxLength={2000} placeholder="Điều bạn thích hoặc chưa thích ở cuốn sách" />
      <div className="mt-4"><PhotoField name="pictures" label="Ảnh chụp sách (không bắt buộc)" /></div>
      <SubmitButton className="btn-primary mt-4">Gửi đánh giá</SubmitButton>
    </ActionForm>
  );
}
