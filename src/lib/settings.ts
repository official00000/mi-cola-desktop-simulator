import { useEffect, useState } from 'react';

export interface Settings {
  wallpaper: string;
  wifi: boolean;
  bluetooth: boolean;
  theme: 'dark' | 'light';
  sounds: boolean;
}

export const WALLPAPERS: { id: string; name: string; css: string; light?: boolean }[] = [
  { id: 'aurora', name: 'Aurora', css: 'radial-gradient(ellipse at top left,#1e3a5f 0%,#0f172a 45%,#09090b 100%)' },
  { id: 'dusk', name: 'Dusk', css: 'radial-gradient(ellipse at bottom right,#3b1d3f 0%,#1a1030 45%,#0a0a0f 100%)' },
  { id: 'forest', name: 'Forest', css: 'radial-gradient(ellipse at top right,#123524 0%,#0d1f16 50%,#08110c 100%)' },
  { id: 'graphite', name: 'Graphite', css: 'radial-gradient(ellipse at center,#2b2b31 0%,#16161a 55%,#0a0a0c 100%)' },
  { id: 'daylight', name: 'Daylight', css: 'radial-gradient(ellipse at top left,#bfdbfe 0%,#dbeafe 45%,#eff6ff 100%)', light: true },
  { id: 'sunrise', name: 'Sunrise', css: 'radial-gradient(ellipse at bottom right,#fed7aa 0%,#fde8d7 50%,#fef3c7 100%)', light: true },
];

const KEY = 'sim-settings';
export const EVT = 'sim-settings-change';

const defaults: Settings = { wallpaper: 'aurora', wifi: true, bluetooth: true, theme: 'dark', sounds: true };

export function getSettings(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return defaults;
  }
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  const next = { ...getSettings(), [key]: value };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVT));
}

export function uploadWallpaper(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      try {
        localStorage.setItem('sim-wallpaper-image', dataUrl);
        resolve(dataUrl);
      } catch {
        reject(new Error('Image is too large to store. Try a smaller one.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

export function getCustomWallpaper(): string | null {
  return localStorage.getItem('sim-wallpaper-image');
}

export interface Shortcut {
  id: string;
  label: string;
  url: string;
}

const SHORTCUTS_KEY = 'sim-shortcuts';

export function getShortcuts(): Shortcut[] {
  try {
    return JSON.parse(localStorage.getItem(SHORTCUTS_KEY) ?? '[]') as Shortcut[];
  } catch {
    return [];
  }
}

export function saveShortcuts(list: Shortcut[]) {
  localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(EVT));
}

// Tiny synthesized sound effects — no audio files needed.
type SfxName = 'click' | 'open' | 'success' | 'error' | 'notify';

const SFX: Record<SfxName, { freqs: number[]; dur: number; type: OscillatorType; gain: number }> = {
  click: { freqs: [660], dur: 0.05, type: 'sine', gain: 0.05 },
  open: { freqs: [440, 660], dur: 0.09, type: 'sine', gain: 0.06 },
  success: { freqs: [523, 659, 784], dur: 0.12, type: 'sine', gain: 0.07 },
  error: { freqs: [220, 165], dur: 0.15, type: 'square', gain: 0.04 },
  notify: { freqs: [880, 1175], dur: 0.1, type: 'sine', gain: 0.05 },
};

let audioCtx: AudioContext | null = null;

export function playSfx(name: SfxName) {
  if (!getSettings().sounds) return;
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const s = SFX[name];
    const now = audioCtx.currentTime;
    s.freqs.forEach((f, i) => {
      const start = now + i * s.dur;
      const osc = audioCtx!.createOscillator();
      const g = audioCtx!.createGain();
      osc.type = s.type;
      osc.frequency.value = f;
      g.gain.setValueAtTime(s.gain, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + s.dur);
      osc.connect(g).connect(audioCtx!.destination);
      osc.start(start);
      osc.stop(start + s.dur);
    });
  } catch {
    /* audio unavailable — stay silent */
  }
}

export function useSettings(): Settings {
  const [s, setS] = useState(getSettings());
  useEffect(() => {
    const on = () => setS(getSettings());
    window.addEventListener(EVT, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(EVT, on);
      window.removeEventListener('storage', on);
    };
  }, []);
  return s;
}
