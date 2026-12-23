'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

export function CopyCode({ code, disabled, note = 'Dán mã ở bước thanh toán.', className = 'mt-3', label }: { code: string; /** Chữ trên nút, bỏ trống thì hiện chính mã đó */ label?: string; disabled?: boolean; note?: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (!done) return; const timer = setTimeout(() => setDone(false), 2000); return () => clearTimeout(timer); }, [done]);
  return (
    <button
      type="button" disabled={disabled} aria-label={label ?? `Sao chép mã ${code}`} className={`btn btn-small ${className} ${done ? 'bg-leaf-soft text-leaf' : 'btn-line'}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setDone(true);
          toast(`Đã sao chép${label ? '' : ` ${code}`}. ${note}`);
        } catch {
          toast(`Trình duyệt không cho sao chép. Mã là ${code}.`, 'error');
        }
      }}
    >{done ? <Check size={15} aria-hidden className="animate-nay" /> : <Copy size={15} aria-hidden />}{label ?? code}</button>
  );
}
