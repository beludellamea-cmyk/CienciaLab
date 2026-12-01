// MICROVERSO · Experimento 1: Viaje microscópico. Ser vivo → órgano → tejido → célula, con zoom continuo de cámara.
import * as THREE from 'three';
import {E, newScene, addLabel, tween, fly} from '../core/engine.js';
import {box, cyl, sph, mesh, std, bio, jelly, metal, emis, keyLight, tube, gridTex, wobble} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {showFoto, hideFoto, hasFoto} from '../core/photos.js';
import {buildCell} from './cellkit.js';

const GAP = 40;
const PATHS = {
  persona: {name: 'PERSONA', foto: 'viaje-persona', organ: 'CORAZÓN', tissue: 'TEJIDO MUSCULAR CARDÍACO', cell: 'CÉLULA ANIMAL (MIOCITO)', kind: 'animal'},
  animal: {name: 'ANIMAL (PEZ)', foto: 'viaje-animal', organ: 'BRANQUIAS', tissue: 'TEJIDO EPITELIAL', cell: 'CÉLULA ANIMAL', kind: 'animal'},
  planta: {name: 'PLANTA', foto: 'viaje-planta', organ: 'HOJA', tissue: 'TEJIDO CLOROFILIANO', cell: 'CÉLULA VEGETAL', kind: 'vegetal'},
};
const LV = ['SER VIVO', 'ÓRGANO', 'TEJIDO', 'CÉLULA'];

function organism(kind) {
  const g = new THREE.Group();
  if (kind === 'persona') { const sk = std(0xe8b48c, {roughness: 0.6}), cl = std(0x3a7bff, {roughness: 0.6}); sph(0.9, sk, g, {pos: [0, 4.6, 0]}, 24); cyl(0.9, 1.1, 2.6, cl, g, {pos: [0, 2.8, 0]}, 20); for (const s of [-1, 1]) { cyl(0.28, 0.24, 2.2, sk, g, {pos: [s * 1.5, 2.9, 0], rot: [0, 0, s * 0.15]}, 12); cyl(0.38, 0.32, 2.6, std(0x2a2f55), g, {pos: [s * 0.5, 0.7, 0]}, 12); } mesh(new THREE.SphereGeometry(0.34, 16, 12), emis(0xff4a5a, 1.4), g, {pos: [-0.35, 3.3, 0.95], cast: false}); }
  else if (kind === 'animal') { const sc = std(0x4db8ff, {roughness: 0.35, metalness: 0.3}); sph(2.2, sc, g, {pos: [0, 2.4, 0], scale: [1.4, 0.8, 0.5]}, 32); mesh(new THREE.ConeGeometry(1.1, 2.0, 4), sc, g, {pos: [-3.4, 2.4, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.3]}); sph(0.22, std(0xffffff), g, {pos: [2.3, 2.8, 0.55]}, 10); sph(0.1, std(0x111111), g, {pos: [2.38, 2.8, 0.7]}, 8); mesh(new THREE.TorusGeometry(0.6, 0.08, 8, 20, 4), emis(0xff4a5a, 1.2), g, {pos: [1.5, 2.3, 0.55], rot: [0, 0, 1]}, 0); }
  else { cyl(1.0, 0.8, 1.2, std(0xc0653a), g, {pos: [0, 0.6, 0]}, 24); cyl(0.12, 0.14, 3.2, std(0x3fa84a), g, {pos: [0, 2.8, 0]}, 10); for (let i = 0; i < 6; i++) { const a = i * 1.05; sph(0.9, std(0x3fbf4a, {roughness: 0.5}), g, {pos: [Math.cos(a) * 1.1, 3.0 + (i % 3) * 0.5, Math.sin(a) * 1.1], scale: [1, 0.2, 0.55], rot: [0, -a, 0.25]}, 16); } }
  return g;
}
function organBuild(kind) {
  const g = new THREE.Group();
  if (kind === 'persona') { const m = bio(0xd23a4a); sph(1.9, m, g, {scale: [1, 1.15, 0.9]}, 40); sph(1.1, m, g, {pos: [1.2, 1.3, 0]}, 28); tube([[-0.8, 1.9, 0], [-0.9, 3.1, 0], [-0.3, 3.8, 0]].map((p) => new THREE.Vector3(...p)), 0.35, bio(0x3a5bd2), g, {}, 20, 12); tube([[0.6, 1.9, 0], [0.7, 3.2, 0], [1.4, 3.8, 0]].map((p) => new THREE.Vector3(...p)), 0.3, bio(0xff7a7a), g, {}, 20, 12); }
  else if (kind === 'animal') { for (let i = 0; i < 10; i++) { const a = -0.8 + i * 0.18; mesh(new THREE.BoxGeometry(0.18, 3.0, 1.4), jelly(0xff6a7a, 0.95), g, {pos: [i * 0.32 - 1.4, 0, 0], rot: [0, 0, 0.25 * (i % 2 ? 1 : -1)]}); } tube([[-1.6, -1.8, 0], [0, -1.7, 0.3], [1.6, -1.8, 0]].map((p) => new THREE.Vector3(...p)), 0.14, bio(0xd23a4a), g, {}, 20, 8); }
  else { const leaf = new THREE.Shape(); leaf.moveTo(0, -2.2); leaf.bezierCurveTo(2.4, -1.0, 2.4, 1.4, 0, 3); leaf.bezierCurveTo(-2.4, 1.4, -2.4, -1.0, 0, -2.2); const geo = new THREE.ExtrudeGeometry(leaf, {depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06}); mesh(geo, std(0x3fbf4a, {roughness: 0.55}), g, {pos: [0, 0, -0.1]}); tube([[0, -2.2, 0.2], [0, 0.6, 0.25], [0, 2.8, 0.2]].map((p) => new THREE.Vector3(...p)), 0.05, std(0xcff7a0), g, {}, 20, 6); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tube([[0, -1.2 + i * 0.8, 0.22], [s * 0.8, -0.8 + i * 0.8, 0.22], [s * 1.5, -0.2 + i * 0.8, 0.22]].map((p) => new THREE.Vector3(...p)), 0.03, std(0xcff7a0), g, {}, 12, 5); }
  return g;
}
function tissueBuild(kind, path) {
  const g = new THREE.Group(); const plant = kind === 'vegetal', n = 7;
  for (let i = 0; i < n; i++) for (let j = 0; j < n - 2; j++) for (let k = 0; k < 2; k++) {
    const x = (i - n / 2 + 0.5) * 1.15 + (j % 2 ? 0.3 : 0), y = (j - 2) * 0.95, z = k * 1.0 - 0.5;
    if (plant) { const c = mesh(new THREE.BoxGeometry(1.05, 0.88, 0.9), jelly(0x6fcf5a, 0.55), g, {pos: [x, y, z], cast: false}); sph(0.12, bio(0x3a2c86), g, {pos: [x, y, z]}, 8); for (let q = 0; q < 3; q++) sph(0.1, std(0x2f9a3a), g, {pos: [x + (q - 1) * 0.28, y - 0.2, z + 0.1], scale: [1.4, 0.8, 0.8]}, 8); }
    else { sph(0.5, jelly(path === 'persona' ? 0xff7a7a : 0xff9fb8, 0.6), g, {pos: [x, y, z], scale: [1, 0.8, 0.9]}, 16); sph(0.15, bio(0x6a4cd8), g, {pos: [x, y, z]}, 10); }
  }
  return g;
}

export function createViaje() {
  const scene = newScene(0x0a0824, [60, 160]);
  scene.add(new THREE.HemisphereLight(0xd0c8ff, 0x1a0a30, 0.95)); keyLight(scene, {pos: [10, 14, 14], intensity: 2.0, area: 20, far: 80});
  const S = {path: 'persona', lv: 0, seen: new Set(), paths: new Set(['persona'])};
  const levels = [];
  const slot = new THREE.Group(); scene.add(slot);
  const info = h('div', {class: 'ctl', 'aria-live': 'polite'});
  const camSpec = [[0, 3.2, 12], [0, 0.3, 8.4], [0, 0.6, 9.5], [0, 0.4, 11.5]]; // distancia por nivel
  const target = [[0, 3.0, 0], [0, 0, 0], [0, 0.3, 0], [0, 0, 0]];
  const build = () => {
    slot.clear(); levels.length = 0; const P = PATHS[S.path];
    const a = organism(S.path), b = organBuild(S.path), c = tissueBuild(P.kind, S.path), d = buildCell(P.kind).root; if (P.kind === 'animal') d.scale.setScalar(0.9);
    [a, b, c, d].forEach((o, i) => { o.position.x = i * GAP + (i === 1 ? 0 : 0); slot.add(o); levels.push(o); });
    // marcas de cada nivel
    const mk = (x, y, txt) => addLabel(() => new THREE.Vector3(x, y, 0), txt, 'tag');
    [[0, 7, P.name], [GAP, 4.6, P.organ], [2 * GAP, 3.8, P.tissue], [3 * GAP, 4.4, P.cell]].forEach(([x, y, t], i) => { const el = mk(x, y, t); levels[i].userData.lab = el; });
    go(0, true);
  };
  const go = (i, quiet) => {
    S.lv = clamp(i, 0, 3); const P = PATHS[S.path];
    const cs = camSpec[S.lv], tg = target[S.lv], x = S.lv * GAP;
    const d = S.lv === 3 && P.kind === 'vegetal' ? cs[2] + 5 : cs[2];
    fly(new THREE.Vector3(x + cs[0], cs[1], d), new THREE.Vector3(x + tg[0], tg[1], tg[2]), 1.8);
    S.seen.add(S.lv); UI.set('lv', S.lv);
    const txt = [`${P.name}: UN SER VIVO COMPLETO. ESTÁ FORMADO POR ÓRGANOS.`, `${P.organ}: UN ÓRGANO. ESTÁ FORMADO POR TEJIDOS.`, `${P.tissue}: UN TEJIDO. ES UN GRUPO DE CÉLULAS IGUALES QUE TRABAJAN JUNTAS.`, `${P.cell}: LA UNIDAD MÁS PEQUEÑA DE LA VIDA.`][S.lv];
    info.replaceChildren(h('div', {class: 'lab'}, h('span', {}, `NIVEL ${S.lv + 1} DE 4: ${LV[S.lv]}`)), h('p', {style: {margin: '.2rem 0', fontWeight: 800, textTransform: 'uppercase'}}, txt), h('p', {style: {margin: 0, fontWeight: 800, color: '#ffe14a', textTransform: 'uppercase'}}, LV.map((l, k) => (k === S.lv ? `[${l}]` : l)).join(' → ')));
    if (!quiet) nova.say(txt, {id: 'lv' + S.path + S.lv});
    if (S.lv === 0 && hasFoto(P.foto)) showFoto(P.foto, P.name); else hideFoto();
    if (S.lv === 3) UI.reto('celula', '¡LLEGASTE A LA CÉLULA!');
    if (S.seen.size === 4) UI.reto('todos', '¡PASASTE POR LOS 4 NIVELES!');
  };
  const mod = {
    title: 'VIAJE MICROSCÓPICO', scene,
    nova: 'VAMOS A VIAJAR HACIA ADENTRO: DEL SER VIVO AL ÓRGANO, AL TEJIDO Y A LA CÉLULA. APRETÁ ACERCARSE.',
    consigna: 'ELEGÍ UN SER VIVO Y APRETÁ ACERCARSE PARA VIAJAR A LA CÉLULA.',
    cam: {pos: [0, 3.2, 12], from: [0, 6, 22], target: [0, 3.0, 0], minD: 2, maxD: 40, minPolar: 0.2, maxPolar: 2.9, orbit: true, noReset: true},
    retos: [{id: 'celula', text: 'LLEGÁ HASTA LA CÉLULA'}, {id: 'todos', text: 'PASÁ POR LOS 4 NIVELES'}, {id: 'otro', text: 'REPETÍ EL VIAJE CON OTRO SER VIVO'}],
    hints: ['APRETÁ "ACERCARSE" PARA ENTRAR AL SIGUIENTE NIVEL.', 'SER VIVO → ÓRGANO → TEJIDO → CÉLULA: CADA NIVEL ESTÁ FORMADO POR EL SIGUIENTE.', 'PROBÁ CON PERSONA, ANIMAL Y PLANTA.'],
    controls: () => [
      {k: 'seg', id: 'path', label: 'SER VIVO', value: S.path, options: Object.keys(PATHS).map((v) => ({v, label: PATHS[v].name.split(' ')[0]})), onChange: (v) => { S.path = v; S.paths.add(v); if (S.paths.size >= 2 && S.seen.size >= 4) UI.reto('otro', '¡HICISTE EL VIAJE CON OTRO SER VIVO!'); S.seen.clear(); build(); }},
      {k: 'row', items: [{label: '◀ ALEJARSE', onClick: () => go(S.lv - 1)}, {label: 'ACERCARSE ▶', primary: true, onClick: () => go(S.lv + 1)}]},
      {k: 'slider', id: 'lv', label: 'NIVEL', min: 0, max: 3, step: 1, value: 0, unit: '', fmt: (v) => LV[v], onInput: (v) => { if (v !== S.lv) go(v); }},
      {k: 'node', el: info},
      {k: 'node', el: h('p', {style: {fontSize: '.78rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'MODELOS 3D DIDÁCTICOS Y SIMPLIFICADOS. LOS TAMAÑOS NO ESTÁN A ESCALA.')},
    ],
    update(dt, t) { levels.forEach((o, i) => { if (i === 3) { o.rotation.y += dt * 0.18; } else if (i === 2) o.rotation.y = Math.sin(t * 0.3) * 0.15; else o.rotation.y = Math.sin(t * 0.25) * 0.2; }); },
    exit() { hideFoto(); },
    describe: () => `Viaje microscópico de ${PATHS[S.path].name}. Nivel ${S.lv + 1} de 4: ${LV[S.lv]}.\nRecorrido: ${PATHS[S.path].name} → ${PATHS[S.path].organ} → ${PATHS[S.path].tissue} → ${PATHS[S.path].cell}.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 110">${LV.map((l, i) => `<rect x="${8 + i * 98}" y="30" width="86" height="46" rx="10" fill="${i === S.lv ? '#a37a00' : '#1d2c55'}" stroke="#8b7aea" stroke-width="3"/><text x="${51 + i * 98}" y="58" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">${l}</text>`).join('')}</svg>`,
  };
  mod.test = {S, go, build, PATHS};
  build();
  return mod;
}
