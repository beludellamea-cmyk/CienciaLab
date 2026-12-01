// Ajustes y progreso. Todo en localStorage (con respaldo en memoria si el navegador lo bloquea).
const KEY = 'cienciolab3d.v1';
const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const base = {
  settings: {voice: true, subs: true, hc: false, big: false, reduced: prefersReduced, sound: true, quality: 'auto', mode2d: false},
  done: {}, // id -> true (insignias y retos logrados)
  seen: {},
};
let data = JSON.parse(JSON.stringify(base));
try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const p = JSON.parse(raw);
    data.settings = {...data.settings, ...(p.settings || {})};
    data.done = p.done || {};
    data.seen = p.seen || {};
  }
} catch (e) { /* sin almacenamiento: sigue en memoria */ }

export const store = {
  settings: data.settings,
  save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* nada */ } },
  isDone: (id) => !!data.done[id],
  setDone(id) { if (!data.done[id]) { data.done[id] = true; this.save(); return true; } return false; },
  seen: (id) => !!data.seen[id],
  setSeen(id) { data.seen[id] = true; this.save(); },
  countDone: (prefix) => Object.keys(data.done).filter((k) => k.startsWith(prefix)).length,
  reset() { data.done = {}; data.seen = {}; this.save(); },
};
