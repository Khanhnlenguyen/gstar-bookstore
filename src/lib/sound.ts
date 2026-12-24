'use client';

import { useSyncExternalStore } from 'react';

/** Âm thanh phòng đọc được tạo ngay trên máy khách bằng Web Audio, không tải tệp nào */
export type Sound = 'mua' | 'lua' | 'de';
export type Levels = Record<Sound, number>;
const OFF: Levels = { mua: 0, lua: 0, de: 0 };
let levels: Levels = OFF;
let pages = true;
let context: AudioContext | null = null;
const players = new Map<Sound, { gain: GainNode; stop: () => void }>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function noise(audio: AudioContext, brown: boolean): AudioBufferSourceNode {
  const buffer = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; last = brown ? (last + 0.02 * white) / 1.02 : white; data[i] = brown ? last * 3.4 : white; }
  // Nối đầu với cuối để không nghe tiếng lách cách mỗi lần lặp
  for (let i = 0; i < 2000; i++) { const k = i / 2000; data[i] = data[i]! * k + data[data.length - 2000 + i]! * (1 - k); }
  const source = audio.createBufferSource();
  Object.assign(source, { buffer, loop: true, loopEnd: 5 - 2000 / audio.sampleRate });
  return source;
}
const filter = (audio: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) => { const f = audio.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; return f; };
/** Gọi work ở những lúc ngẫu nhiên, trả về hàm dừng */
function randomly(work: () => void, least: number, spread: number) {
  let timer = setTimeout(function run() { if (!document.hidden) work(); timer = setTimeout(run, least + Math.random() * spread); }, 100);
  return () => clearTimeout(timer);
}
function burst(audio: AudioContext, out: AudioNode, frequency: number, length: number, loud: number, type: 'noise' | 'sine') {
  const gain = audio.createGain();
  const now = audio.currentTime;
  gain.gain.setValueAtTime(loud, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  gain.connect(out);
  if (type === 'sine') { const tone = audio.createOscillator(); tone.frequency.setValueAtTime(frequency, now); tone.frequency.exponentialRampToValueAtTime(frequency * 0.6, now + length); tone.connect(gain); tone.start(now); tone.stop(now + length); return; }
  const source = noise1(audio);
  source.connect(filter(audio, 'bandpass', frequency, 2.5)).connect(gain); source.start(now, Math.random() * 2, length);
}
let shared: AudioBuffer | null = null;
function noise1(audio: AudioContext) { const s = audio.createBufferSource(); shared ??= noise(audio, false).buffer; s.buffer = shared; return s; }

const START: Record<Sound, (audio: AudioContext, out: GainNode) => () => void> = {
  mua: (audio, out) => {
    const [far, near] = [noise(audio, true), noise(audio, false)];
    const soft = audio.createGain(); soft.gain.value = 0.17;
    far.connect(filter(audio, 'lowpass', 900)).connect(out);
    near.connect(filter(audio, 'bandpass', 2600, 0.35)).connect(soft).connect(out);
    far.start(); near.start();
    const drops = randomly(() => burst(audio, out, 700 + Math.random() * 1500, 0.05, 0.05 + Math.random() * 0.06, 'sine'), 40, 260);
    return () => { far.stop(); near.stop(); drops(); };
  },
  lua: (audio, out) => {
    const base = noise(audio, true);
    base.connect(filter(audio, 'lowpass', 320)).connect(out); base.start();
    const crackle = randomly(() => burst(audio, out, 1200 + Math.random() * 3600, 0.02 + Math.random() * 0.06, 0.25 + Math.random() * 0.6, 'noise'), 60, 620);
    return () => { base.stop(); crackle(); };
  },
  de: (audio, out) => {
    const chirp = randomly(() => {
      const start = audio.currentTime + 0.02;
      const pitch = 4100 + Math.random() * 500;
      const gain = audio.createGain(); gain.gain.value = 0;
      const tone = audio.createOscillator(); tone.frequency.value = pitch; tone.connect(gain).connect(out);
      const times = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < times; i++) { const t = start + i * 0.075; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.09, t + 0.015); gain.gain.linearRampToValueAtTime(0, t + 0.05); }
      tone.start(start); tone.stop(start + times * 0.075 + 0.1);
    }, 420, 900);
    return chirp;
  },
};

/** Đặt mức to nhỏ từ 0 đến 1. Trình duyệt chỉ cho phát tiếng sau khi khách bấm, nên không tự bật lại khi tải trang. */
export function setLevel(sound: Sound, level: number) {
  levels = { ...levels, [sound]: level };
  tell();
  if (level > 0 && !context) context = new AudioContext();
  if (!context) return;
  void context.resume();
  let player = players.get(sound);
  if (level > 0 && !player) {
    const gain = context.createGain(); gain.gain.value = 0; gain.connect(context.destination);
    player = { gain, stop: START[sound](context, gain) };
    players.set(sound, player);
  }
  if (!player) return;
  player.gain.gain.setTargetAtTime(level * 0.7, context.currentTime, 0.35);
  if (level === 0) { const gone = player; players.delete(sound); setTimeout(() => { gone.stop(); gone.gain.disconnect(); }, 1600); }
}
export const quiet = () => { for (const s of Object.keys(OFF) as Sound[]) if (levels[s]) setLevel(s, 0); };
export const setPageSound = (on: boolean) => { pages = on; tell(); };
/** Tiếng giấy sột soạt khi lật trang, chỉ khi khách đang bật âm thanh phòng đọc */
export function pageSound() {
  if (!pages || !context || !Object.values(levels).some(Boolean)) return;
  const audio = context;
  const [gain, band] = [audio.createGain(), filter(audio, 'bandpass', 1500, 0.8)];
  const now = audio.currentTime;
  band.frequency.linearRampToValueAtTime(5200, now + 0.28);
  gain.gain.setValueAtTime(0.0001, now); gain.gain.linearRampToValueAtTime(0.32, now + 0.09); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
  const source = noise1(audio);
  source.connect(band).connect(gain).connect(audio.destination); source.start(now, Math.random() * 3, 0.4);
}
export const useLevels = () => useSyncExternalStore(subscribe, () => levels, () => OFF);
export const usePageSound = () => useSyncExternalStore(subscribe, () => pages, () => true);
