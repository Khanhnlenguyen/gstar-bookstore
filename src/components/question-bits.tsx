'use client';

import { MessageCircleQuestion } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { askQuestionAction } from '@/actions/shop';
import { formatDate } from '@/lib/text';
import { ActionForm, SubmitButton, TextField } from './form';

type Question = { id: number; content: string; answer: string | null; answeredBy: string | null; createdAt: Date; answeredAt: Date | null; name: string };

/** Hỏi đáp dưới sách: câu hỏi bên trái, nhà sách trả lời bên phải như một cuộc trò chuyện */
export function Questions({ bookId, slug, list, signedIn }: { bookId: number; slug: string; list: Question[]; signedIn: boolean }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 4);
  return (
    <section id="hoi-dap" className="mt-20 scroll-mt-24">
      <h2 className="text-3xl sm:text-4xl">Hỏi đáp về sách</h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
        <div>
          {!list.length && <p className="text-ink-soft">Chưa có câu hỏi nào. Bạn có thể hỏi về nội dung, bản dịch, khổ sách hay độ tuổi phù hợp.</p>}
          <ul className="space-y-7">{shown.map(q => (
            <li key={q.id} className="animate-hien-len space-y-3">
              <div className="mr-8 w-fit rounded-3xl rounded-tl-md bg-mist px-5 py-3.5 sm:mr-20"><p className="text-sm text-ink-soft">{q.name}, {formatDate(q.createdAt)}</p><p className="mt-0.5 break-words whitespace-pre-line">{q.content}</p></div>
              {q.answer ? <div className="ml-auto w-fit max-w-[calc(100%-2rem)] rounded-3xl rounded-tr-md bg-emerald px-5 py-3.5 text-white sm:max-w-[calc(100%-5rem)]"><p className="flex items-center gap-1.5 text-sm text-star"><img src="/star.png" alt="" className="h-4" />Nhà sách, {q.answeredAt && formatDate(q.answeredAt)}</p><p className="mt-0.5 break-words whitespace-pre-line">{q.answer}</p></div>
                : <p className="text-right text-sm text-ink-soft">Nhà sách sẽ sớm trả lời</p>}
            </li>
          ))}</ul>
          {list.length > 4 && !all && <button type="button" className="btn btn-line mt-6" onClick={() => setAll(true)}>Xem thêm {list.length - 4} câu hỏi</button>}
        </div>
        {signedIn ? (
          <ActionForm action={askQuestionAction} className="panel h-fit" resetOnSuccess>
            <h3 className="flex items-center gap-2 text-xl"><MessageCircleQuestion aria-hidden className="text-emerald dark:text-star" />Đặt câu hỏi</h3>
            <input type="hidden" name="bookId" value={bookId} />
            <div className="mt-4"><TextField name="content" label="Câu hỏi của bạn" rows={3} maxLength={500} hint="Tên bạn hiện cùng câu hỏi." /></div>
            <SubmitButton className="btn-primary mt-4">Gửi câu hỏi</SubmitButton>
          </ActionForm>
        ) : <p className="h-fit rounded-2xl bg-mist p-5 text-sm"><Link href={`/dang-nhap?tiep=/sach/${slug}`} className="link">Đăng nhập</Link> để đặt câu hỏi. Nhà sách trả lời xong bạn sẽ nhận được thông báo.</p>}
      </div>
    </section>
  );
}
