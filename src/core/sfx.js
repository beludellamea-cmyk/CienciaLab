// Sonidos sintetizados con Web Audio. Volumen bajo y limitado (cuidamos los oídos).
import {store} from './store.js';

let ctx = null;
let master = null;
const ensure = () => {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(ctx.destination);
  return ctx;
};
const on = () => store.settings.sound && ensure();

const env = (g, t0, a, d, peak) => {
  g.gain.cancelScheduledValues(t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
};
const blip = (f, type = 'sine', dur = 0.18, peak = 0.12, when = 0, slide = 0) => {
  const c = on();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  env(g, t, 0.01, dur, peak);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
};

// Sonido continuo para el laboratorio del sonido
let tone = null;
export const sfx = {
  unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); },
  click() { blip(520, 'triangle', 0.08, 0.08); },
  ok() { blip(523, 'sine', 0.22, 0.1); blip(659, 'sine', 0.22, 0.1, 0.09); blip(784, 'sine', 0.3, 0.1, 0.18); },
  star() { [659, 880, 1175, 1568].forEach((f, i) => blip(f, 'sine', 0.3, 0.08, i * 0.07)); },
  soft() { blip(330, 'sine', 0.22, 0.08, 0, 0.8); },
  whoosh() { blip(200, 'sawtooth', 0.5, 0.04, 0, 6); },
  pop() { blip(700, 'sine', 0.08, 0.09, 0, 1.6); },
  zap() { blip(1200, 'sawtooth', 0.14, 0.05, 0, 0.3); },
  /** Tono sostenido; devuelve controlador. amp 0..1 (se limita), freq Hz. */
  startTone(freq, amp, type = 'sine') {
    const c = on();
    if (!c) return null;
    this.stopTone();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.value = 0.0001;
    o.connect(g); g.connect(master); o.start();
    g.gain.linearRampToValueAtTime(Math.min(0.2, amp * 0.2), c.currentTime + 0.05);
    tone = {o, g};
    return tone;
  },
  setTone(freq, amp) {
    if (!tone || !ctx) return;
    tone.o.frequency.setTargetAtTime(freq, ctx.currentTime, 0.02);
    tone.g.gain.setTargetAtTime(Math.min(0.2, amp * 0.2), ctx.currentTime, 0.03);
  },
  stopTone() {
    if (!tone || !ctx) return;
    const t = tone;
    tone = null;
    t.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
    t.o.stop(ctx.currentTime + 0.2);
  },
  /** Cuerda pulsada (Karplus-Strong simplificado). */
  pluck(freq, amp = 0.6) {
    const c = on();
    if (!c) return;
    const n = Math.floor(c.sampleRate / freq);
    const dur = 1.6;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    const ring = new Float32Array(n);
    for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1;
    let p = 0;
    for (let i = 0; i < d.length; i++) {
      const nx = (p + 1) % n;
      d[i] = ring[p];
      ring[p] = 0.4985 * (ring[p] + ring[nx]);
      p = nx;
    }
    const s = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = Math.min(0.5, 0.5 * amp);
    s.buffer = buf; s.connect(g); g.connect(master); s.start();
  },
  /** Golpe de tambor. */
  drum(freq = 110, amp = 0.7) {
    const c = on();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 2, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
    env(g, t, 0.005, 0.45, Math.min(0.45, 0.45 * amp));
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
    const nb = c.createBuffer(1, c.sampleRate * 0.15, c.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    const ns = c.createBufferSource();
    const ng = c.createGain();
    ng.gain.value = 0.12 * amp;
    ns.buffer = nb; ns.connect(ng); ng.connect(master); ns.start(t);
  },
};
