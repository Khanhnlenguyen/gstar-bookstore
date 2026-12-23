export type Toast = { id: number; text: string; tone: 'ok' | 'error'; link?: { href: string; label: string } };

export function toast(text: string, tone: Toast['tone'] = 'ok', link?: Toast['link']) {
  window.dispatchEvent(new CustomEvent<Toast>('gstar-toast', { detail: { id: Date.now(), text, tone, link } }));
}
