import { LogIn } from 'lucide-react';
import { googleConfig } from '@/lib/env';

/** Chỉ hiện khi quản trị viên đã khai báo mã của Google. Dùng thẻ a vì đây là đường dẫn API, không phải trang. */
export function GoogleButton({ next }: { next: string }) {
  if (!googleConfig()) return null;
  return (
    <>
      <a href={`/api/google/start${next ? `?tiep=${encodeURIComponent(next)}` : ''}`} className="btn btn-line w-full"><LogIn size={18} aria-hidden />Tiếp tục với Google</a>
      <p className="my-5 flex items-center gap-3 text-sm text-ink-soft before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">hoặc dùng email</p>
    </>
  );
}
