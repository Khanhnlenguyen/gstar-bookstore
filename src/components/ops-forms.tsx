'use client';

import { Download, FileSpreadsheet, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { countStockAction, importBooksAction, readReceiptFile, saveBundleAction, savePreviewAction, saveReceiptAction, saveStaffAction, saveSupplierAction } from '@/actions/ops';
import type { BookOption, StockOption } from '@/lib/admin-queries';
import type { Bundle, Supplier } from '@/lib/db/schema';
import type { ImportRow } from '@/lib/import';
import { PERMISSION_KEYS, PERMISSIONS } from '@/lib/permissions';
import { fold, money } from '@/lib/text';
import { smallCover } from '@/lib/cover';
import { toast } from '@/lib/toast';
import { BookPicker } from './book-picker';
import { ActionForm, Field, SelectField, SubmitButton, TextField } from './form';
import { PhotoField } from './photo-field';

export function BundleForm({ bundle: b, options }: { bundle?: Bundle & { bookIds: number[] }; options: BookOption[] }) {
  return (
    <ActionForm action={saveBundleAction} className="grid gap-5">
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_9rem_8rem]"><Field name="name" label="Tên combo" defaultValue={b?.name} maxLength={80} /><Field name="percent" label="Giảm (%)" type="number" min={1} max={50} defaultValue={b?.percent ?? 10} /><Field name="position" label="Thứ tự" type="number" min={0} defaultValue={b?.position ?? 0} /></div>
      <TextField name="description" label="Mô tả" rows={2} defaultValue={b?.description} maxLength={300} />
      <BookPicker options={options} defaultValue={b?.bookIds} label="Sách trong combo, từ 2 đến 12 cuốn" />
      <div className="flex flex-wrap items-center gap-5"><SubmitButton>{b ? 'Lưu combo' : 'Tạo combo'}</SubmitButton><label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} className="size-5 accent-emerald dark:accent-star" />Đang bán</label></div>
    </ActionForm>
  );
}

export function SupplierForm({ supplier: s }: { supplier?: Supplier }) {
  return (
    <ActionForm action={saveSupplierAction} className="grid gap-4 sm:grid-cols-2" resetOnSuccess={!s}>
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field name="name" label="Tên nhà cung cấp" defaultValue={s?.name} maxLength={120} wrapClass="sm:col-span-2" /><Field name="phone" label="Điện thoại (không bắt buộc)" type="tel" defaultValue={s?.phone} /><Field name="email" label="Email (không bắt buộc)" type="email" defaultValue={s?.email} />
      <Field name="note" label="Ghi chú" defaultValue={s?.note} maxLength={300} wrapClass="sm:col-span-2" /><div><SubmitButton>{s ? 'Lưu' : 'Thêm nhà cung cấp'}</SubmitButton></div>
    </ActionForm>
  );
}

export function CountForm({ bookId, stock }: { bookId: number; stock: number }) {
  const [value, setValue] = useState(String(stock));
  const gap = Number(value) - stock;
  return (
    <ActionForm action={countStockAction} className="grid gap-4" key={stock}>
      <input type="hidden" name="bookId" value={bookId} />
      <Field name="counted" label="Số cuốn đếm được trong kho" type="number" min={0} value={value} onChange={e => setValue(e.target.value)} hint={value !== '' && gap ? `Chênh lệch ${gap > 0 ? '+' : ''}${gap} cuốn` : 'Khớp với hệ thống'} />
      <Field name="reason" label="Lý do" defaultValue="Kiểm kho định kỳ" maxLength={120} />
      <SubmitButton className="btn-dark w-fit">Ghi nhận</SubmitButton>
    </ActionForm>
  );
}

type Line = { key: number; bookId: number; quantity: string; cost: string };
let serial = 0;
export function ReceiptForm({ options, suppliers, start }: { options: StockOption[]; suppliers: { id: number; name: string }[]; start?: number }) {
  const line = (book: StockOption, quantity = 10, cost = book.cost || Math.round(book.price * .65 / 1000) * 1000): Line => ({ key: ++serial, bookId: book.id, quantity: String(quantity), cost: String(cost) });
  const [lines, setLines] = useState<Line[]>(() => { const book = options.find(o => o.id === start); return book ? [{ key: 0, bookId: book.id, quantity: '10', cost: String(book.cost || Math.round(book.price * .65 / 1000) * 1000) }] : []; });
  const [q, setQ] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [reading, read] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const matches = q.trim() ? options.filter(o => !lines.some(l => l.bookId === o.id) && fold(o.title).includes(fold(q))).slice(0, 7) : [];
  const add = (book: StockOption) => { setLines(old => [...old, line(book)]); setQ(''); };
  const edit = (key: number, change: Partial<Line>) => setLines(old => old.map(l => l.key === key ? { ...l, ...change } : l));
  const total = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.cost) || 0), 0);
  const load = (chosen: File) => read(async () => {
    const form = new FormData();
    form.set('file', chosen);
    const result = await readReceiptFile(form).catch(() => ({ error: 'Chưa đọc được tệp. Vui lòng thử lại.' } as Awaited<ReturnType<typeof readReceiptFile>>));
    if (result.error) return toast(result.error, 'error');
    setProblems(result.problems ?? []);
    setLines(old => [...old.filter(l => !result.lines!.some(n => n.bookId === l.bookId)), ...result.lines!.flatMap(n => { const book = options.find(o => o.id === n.bookId); return book ? [line(book, n.quantity, n.cost)] : []; })]);
    toast(`Đã đọc ${result.lines!.length} dòng từ tệp.`);
  });
  return (
    <ActionForm action={saveReceiptAction} className="space-y-6">
      <section className="panel grid gap-5 sm:grid-cols-2"><SelectField name="supplierId" label="Nhà cung cấp" defaultValue=""><option value="">Không ghi</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</SelectField><Field name="note" label="Ghi chú" maxLength={300} placeholder="Ví dụ: số hóa đơn" /></section>
      <section className="panel">
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-64 grow"><label htmlFor="tim-sach-nhap" className="mb-1.5 block text-sm font-semibold">Thêm sách vào phiếu</label><input id="tim-sach-nhap" type="search" className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Gõ tên sách" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (matches[0]) add(matches[0]); } }} />
            {matches.length > 0 && <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">{matches.map(m => <li key={m.id}><button type="button" onClick={() => add(m)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-mist"><img src={smallCover(m.image)} alt="" className="h-10 w-7 rounded-sm object-cover" /><span className="grow">{m.title}</span><span className="text-ink-soft">Còn {m.stock}</span></button></li>)}</ul>}</div>
          <input ref={file} type="file" accept=".xlsx,.csv" hidden onChange={e => { const chosen = e.target.files?.[0]; e.target.value = ''; if (chosen) load(chosen); }} />
          <button type="button" className="btn btn-line" disabled={reading} onClick={() => file.current?.click()}>{reading ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : <FileSpreadsheet size={18} aria-hidden />}Điền từ Excel</button>
          <a href="/api/admin/mau?loai=phieu" download className="btn text-sm hover:text-ruby"><Download size={17} aria-hidden />Tệp mẫu</a>
        </div>
        {problems.length > 0 && <div role="alert" className="mt-4 rounded-xl bg-ruby-soft px-4 py-3 text-sm text-ruby-deep"><b>{problems.length} dòng không đọc được</b><ul className="mt-1 max-h-40 list-disc overflow-auto pl-5">{problems.map(p => <li key={p}>{p}</li>)}</ul></div>}
        {lines.length ? <div className="relative mt-5 overflow-x-auto"><table className="table-admin"><thead><tr><th>Sách</th><th>Số lượng</th><th>Giá nhập (₫)</th><th className="text-right">Thành tiền</th><th><span className="sr-only">Bỏ dòng</span></th></tr></thead>
          <tbody>{lines.map(l => { const book = options.find(o => o.id === l.bookId)!; return (
            <tr key={l.key} className="animate-hien-len"><td className="min-w-52"><input type="hidden" name="bookId" value={l.bookId} /><span className="flex items-center gap-3"><img src={book.image} alt="" className="h-12 w-8 rounded-sm object-cover" /><span>{book.title}<span className="block text-ink-soft">Đang có {book.stock}</span></span></span></td>
              <td><input name="quantity" type="number" min={1} value={l.quantity} onChange={e => edit(l.key, { quantity: e.target.value })} aria-label={`Số lượng ${book.title}`} className="input w-24" /></td><td><input name="cost" type="number" min={0} value={l.cost} onChange={e => edit(l.key, { cost: e.target.value })} aria-label={`Giá nhập ${book.title}`} className="input w-32" /></td>
              <td className="text-right whitespace-nowrap tabular-nums">{money((Number(l.quantity) || 0) * (Number(l.cost) || 0))}</td><td><button type="button" className="btn-icon hover:bg-mist hover:text-ruby" aria-label={`Bỏ ${book.title}`} onClick={() => setLines(old => old.filter(x => x.key !== l.key))}><Trash2 size={18} /></button></td></tr>); })}</tbody></table></div>
          : <p className="mt-6 text-ink-soft">Phiếu chưa có sách nào.</p>}
        <p className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5"><span>Tổng tiền hàng <b className="ml-2 font-display text-2xl tabular-nums">{money(total)}</b></span><SubmitButton disabled={!lines.length}><Plus size={18} aria-hidden />Nhập vào kho</SubmitButton></p>
      </section>
    </ActionForm>
  );
}

const STATUS = { new: ['Tạo mới', 'bg-leaf-soft text-leaf'], update: ['Cập nhật', 'bg-star-soft'], error: ['Bỏ qua', 'bg-ruby-soft text-ruby-deep'] } as const;
export function ImportForm() {
  const [file, setFile] = useState<File>();
  const [result, setResult] = useState<{ rows: ImportRow[]; saved: boolean }>();
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const send = (chosen: File, save: boolean) => start(async () => {
    const form = new FormData();
    form.set('file', chosen);
    if (save) form.set('save', '1');
    const reply = await importBooksAction(form).catch(() => ({ error: 'Chưa gửi được tệp. Vui lòng thử lại.' } as Awaited<ReturnType<typeof importBooksAction>>));
    setError(reply.error ?? '');
    setResult(reply.rows ? { rows: reply.rows, saved: Boolean(reply.saved) } : undefined);
    if (reply.saved) toast('Đã nhập sách vào kho.');
  });
  const n = (status: ImportRow['status']) => result?.rows.filter(r => r.status === status).length ?? 0;
  return (
    <div className="space-y-6">
      <section className="panel max-w-3xl">
        <label className="grid cursor-pointer place-items-center gap-2 rounded-2xl border-2 border-dashed border-ink/25 px-6 py-12 text-center transition-colors hover:border-emerald hover:bg-mist has-focus-visible:outline-3 has-focus-visible:outline-star">
          {busy ? <LoaderCircle size={34} aria-hidden className="animate-spin text-ink-soft" /> : <FileSpreadsheet size={34} aria-hidden className="text-emerald dark:text-star" />}<b>{file ? file.name : 'Chọn tệp Excel hoặc CSV'}</b><span className="text-sm text-ink-soft">Tối đa 2.000 dòng, 2 MB. Bạn được xem trước, chưa có gì thay đổi.</span>
          <input type="file" accept=".xlsx,.csv" className="sr-only" disabled={busy} onChange={e => { const chosen = e.target.files?.[0]; e.target.value = ''; if (chosen) { setFile(chosen); send(chosen, false); } }} />
        </label>
        <a href="/api/admin/mau" download className="link mt-4 inline-flex items-center gap-2"><Download size={17} aria-hidden />Tải tệp mẫu</a>
        {error && <p role="alert" className="mt-4 rounded-xl bg-ruby-soft px-4 py-3 text-ruby-deep">{error}</p>}
      </section>
      {result && (
        <section className="panel animate-hien-len" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl">{result.saved ? 'Đã nhập xong' : 'Xem trước'}: {n('new')} sách mới, {n('update')} cập nhật, {n('error')} bỏ qua</h2>
            {!result.saved && file && n('new') + n('update') > 0 && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => send(file, true)}>Nhập {n('new') + n('update')} dòng</button>}</div>
          <div className="relative mt-4 max-h-[32rem] overflow-auto"><table className="table-admin"><thead><tr><th>Dòng</th><th>Tên sách</th><th>Kết quả</th><th>Chi tiết</th></tr></thead><tbody>{result.rows.map(r => <tr key={r.row}><td className="tabular-nums">{r.row}</td><td>{r.title}</td><td><span className={`rounded-full px-3 py-0.5 text-sm font-semibold whitespace-nowrap ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span></td><td>{r.note}</td></tr>)}</tbody></table></div>
        </section>
      )}
    </div>
  );
}

export function PreviewForm({ bookId, text, images }: { bookId: number; text: string; images: string[] }) {
  return (
    <ActionForm action={savePreviewAction} className="grid gap-5">
      <input type="hidden" name="bookId" value={bookId} />
      <TextField name="text" label="Trang chữ" rows={12} defaultValue={text} hint="Mỗi trang tối đa 1.400 ký tự. Gõ --- trên một dòng riêng để sang trang. “# ” đầu dòng là tên chương, “> ” là ghi chú." />
      {images.length > 0 && <div><p className="mb-2 text-sm font-semibold">Ảnh trang in đang có</p><p className="flex flex-wrap gap-2">{images.map((src, i) => <img key={src} src={src} alt={`Trang ảnh ${i + 1}`} loading="lazy" className="h-28 rounded-lg" />)}</p><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" name="keepImages" defaultChecked className="size-4 accent-emerald dark:accent-star" />Giữ các ảnh này</label></div>}
      <PhotoField name="pictures" label="Thêm ảnh chụp trang in" max={12} hint="Chỉ dùng trang mà nhà xuất bản cho phép đọc thử." />
      <SubmitButton className="btn-dark w-fit">Lưu phần đọc thử</SubmitButton>
    </ActionForm>
  );
}

export function StaffForm({ staff }: { staff?: { id: number; name: string; permissions: string[] } }) {
  return (
    <ActionForm action={saveStaffAction} className="grid gap-5" resetOnSuccess={!staff}>
      {staff ? <input type="hidden" name="id" value={staff.id} /> : <div className="grid gap-4 sm:grid-cols-3"><Field name="name" label="Họ tên" maxLength={80} autoComplete="off" /><Field name="email" label="Email đăng nhập" type="email" autoComplete="off" /><Field name="password" label="Mật khẩu tạm" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có cả chữ và số" /></div>}
      <fieldset><legend className="mb-2 text-sm font-semibold">Phần việc được giao</legend><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{PERMISSION_KEYS.map(k => <label key={k} className="flex cursor-pointer gap-3 rounded-2xl border border-line p-3.5 transition-colors has-checked:border-emerald has-checked:bg-emerald/8 dark:has-checked:border-star dark:has-checked:bg-star/10"><input type="checkbox" name="permissions" value={k} defaultChecked={staff?.permissions.includes(k)} className="mt-0.5 size-5 accent-emerald dark:accent-star" /><span><b>{PERMISSIONS[k][0]}</b><span className="block text-sm text-ink-soft">{PERMISSIONS[k][1]}</span></span></label>)}</div></fieldset>
      <SubmitButton className="btn-primary w-fit">{staff ? 'Lưu quyền' : 'Tạo tài khoản nhân viên'}</SubmitButton>
    </ActionForm>
  );
}

export function BackupForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form className="grid max-w-md gap-4" onSubmit={async e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const password = String(form.get('password'));
      setError('');
      if (password !== form.get('again')) return setError('Hai mật khẩu chưa giống nhau.');
      setBusy(true);
      try {
        const reply = await fetch('/api/admin/sao-luu', { method: 'POST', body: JSON.stringify({ password }) });
        if (!reply.ok) throw new Error(((await reply.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Chưa tạo được bản sao lưu.');
        const url = URL.createObjectURL(await reply.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = reply.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'gstar.saoluu';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        toast('Đã tạo bản sao lưu.');
      } catch (cause) { setError(cause instanceof Error ? cause.message : 'Chưa tạo được bản sao lưu.'); }
      setBusy(false);
    }}>
      <label className="text-sm font-semibold">Mật khẩu mở tệp<input name="password" type="password" autoComplete="new-password" minLength={12} required className="input mt-1.5 font-normal" /></label>
      <label className="text-sm font-semibold">Nhập lại mật khẩu<input name="again" type="password" autoComplete="new-password" minLength={12} required className="input mt-1.5 font-normal" /></label>
      <p className="text-sm text-ink-soft">Ít nhất 12 ký tự. Quên mật khẩu này thì không mở lại được tệp.</p>
      {error && <p role="alert" className="rounded-xl bg-ruby-soft px-4 py-3 text-sm text-ruby-deep">{error}</p>}
      <button className="btn btn-primary w-fit" disabled={busy}>{busy ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : <Download size={18} aria-hidden />}Tải bản sao lưu</button>
    </form>
  );
}
