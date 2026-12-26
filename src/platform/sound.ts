/** In-app alarm tones. The native alarm plays its own looping sound on the lock screen. */
export const SOUNDS = [
  { id: 'chime', name: 'Chime' },
  { id: 'bell', name: 'Bell' },
  { id: 'marimba', name: 'Marimba' },
  { id: 'alarm', name: 'Alarm clock' },
  { id: 'drop', name: 'Water drop' },
];

const GAP: Record<string, number> = { chime: 1700, bell: 2100, marimba: 1500, alarm: 1400, drop: 900 };

let ctx: AudioContext | null = null;
let timer: number | null = null;
let cut: number | null = null;

function play(id: string, vol: number) {
  try {
    ctx = ctx ?? new (window.AudioContext || (window as never as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { return; }
  const ac = ctx, t = ac.currentTime;
  const note = (f: number, start: number, dur: number, type: OscillatorType = 'sine', peak = 0.3) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(0, t + start);
    g.gain.linearRampToValueAtTime(peak * vol, t + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
    o.start(t + start); o.stop(t + start + dur + 0.02);
  };
  if (id === 'chime') { note(880, 0, 0.7); note(1174.7, 0.16, 0.8); }
  else if (id === 'bell') { note(659.3, 0, 1.5, 'sine', 0.3); note(1318.5, 0, 1.1, 'sine', 0.12); note(1975, 0, 0.6, 'sine', 0.05); }
  else if (id === 'marimba') [523.3, 659.3, 784, 1046.5].forEach((f, i) => note(f, i * 0.11, 0.32, 'triangle', 0.26));
  else if (id === 'alarm') for (let i = 0; i < 5; i++) { note(1000, i * 0.22, 0.11, 'square', 0.16); note(1250, i * 0.22 + 0.1, 0.11, 'square', 0.16); }
  else {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.connect(g); g.connect(ac.destination);
    o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.16);
    g.gain.setValueAtTime(0.34 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.start(t); o.stop(t + 0.32);
  }
}

export function preview(id: string, vol: number, vibrate: boolean) {
  play(id, vol);
  if (vibrate && navigator.vibrate) try { navigator.vibrate(id === 'alarm' ? [90, 60, 90, 60, 90] : 60); } catch { /* ignore */ }
}

/** Repeats until stopRing(). Silence on its own would read as a dose already taken. */
export function startRing(id: string, vol: number, vibrate: boolean, ringForSec: number, onCut?: () => void) {
  stopRing();
  preview(id, vol, vibrate);
  timer = window.setInterval(() => preview(id, vol, vibrate), GAP[id] ?? 1800);
  if (ringForSec > 0) cut = window.setTimeout(() => { stopRing(); onCut?.(); }, ringForSec * 1000);
}

export function stopRing() {
  if (timer) clearInterval(timer);
  if (cut) clearTimeout(cut);
  timer = cut = null;
  if (navigator.vibrate) try { navigator.vibrate(0); } catch { /* ignore */ }
}
