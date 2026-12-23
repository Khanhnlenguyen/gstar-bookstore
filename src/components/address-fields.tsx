'use client';

import { Check, ChevronDown, MapPin } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PROVINCES } from '@/lib/provinces';
import { fold } from '@/lib/text';
import { Field, SelectField, useField } from './form';

const loaded = new Map<string, Promise<string[]>>();
function wardsOf(province: string): Promise<string[]> {
  const old = loaded.get(province);
  if (old) return old;
  const list = fetch(`/api/phuong?tinh=${encodeURIComponent(province)}`).then(r => r.ok ? r.json() as Promise<string[]> : Promise.reject(new Error('Không tải được')));
  loaded.set(province, list);
  list.catch(() => loaded.delete(province));
  return list;
}

type Place = { province: string; ward: string };
/** Số nhà, tỉnh rồi đến phường. Phường chọn từ danh sách sau sắp xếp năm 2025, gõ không dấu cũng tìm được. */
export function AddressFields({ street, ward: savedWard, province: savedProvince, onPlace }: { street?: string; ward?: string; province?: string; onPlace?: (place: Place) => void }) {
  const [province, setProvince] = useState(savedProvince ?? '');
  const [wards, setWards] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [ward, setWard] = useState('');
  const tell = useRef(onPlace);
  useEffect(() => { tell.current = onPlace; });

  useEffect(() => {
    if (!province) return;
    let alive = true;
    wardsOf(province).then(list => {
      if (!alive) return;
      setWards(list);
      setFailed(false);
      setWard(old => list.includes(old) ? old : province === savedProvince && savedWard && list.includes(savedWard) ? savedWard : '');
    }).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [province, savedProvince, savedWard]);
  useEffect(() => { tell.current?.({ province, ward }); }, [province, ward]);

  const outdated = savedWard && wards && province === savedProvince && !ward;
  return (
    <>
      <Field name="street" label="Số nhà, tên đường" defaultValue={street} autoComplete="address-line1" wrapClass="sm:col-span-2" maxLength={150} />
      <SelectField name="province" label="Tỉnh, thành phố" value={province} onChange={e => { if (e.target.value === province) return; setWards(null); setWard(''); setProvince(e.target.value); }} autoComplete="address-level1"><option value="" disabled>Chọn tỉnh, thành phố</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</SelectField>
      <WardPicker key={province} wards={wards} value={ward} onPick={setWard} disabled={!province}
        hint={failed ? 'Chưa tải được danh sách phường. Hãy kiểm tra kết nối mạng rồi chọn lại tỉnh.' : outdated ? `“${savedWard}” không còn trong danh sách đơn vị hành chính mới. Hãy chọn lại.` : !province ? 'Chọn tỉnh trước' : undefined} />
    </>
  );
}

function WardPicker({ wards, value, onPick, disabled, hint }: { wards: string[] | null; value: string; onPick: (ward: string) => void; disabled: boolean; hint?: string }) {
  const field = useField('ward');
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const found = useMemo(() => {
    const q = fold(text ?? '');
    const all = wards ?? [];
    if (!q) return all;
    // Tên bắt đầu bằng chữ đang gõ được xếp lên trước
    const bare = (w: string) => fold(w).replace(/^(phuong|xa|dac khu) /, '');
    return all.filter(w => fold(w).includes(q)).sort((a, b) => Number(bare(b).startsWith(q)) - Number(bare(a).startsWith(q)));
  }, [wards, text]);
  useEffect(() => { if (open) list.current?.children[at]?.scrollIntoView({ block: 'nearest' }); }, [at, open]);
  const pick = (ward: string) => { onPick(ward); setText(null); setOpen(false); };

  return (
    <div className="relative">
      <label htmlFor={field.id} className="mb-1.5 block text-sm font-semibold">Phường, xã</label>
      <input type="hidden" name="ward" value={value} />
      <div className="relative">
        <input
          {...field.props} name="ward-tim" data-field="ward" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && found[at] ? `${listId}-${at}` : undefined}
          className="input pr-11" autoComplete="off" spellCheck={false} disabled={disabled} placeholder={disabled ? '' : wards ? 'Gõ để tìm, ví dụ: ben nghe' : 'Đang tải danh sách'} value={text ?? value}
          onFocus={e => { setOpen(true); setAt(Math.max(0, found.indexOf(value))); e.target.select(); }}
          onBlur={() => { setOpen(false); setText(null); }}
          onChange={e => { setText(e.target.value); setOpen(true); setAt(0); if (value) onPick(''); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setAt(i => Math.max(0, Math.min(found.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))); }
            else if (e.key === 'Enter' && open && found[at]) { e.preventDefault(); pick(found[at]!); }
            else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); }
          }}
        />
        {value ? <Check size={19} aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-leaf" /> : <ChevronDown size={19} aria-hidden className={`pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />}
      </div>
      <ul ref={list} id={listId} role="listbox" aria-label="Phường, xã" hidden={!open || !wards} className="animate-hien-len absolute inset-x-0 z-20 mt-1 max-h-64 overflow-auto rounded-2xl border border-line bg-card p-1.5 shadow-2xl">
        {found.slice(0, 220).map((w, i) => (
          <li key={w} id={`${listId}-${i}`} role="option" aria-selected={w === value} onPointerDown={e => e.preventDefault()} onClick={() => pick(w)} onPointerEnter={() => setAt(i)}
            className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm ${i === at ? 'bg-mist' : ''}`}><MapPin size={15} aria-hidden className={i === at ? 'text-ruby' : 'text-ink-soft'} />{w}</li>
        ))}
        {!found.length && <li role="presentation" className="px-3 py-4 text-sm text-ink-soft">Không có phường, xã nào khớp trong tỉnh này.</li>}
      </ul>
      {hint && !field.error && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
      {field.error && <p id={`${field.id}-loi`} role="alert" className="mt-1 text-sm font-medium text-ruby">{field.error}</p>}
    </div>
  );
}
