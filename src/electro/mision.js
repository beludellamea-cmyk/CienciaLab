// ELECTROLAB · Misión final: "Una ciudad sin energía". Cuatro situaciones con decisiones que cambian la ciudad.
// Sin tiempo límite ni penalizaciones: si la decisión no resuelve el problema, se explica por qué y se puede elegir otra.
import * as THREE from 'three';
import {E, newScene, addLabel} from '../core/engine.js';
import {box, rbox, cyl, sph, mesh, std, metal, emis, glowSprite, keyLight, gridTex} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const SITS = [
  {id: 's1', zone: 'hospital', title: 'EL HOSPITAL SE QUEDÓ SIN LUZ', q: 'NECESITA ELECTRICIDAD CONTINUA PARA LOS EQUIPOS. ¿QUÉ HACÉS?',
    opts: [['LINTERNAS CON PILAS', 'LAS PILAS DAN POCA ENERGÍA: ALCANZAN PARA UN FOCO, NO PARA LOS EQUIPOS.', 0], ['PANELES SOLARES Y BATERÍA', '¡BIEN! LOS PANELES TRANSFORMAN LA ENERGÍA LUMÍNICA EN ELÉCTRICA Y LA BATERÍA LA GUARDA.', 1], ['CALENTAR AGUA CON FUEGO', 'EL FUEGO DA ENERGÍA TÉRMICA, PERO NO ELECTRICIDAD PARA LOS EQUIPOS.', 0]]},
  {id: 's2', zone: 'casas', title: 'ES DE NOCHE Y LOS PANELES NO GENERAN', q: 'SIN SOL, LOS PANELES NO PRODUCEN. ¿CÓMO TIENEN LUZ LAS CASAS?',
    opts: [['PONER MÁS PANELES', 'DE NOCHE NO LLEGA LUZ DEL SOL: MÁS PANELES NO CAMBIAN NADA.', 0], ['USAR LA ENERGÍA GUARDADA EN BATERÍAS', '¡BIEN! DE DÍA SE CARGAN Y DE NOCHE ENTREGAN ENERGÍA ELÉCTRICA.', 1], ['MIRAR EL CIELO Y ESPERAR', 'ESPERAR NO PRODUCE ENERGÍA. NECESITAMOS UNA FUENTE O UN ALMACÉN.', 0]]},
  {id: 's3', zone: 'calles', title: 'FALTA ENERGÍA PARA TODA LA CIUDAD', q: 'LA CENTRAL PRODUCE MENOS QUE ANTES. ¿QUÉ AYUDA?',
    opts: [['ENCENDER TODAS LAS LUCES', 'ASÍ SE GASTA MÁS: EL PROBLEMA EMPEORA.', 0], ['APAGAR LO QUE NO SE USA', '¡BIEN! AHORRAR ENERGÍA ES UNA FORMA DE TENER ENERGÍA PARA TODOS.', 1], ['DEJAR LOS APARATOS EN ESPERA', 'LOS APARATOS EN ESPERA TAMBIÉN CONSUMEN.', 0]]},
  {id: 's4', zone: 'escuela', title: 'LA ESCUELA QUIERE SABER DE DÓNDE VIENE LA LUZ', q: 'ORDENÁ LA CADENA DE LA CENTRAL HIDROELÉCTRICA.',
    opts: [['LUZ → GENERADOR → TURBINA → AGUA', 'EL ORDEN ESTÁ AL REVÉS: LA LUZ ES LO ÚLTIMO.', 0], ['AGUA → TURBINA → GENERADOR → LUZ', '¡BIEN! EL AGUA MUEVE LA TURBINA, LA TURBINA HACE GIRAR EL GENERADOR Y SE PRODUCE ELECTRICIDAD.', 1], ['TURBINA → AGUA → LUZ → GENERADOR', 'EL AGUA ES LA QUE MUEVE LA TURBINA, NO AL REVÉS.', 0]]},
];
const ZONES = {hospital: [-6, -2], casas: [-1.5, -3], calles: [3, -1.5], escuela: [7, -3]};

export function createMision() {
  const scene = newScene(0x050816, [30, 80]);
  scene.add(new THREE.HemisphereLight(0x6678b8, 0x0a0a18, 0.35));
  const moon = keyLight(scene, {pos: [-5, 14, 8], intensity: 0.8, area: 16, far: 50, color: 0xaac4ff});
  mesh(new THREE.PlaneGeometry(60, 30), std(0x151a33, {roughness: 0.9}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  mesh(new THREE.PlaneGeometry(60, 2.2), std(0x20253f, {roughness: 0.9}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, 2.8], cast: false});
  const S = {i: 0, solved: {}, tries: 0, lit: {}};
  const lights = {}; // zona -> array de materiales
  const mkZone = (z, build) => { const g = new THREE.Group(); g.position.set(ZONES[z][0], 0, ZONES[z][1]); scene.add(g); lights[z] = []; build(g, lights[z]); return g; };
  const win = (g, arr, x, y, z, w = 0.5, hh = 0.4) => { const m = new THREE.MeshStandardMaterial({color: 0x1a2040, emissive: 0xffd36a, emissiveIntensity: 0}); mesh(new THREE.BoxGeometry(w, hh, 0.06), m, g, {pos: [x, y, z], cast: false}); arr.push(m); };
  mkZone('hospital', (g, a) => { box(4.6, 3.4, 3.2, std(0xdfe4f2, {roughness: 0.7}), g, {pos: [0, 1.7, 0]}); box(0.9, 2.4, 0.2, std(0xff4a4a), g, {pos: [0, 1.7, 1.62]}); box(2.4, 0.9, 0.2, std(0xff4a4a), g, {pos: [0, 1.7, 1.63]}); for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) if (c) win(g, a, c * 0.8, 0.8 + r * 0.9, 1.62); });
  mkZone('casas', (g, a) => { for (let k = 0; k < 3; k++) { const x = (k - 1) * 2.4; box(1.9, 1.6, 1.9, std(0xc9b79a, {roughness: 0.8}), g, {pos: [x, 0.8, 0]}); box(2.1, 0.12, 2.1, std(0x7a3a2a), g, {pos: [x, 1.7, 0], rot: [0, Math.PI / 4, 0], scale: [0.8, 1, 0.8]}); win(g, a, x, 0.9, 0.97, 0.55, 0.5); } });
  mkZone('calles', (g, a) => { for (let k = -2; k <= 2; k++) { cyl(0.05, 0.05, 2.6, metal(0x8a93b8), g, {pos: [k * 1.8, 1.3, 3.6]}); const m = new THREE.MeshStandardMaterial({color: 0x222744, emissive: 0xffe9a8, emissiveIntensity: 0}); sph(0.2, m, g, {pos: [k * 1.8, 2.7, 3.6], cast: false}, 12); a.push(m); } });
  mkZone('escuela', (g, a) => { box(4.2, 2.4, 2.8, std(0xe9d4a0, {roughness: 0.8}), g, {pos: [0, 1.2, 0]}); box(4.6, 0.16, 3.2, std(0x7a4a2a), g, {pos: [0, 2.5, 0]}); for (let c = -1; c <= 1; c++) win(g, a, c * 1.2, 1.3, 1.42, 0.7, 0.6); box(0.6, 1.2, 0.1, std(0x7a4a2a), g, {pos: [0, 0.6, 1.45]}); });
  // central lejana (indicador)
  const plant = new THREE.Group(); plant.position.set(0, 0, -9); scene.add(plant);
  box(6, 2.4, 2.4, std(0x3a4472), plant, {pos: [0, 1.2, 0]}); const pl = new THREE.MeshStandardMaterial({color: 0x222744, emissive: 0x62ff9a, emissiveIntensity: 0}); sph(0.35, pl, plant, {pos: [0, 2.9, 0]}, 14);
  const tags = {}; Object.keys(ZONES).forEach((z) => { tags[z] = addLabel(() => new THREE.Vector3(ZONES[z][0], z === 'calles' ? 3.4 : 4.4, ZONES[z][1] + (z === 'calles' ? 3.6 : 0)), z.toUpperCase(), 'tag'); });
  const setZone = (z, on) => { S.lit[z] = on; tags[z].set(z.toUpperCase() + (on ? ' ✓' : '')); };

  const wrap = h('div', {class: 'ctl'});
  const render = () => {
    wrap.replaceChildren();
    if (S.i >= SITS.length) {
      wrap.append(h('p', {style: {fontWeight: 800, textTransform: 'uppercase'}}, '¡LA CIUDAD TIENE ENERGÍA OTRA VEZ! LO RESOLVISTE ENTENDIENDO CÓMO SE TRANSFORMA Y SE USA LA ENERGÍA.'), h('button', {class: 'btn primary', style: {width: '100%'}, onClick: () => { reset(); }}, 'JUGAR OTRA VEZ'));
      return;
    }
    const s = SITS[S.i];
    wrap.append(h('div', {class: 'lab'}, h('span', {}, `SITUACIÓN ${S.i + 1} DE ${SITS.length}`)), h('p', {style: {fontWeight: 800, margin: '.3rem 0', textTransform: 'uppercase'}}, s.title), h('p', {style: {margin: '.2rem 0 .6rem', textTransform: 'uppercase'}}, s.q));
    s.opts.forEach(([label, fb, ok], k) => wrap.append(h('button', {class: 'btn', type: 'button', style: {width: '100%', marginBottom: '.4rem', textAlign: 'left'}, onClick: () => choose(k)}, label)));
    wrap.append(h('div', {id: 'misfb', 'aria-live': 'polite', style: {minHeight: '3rem', fontWeight: 700, textTransform: 'uppercase', marginTop: '.3rem'}}, ''));
  };
  const choose = (k) => {
    const s = SITS[S.i], [label, fb, ok] = s.opts[k];
    const el = wrap.querySelector('#misfb'); if (el) el.textContent = fb;
    nova.say(fb, {id: s.id + k});
    if (ok) {
      sfx.win && sfx.win();
      setZone(s.zone, true); S.solved[s.id] = true; UI.reto(s.id, '¡SITUACIÓN RESUELTA!');
      S.i++; setTimeout(render, 2600);
      if (S.i >= SITS.length) setTimeout(() => { UI.reto('fin', '¡MISIÓN CUMPLIDA!'); }, 2600);
    } else { sfx.click(); S.tries++; }
  };
  const reset = () => { S.i = 0; S.solved = {}; S.tries = 0; Object.keys(ZONES).forEach((z) => setZone(z, false)); render(); };
  Object.keys(ZONES).forEach((z) => setZone(z, false));
  render();

  const mod = {
    title: 'UNA CIUDAD SIN ENERGÍA', scene,
    nova: 'LA CIUDAD SE QUEDÓ A OSCURAS. ELEGÍ LA MEJOR DECISIÓN EN CADA SITUACIÓN. SI NO ES LA MEJOR, PODÉS ELEGIR OTRA.',
    consigna: 'RESOLVÉ LAS 4 SITUACIONES PARA ENCENDER LA CIUDAD.',
    cam: {pos: [1.2, 8, 20], from: [1.2, 13, 28], target: [1.2, 1.8, -1], minD: 8, maxD: 34, minPolar: 0.5, maxPolar: 1.5, orbit: true},
    retos: [...SITS.map((s) => ({id: s.id, text: s.title})), {id: 'fin', text: 'ENCENDÉ TODA LA CIUDAD'}],
    hints: ['LEÉ CON CALMA Y ELEGÍ. NO HAY PUNTOS EN CONTRA: PODÉS PROBAR OTRA OPCIÓN.', 'PENSÁ: ¿ESA OPCIÓN PRODUCE ELECTRICIDAD, LA GUARDA O LA AHORRA?'],
    controls: () => [{k: 'node', el: wrap}],
    update(dt, t) {
      Object.keys(ZONES).forEach((z) => lights[z].forEach((m) => { const tgt = S.lit[z] ? 1.4 : 0; m.emissiveIntensity += (tgt - m.emissiveIntensity) * Math.min(1, dt * 4); }));
      pl.emissiveIntensity = Object.values(S.lit).filter(Boolean).length * 0.4;
    },
    describe: () => `Misión: una ciudad sin energía. Situación ${Math.min(S.i + 1, SITS.length)} de ${SITS.length}. Zonas encendidas: ${Object.keys(S.lit).filter((z) => S.lit[z]).join(', ') || 'ninguna'}.\n${S.i < SITS.length ? SITS[S.i].title + '. ' + SITS[S.i].q + ' Opciones: ' + SITS[S.i].opts.map((o) => o[0]).join(' / ') : 'Misión cumplida.'}`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 100" role="img" aria-label="Zonas encendidas">${Object.keys(ZONES).map((z, i) => `<rect x="${10 + i * 98}" y="20" width="82" height="50" rx="10" fill="${S.lit[z] ? '#a37a00' : '#1a2040'}" stroke="#8b7aea" stroke-width="3"/><text x="${51 + i * 98}" y="50" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">${z.toUpperCase()}</text>`).join('')}</svg>`,
  };
  mod.test = {S, choose, reset, SITS};
  return mod;
}
