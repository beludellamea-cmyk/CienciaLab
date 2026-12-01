// Fotografías reales: se leen de assets/fotos/fotos.js (lista de las que sumaste). Si una foto no está, la escena usa
// su recreación 3D y la rotula como "RECREACIÓN DIDÁCTICA". Nunca se hace pasar un dibujo por fotografía.
import {h, $} from './util.js';

const LIST = (typeof window !== 'undefined' && window.CL_FOTOS) || {};
export const hasFoto = (id) => !!LIST[id];

/** Muestra la tarjeta de foto real si existe; devuelve true si se mostró. */
export function showFoto(id, caption = '') {
  const card = $('#fotoCard');
  const f = LIST[id];
  if (!f) { card.hidden = true; return false; }
  const img = h('img', {src: 'assets/fotos/' + f.file, alt: f.alt || caption});
  img.onerror = () => { card.hidden = true; };
  card.replaceChildren(
    h('div', {class: 'ph'}, img),
    h('div', {}, h('span', {class: 'badge real'}, 'FOTO REAL')),
    h('div', {class: 'cap'}, caption + (f.credit ? ' · ' + f.credit : '')));
  card.hidden = false;
  return true;
}
export function hideFoto() { $('#fotoCard').hidden = true; }
