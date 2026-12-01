// Lectura en voz alta con la voz del navegador (SpeechSynthesis). Si no hay voz, los subtítulos siguen funcionando.
import {store} from './store.js';

const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let voice = null;
const pick = () => {
  if (!synth) return;
  const vs = synth.getVoices();
  if (!vs.length) return;
  const order = ['es-AR', 'es-419', 'es-US', 'es-MX', 'es-ES', 'es'];
  for (const o of order) {
    const v = vs.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(o.toLowerCase()));
    if (v) { voice = v; return; }
  }
};
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }

let timer = 0;
export const speech = {
  get available() { return !!synth && !!voice; },
  speaking: false,
  /** Dice el texto. Devuelve la duración estimada (s). cb se llama al terminar. */
  say(text, cb) {
    this.stop();
    const words = text.trim().split(/\s+/).length;
    const est = Math.max(1.6, words * 0.38 + 0.6);
    this.speaking = true;
    let finished = false;
    const done = () => { if (finished) return; finished = true; this.speaking = false; clearTimeout(timer); cb && cb(); };
    if (store.settings.voice && synth && voice) {
      try {
        const u = new SpeechSynthesisUtterance(text.toLowerCase());
        u.voice = voice; u.lang = voice.lang; u.rate = 0.95; u.pitch = 1.08; u.volume = 1;
        u.onend = done; u.onerror = done;
        synth.speak(u);
        timer = setTimeout(done, est * 1000 * 2.2 + 1500); // por si el evento onend no llega
        return est;
      } catch (e) { /* cae al temporizador */ }
    }
    timer = setTimeout(done, est * 1000);
    return est;
  },
  stop() {
    clearTimeout(timer);
    this.speaking = false;
    try { synth && synth.cancel(); } catch (e) { /* nada */ }
  },
};
