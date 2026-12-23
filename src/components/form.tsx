'use client';

import { LoaderCircle } from 'lucide-react';
import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import type { Action, ActionState } from '@/lib/action';
import { toast } from '@/lib/toast';

const Context = createContext<{ state: ActionState; pending: boolean }>({ state: {}, pending: false });

type FormProps = {
  action: Action; children: ReactNode; className?: string; confirm?: string; resetOnSuccess?: boolean;
  /** Hiện lời nhắn thành công ngay trong form thay vì thông báo nổi */
  inlineSuccess?: boolean; onSuccess?: () => void;
};

export function ActionForm({ action, children, className, confirm: question, resetOnSuccess, inlineSuccess, onSuccess }: FormProps) {
  const [result, dispatch, pending] = useActionState(action, {});
  // Lỗi của một ô biến mất ngay khi người dùng sửa ô đó
  const [fixed, setFixed] = useState<number>();
  const state: ActionState = result.field && fixed === result.stamp ? {} : result;
  const form = useRef<HTMLFormElement>(null);
  const done = useRef(onSuccess);
  useEffect(() => { done.current = onSuccess; });

  useEffect(() => {
    if (!result.stamp) return;
    if (result.error) {
      if (result.field) form.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(result.field)}"], [name="${CSS.escape(result.field)}"]:not([type="hidden"], [hidden])`)?.focus();
      return;
    }
    if (result.ok && !inlineSuccess) toast(result.ok);
    if (resetOnSuccess) form.current?.reset();
    done.current?.();
  }, [result, inlineSuccess, resetOnSuccess]);

  return (
    <Context.Provider value={{ state, pending }}>
      <form
        ref={form} className={className} noValidate
        onInput={event => { if (result.field && [(event.target as HTMLElement).dataset.field, (event.target as HTMLInputElement).name].includes(result.field)) setFixed(result.stamp); }}
        onSubmit={event => {
          // Tự gửi thay vì để React xử lý, vì React xóa trắng các ô sau khi gửi kể cả khi có lỗi
          event.preventDefault();
          if (pending || (question && !window.confirm(question))) return;
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          startTransition(() => dispatch(data));
        }}
      >
        {children}
        <FormMessage inlineSuccess={inlineSuccess} />
      </form>
    </Context.Provider>
  );
}

function FormMessage({ inlineSuccess }: { inlineSuccess?: boolean }) {
  const { state, pending } = useContext(Context);
  if (pending) return null;
  if (state.error && !state.field) return <p role="alert" className="mt-3 rounded-xl bg-ruby-soft px-3 py-2 text-sm text-ruby-deep">{state.error}</p>;
  if (inlineSuccess && state.ok) return <p role="status" className="mt-3 rounded-xl bg-leaf-soft px-3 py-2 text-sm text-leaf">{state.ok}</p>;
  return null;
}

export function SubmitButton({ children, className = 'btn-primary', ...props }: ComponentProps<'button'>) {
  const { pending } = useContext(Context);
  return (
    <button type="submit" className={`btn ${className}`} {...props} disabled={pending || props.disabled} aria-busy={pending}>
      {pending && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function useField(name: string) {
  const { state } = useContext(Context);
  const id = useId();
  const error = state.field === name ? state.error : undefined;
  return { id, error, props: { id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-loi` : undefined } as const };
}

function Shell({ id, label, hint, error, children, className }: { id: string; label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-loi`} role="alert" className="mt-1 text-sm font-medium text-ruby">{error}</p>}
    </div>
  );
}

type Extra = { label: string; name: string; hint?: string; wrapClass?: string };

export function Field({ label, hint, name, wrapClass, className = '', ...props }: ComponentProps<'input'> & Extra) {
  const field = useField(name);
  return <Shell id={field.id} label={label} hint={hint} error={field.error} className={wrapClass}><input className={`input ${className}`} {...props} {...field.props} /></Shell>;
}

export function TextField({ label, hint, name, wrapClass, ...props }: ComponentProps<'textarea'> & Extra) {
  const field = useField(name);
  return <Shell id={field.id} label={label} hint={hint} error={field.error} className={wrapClass}><textarea className="input" rows={5} {...props} {...field.props} /></Shell>;
}

export function SelectField({ label, hint, name, wrapClass, children, ...props }: ComponentProps<'select'> & Extra) {
  const field = useField(name);
  return <Shell id={field.id} label={label} hint={hint} error={field.error} className={wrapClass}><select className="input" {...props} {...field.props}>{children}</select></Shell>;
}
