'use client';

import { Copy } from 'lucide-react';
import { toast } from '@/lib/toast';

export function CopyCode({ code, disabled }: { code: string; disabled?: boolean }) {
  return (
    <button
      type="button" disabled={disabled} aria-label={`Sao chép mã ${code}`} className="btn btn-small btn-line mt-3"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          toast(`Đã sao chép ${code}. Dán mã ở bước thanh toán.`);
        } catch {
          toast(`Trình duyệt không cho sao chép. Mã là ${code}.`, 'error');
        }
      }}
    ><Copy size={15} aria-hidden />{code}</button>
  );
}
