// audio.js — tiny WebAudio synth: card snaps, hits, coins, bells. No files.

let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  card: () => { tone(660, 0.09, 'triangle', 0.10, 240); tone(990, 0.07, 'sine', 0.06, 0, 0.03); },
  hit: () => tone(180, 0.16, 'square', 0.10, -110),
  bigHit: () => { tone(120, 0.3, 'sawtooth', 0.13, -70); tone(60, 0.35, 'sine', 0.16, -20); },
  block: () => tone(340, 0.12, 'triangle', 0.10, -60),
  hurt: () => tone(220, 0.2, 'sawtooth', 0.10, -120),
  coin: () => { tone(1320, 0.08, 'sine', 0.08); tone(1760, 0.14, 'sine', 0.08, 0, 0.06); },
  bell: () => { tone(523, 0.6, 'sine', 0.12); tone(784, 0.5, 'sine', 0.07, 0, 0.02); tone(1046, 0.4, 'sine', 0.05, 0, 0.04); },
  draw: () => tone(880, 0.06, 'triangle', 0.05, 160),
  turn: () => tone(440, 0.12, 'triangle', 0.08, 110),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, 0, i * 0.16)),
  click: () => tone(740, 0.05, 'triangle', 0.06),
};
