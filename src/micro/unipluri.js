// MICROVERSO · Experimento 3: Seres unicelulares y pluricelulares. Modelos 3D, comparación, niveles de organización y clasificación manipulable.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, rayPlane, tween, fly} from '../core/engine.js';
import {box, cyl, sph, mesh, std, bio, jelly, metal, emis, keyLight, gridTex, wobble, tube} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {showFoto, hideFoto, hasFoto} from '../core/photos.js';

const ORG = [
  {id: 'ameba', name: 'AMEBA', uni: true, txt: 'UNA SOLA CÉLULA QUE SE MUEVE Y CAPTURA ALIMENTO CON SEUDÓPODOS.', foto: 'uni-ameba'},
  {id: 'paramecio', name: 'PARAMECIO', uni: true, txt: 'UNA SOLA CÉLULA CUBIERTA DE PELITOS (CILIOS) QUE USA PARA NADAR.', foto: 'uni-paramecio'},
  {id: 'levadura', name: 'LEVADURA', uni: true, txt: 'HONGO DE UNA SOLA CÉLULA. SE USA PARA HACER PAN.', foto: 'uni-levadura'},
  {id: 'bacteria', name: 'BACTERIA', uni: true, txt: 'UNA SOLA CÉLULA MUY PEQUEÑA Y SIN NÚCLEO.', foto: 'uni-bacteria'},
  {id: 'persona', name: 'PERSONA', uni: false, txt: 'MILLONES DE CÉLULAS ORGANIZADAS EN TEJIDOS, ÓRGANOS Y SISTEMAS.', foto: 'pluri-persona'},
  {id: 'gato', name: 'GATO', uni: false, txt: 'ANIMAL PLURICELULAR: SUS CÉLULAS FORMAN TEJIDOS, ÓRGANOS Y SISTEMAS.', foto: 'pluri-gato'},
  {id: 'planta', name: 'PLANTA', uni: false, txt: 'PLURICELULAR: RAÍZ, TALLO Y HOJAS FORMADOS POR MUCHOS TIPOS DE CÉLULAS.', foto: 'pluri-planta'},
  {id: 'hongo', name: 'HONGO (CHAMPIÑÓN)', uni: false, txt: 'PLURICELULAR: SU CUERPO ESTÁ FORMADO POR MUCHAS CÉLULAS UNIDAS EN FILAMENTOS.', foto: 'pluri-hongo'},
];
const LEVELS = ['CÉLULA', 'TEJIDO', 'ÓRGANO', 'SISTEMA', 'ORGANISMO'];

function model(id) {
  const g = new THREE.Group();
  if (id === 'ameba') { const geo = new THREE.SphereGeometry(0.8, 40, 28); wobble(geo, 0.28, 1.4, 3); mesh(geo, jelly(0x5ad6c0, 0.7), g, {cast: false}); sph(0.25, bio(0x6a4cd8), g, {pos: [-0.1, 0.05, 0.2]}, 20); sph(0.16, jelly(0xffffff, 0.8), g, {pos: [0.35, -0.1, 0.35]}, 14); }
  else if (id === 'paramecio') { const b = sph(0.9, jelly(0xa9d86a, 0.7), g, {scale: [1.5, 0.6, 0.6], cast: false}, 32); for (let i = 0; i < 40; i++) { const a = i * 0.5, x = Math.cos(a) * 1.3, y = Math.sin(a) * 0.5, z = Math.sin(i * 1.7) * 0.5; mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 4), std(0xe0ffb0), g, {pos: [x * 0.97, y, z * 0.97], rot: [0, 0, a + 1.4], cast: false}); } sph(0.18, bio(0x6a4cd8), g, {pos: [0.2, 0, 0.1]}, 14); }
  else if (id === 'levadura') { sph(0.55, jelly(0xe6b866, 0.85), g, {scale: [1.1, 1, 1], pos: [-0.2, 0, 0]}, 28); sph(0.34, jelly(0xe6b866, 0.85), g, {pos: [0.55, 0.3, 0]}, 24); sph(0.12, bio(0x8a5a22), g, {pos: [-0.2, 0, 0.3]}, 12); }
  else if (id === 'bacteria') { const c = new THREE.CapsuleGeometry(0.3, 1.0, 8, 20); c.rotateZ(Math.PI / 2); mesh(c, jelly(0x8a5ac8, 0.8), g, {cast: false}); tube([[0.6, 0, 0], [1.1, 0.3, 0], [1.5, -0.2, 0], [1.9, 0.2, 0]].map((p) => new THREE.Vector3(...p)), 0.03, std(0xc8a8ff), g, {cast: false}, 30, 6); }
  else if (id === 'persona') { const sk = std(0xe8b48c, {roughness: 0.6}), cl = std(0x3a7bff, {roughness: 0.6}); sph(0.3, sk, g, {pos: [0, 1.75, 0]}, 20); cyl(0.32, 0.38, 0.9, cl, g, {pos: [0, 1.05, 0]}, 16); cyl(0.12, 0.1, 0.8, sk, g, {pos: [-0.5, 1.1, 0], rot: [0, 0, 0.2]}, 10); cyl(0.12, 0.1, 0.8, sk, g, {pos: [0.5, 1.1, 0], rot: [0, 0, -0.2]}, 10); cyl(0.14, 0.12, 0.9, std(0x2a2f55), g, {pos: [-0.17, 0.2, 0]}, 10); cyl(0.14, 0.12, 0.9, std(0x2a2f55), g, {pos: [0.17, 0.2, 0]}, 10); g.position.y = -0.4; g.scale.setScalar(0.95); }
  else if (id === 'gato') { const f = std(0xff9a3a, {roughness: 0.8}); sph(0.5, f, g, {pos: [0, 0.6, 0], scale: [1.5, 0.8, 0.8]}, 24); sph(0.32, f, g, {pos: [0.8, 0.95, 0]}, 20); box(0.12, 0.2, 0.1, f, g, {pos: [0.9, 1.3, 0.15]}); box(0.12, 0.2, 0.1, f, g, {pos: [0.9, 1.3, -0.15]}); for (const x of [-0.5, 0.45]) for (const z of [-0.2, 0.2]) cyl(0.08, 0.08, 0.5, f, g, {pos: [x, 0.15, z]}, 8); tube([[-0.8, 0.7, 0], [-1.2, 1.0, 0], [-1.3, 1.5, 0]].map((p) => new THREE.Vector3(...p)), 0.07, f, g, {}, 20, 8); }
  else if (id === 'planta') { cyl(0.45, 0.35, 0.5, std(0xc0653a), g, {pos: [0, 0.25, 0]}, 20); cyl(0.07, 0.07, 1.3, std(0x3fa84a), g, {pos: [0, 1.1, 0]}, 8); for (let i = 0; i < 6; i++) { const a = i * 1.05; sph(0.4, std(0x3fbf4a, {roughness: 0.6}), g, {pos: [Math.cos(a) * 0.5, 1.2 + (i % 3) * 0.25, Math.sin(a) * 0.5], scale: [1, 0.2, 0.55], rot: [0, -a, 0.3]}, 14); } }
  else { cyl(0.18, 0.22, 0.9, std(0xf4e9d4), g, {pos: [0, 0.45, 0]}, 16); const cap = sph(0.8, std(0xd8453a), g, {pos: [0, 1.0, 0], scale: [1, 0.6, 1]}, 28); for (let i = 0; i < 8; i++) { const a = i * 2.4; sph(0.09, std(0xffffff), g, {pos: [Math.cos(a) * 0.5, 1.28 - (i % 3) * 0.08, Math.sin(a) * 0.5], scale: [1, 0.5, 1]}, 8); } }
  return g;
}

export function createUnipluri() {
  const scene = newScene(0x0d1240, [32, 90]);
  scene.add(new THREE.HemisphereLight(0xd6e0ff, 0x1a1040, 0.9)); keyLight(scene, {pos: [3, 10, 8], intensity: 2.0, area: 14});
  const gt = gridTex('#0f1655', '#2d57c4', 16); gt.repeat.set(4, 3);
  mesh(new THREE.PlaneGeometry(40, 24), std(0xffffff, {map: gt, roughness: 0.4, metalness: 0.4}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  const S = {sel: null, placed: {}, tries: 0, done: false, viewed: new Set()};
  const bins = {uni: new THREE.Group(), pluri: new THREE.Group()};
  bins.uni.position.set(-6, 0, -2.5); bins.pluri.position.set(6, 0, -2.5);
  [['uni', 0x4de6c8, 'UNICELULARES'], ['pluri', 0xffb14a, 'PLURICELULARES']].forEach(([k, c, t]) => { const b = bins[k]; scene.add(b); box(5, 0.3, 4, std(0x1a2260, {roughness: 0.4, metalness: 0.5}), b, {pos: [0, 0.15, 0]}); mesh(new THREE.TorusGeometry(2.4, 0.05, 8, 48), emis(c, 1.5), b, {pos: [0, 0.32, 0], rot: [Math.PI / 2, 0, 0], cast: false, scale: [1, 0.8, 1]}); addLabel(() => b.position.clone().add(new THREE.Vector3(0, 3.8, 0)), t, 'tag'); });
  const tokens = ORG.map((o, i) => { const g = new THREE.Group(); const x = -7 + i * 2.0; g.userData = {id: o.id, home: new THREE.Vector3(x, 0.4, 3.6)}; g.position.copy(g.userData.home); scene.add(g); cyl(0.85, 0.95, 0.2, metal(0x30365e, 0.3), g, {pos: [0, -0.3, 0]}, 24); const m = model(o.id); m.scale.setScalar(0.75); g.add(m); g.userData.model = m; const hit = mesh(new THREE.SphereGeometry(1.2, 10, 8), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), g, {pos: [0, 0.6, 0], cast: false, receive: false}); hit.userData.tok = o.id; return g; });
  const tokOf = (id) => tokens.find((t) => t.userData.id === id);
  const tagSel = addLabel(() => { const t = S.sel && tokOf(S.sel); return t ? t.position.clone().add(new THREE.Vector3(0, 2.3, 0)) : new THREE.Vector3(0, 99, 0); }, '', 'tag');
  const sideWrap = h('div', {class: 'ctl'}); const orgWrap = h('div', {class: 'ctl'}); const fbWrap = h('div', {class: 'ctl', 'aria-live': 'polite'});
  const select = (id) => {
    S.sel = id; S.viewed.add(id);
    const o = ORG.find((x) => x.id === id); nova.say(`${o.name}. ${o.txt}`, {id: 'o' + id});
    if (hasFoto(o.foto)) showFoto(o.foto, o.name); else hideFoto();
    if (S.viewed.size >= ORG.length) UI.reto('ver', '¡CONOCISTE LOS 8 SERES VIVOS!');
    renderSide(); tagSel.set(o.name);
  };
  const place = (id, kind) => {
    const o = ORG.find((x) => x.id === id), ok = (kind === 'uni') === o.uni;
    const t = tokOf(id);
    if (ok) {
      S.placed[id] = kind; const n = Object.values(S.placed).filter((v) => v === kind).length - 1;
      const b = bins[kind].position, to = new THREE.Vector3(b.x - 1.6 + (n % 4) * 1.1, 0.6, b.z + (Math.floor(n / 4) - 0.2) * 1.3);
      const from = t.position.clone(); tween(0.7, (k) => t.position.lerpVectors(from, to, k)); t.scale.setScalar(0.55);
      sfx.win && sfx.win(); fb(`¡BIEN! ${o.name} ES ${o.uni ? 'UNICELULAR' : 'PLURICELULAR'}: ${o.uni ? 'TODO SU CUERPO ES UNA SOLA CÉLULA.' : 'SU CUERPO TIENE MUCHAS CÉLULAS ORGANIZADAS.'}`);
      if (Object.keys(S.placed).length === ORG.length) { S.done = true; UI.reto('clasif', '¡CLASIFICASTE A TODOS!'); fb('¡CLASIFICASTE A TODOS LOS SERES VIVOS!'); }
    } else { S.tries++; const from = t.position.clone(); tween(0.5, (k) => t.position.lerpVectors(from, t.userData.home, k)); fb(`CASI. PENSÁ: ${o.name} ${o.uni ? 'TIENE UNA SOLA CÉLULA' : 'TIENE MUCHAS CÉLULAS'}. PROBÁ EN EL OTRO LADO.`); }
    renderSide();
  };
  const fb = (s) => { fbWrap.textContent = s; nova.say(s, {id: 'fb' + Math.random()}); };
  const renderSide = () => {
    sideWrap.replaceChildren(h('div', {class: 'lab'}, h('span', {}, 'SERES VIVOS')));
    const g = h('div', {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.3rem'}});
    ORG.forEach((o) => g.append(h('button', {class: 'btn', type: 'button', 'aria-pressed': String(S.sel === o.id), disabled: !!S.placed[o.id], style: {fontSize: '.72rem', padding: '.4rem .2rem'}, onClick: () => select(o.id)}, o.name + (S.placed[o.id] ? ' ✓' : ''))));
    sideWrap.append(g);
    if (S.sel && !S.placed[S.sel]) sideWrap.append(h('div', {class: 'lab', style: {marginTop: '.5rem'}}, h('span', {}, `MOVER ${ORG.find((x) => x.id === S.sel).name} A…`)), h('div', {class: 'ctl row'}, h('button', {class: 'btn primary', onClick: () => place(S.sel, 'uni')}, 'UNICELULARES'), h('button', {class: 'btn primary', onClick: () => place(S.sel, 'pluri')}, 'PLURICELULARES')));
    orgWrap.replaceChildren(h('div', {class: 'lab'}, h('span', {}, 'ORGANIZACIÓN DE UN PLURICELULAR')), h('p', {style: {margin: 0, fontWeight: 800, textTransform: 'uppercase'}}, LEVELS.join(' → ')), h('p', {style: {margin: '.2rem 0 0', textTransform: 'uppercase'}}, 'UN UNICELULAR ES UNA CÉLULA QUE HACE TODO SOLA.'));
  };
  let drag = null;
  const mod = {
    title: 'UNICELULARES Y PLURICELULARES', scene,
    nova: 'ARRASTRÁ CADA SER VIVO A SU GRUPO: UNICELULARES O PLURICELULARES. TAMBIÉN PODÉS USAR LOS BOTONES.',
    consigna: 'CLASIFICÁ LOS 8 SERES VIVOS.',
    cam: {pos: [0, 6.5, 15.5], from: [0, 10, 22], target: [0, 1.0, 0.5], minD: 8, maxD: 28, minPolar: 0.6, maxPolar: 1.5, orbit: true},
    retos: [{id: 'ver', text: 'CONOCÉ LOS 8 SERES VIVOS'}, {id: 'clasif', text: 'CLASIFICÁ TODOS: UNICELULARES Y PLURICELULARES'}],
    hints: ['ELEGÍ UN SER VIVO Y LEÉ SU DESCRIPCIÓN.', 'UNICELULAR: SU CUERPO ES UNA SOLA CÉLULA. PLURICELULAR: TIENE MUCHAS.', 'ARRASTRALO HASTA LA PLATAFORMA CORRECTA O USÁ LOS BOTONES.'],
    controls: () => [{k: 'node', el: sideWrap}, {k: 'node', el: fbWrap}, {k: 'node', el: orgWrap}, {k: 'btn', label: 'EMPEZAR DE NUEVO', onClick: () => { Object.keys(S.placed).forEach((k) => delete S.placed[k]); S.done = false; tokens.forEach((t) => { t.position.copy(t.userData.home); t.scale.setScalar(1); }); fbWrap.textContent = ''; renderSide(); }}],
    onDown(ray) { const hit = pick(tokens, true, ray); if (!hit) return false; let o = hit.object; while (o && !o.userData.id) o = o.parent; if (!o || S.placed[o.userData.id]) return false; drag = o; select(o.userData.id); return true; },
    onMove(ray) { if (!drag) return; const p = rayPlane(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.2, 0), ray); if (p) drag.position.set(clamp(p.x, -10, 10), 1.4, clamp(p.z, -4, 6)); },
    onUp() { if (!drag) return; const d = drag; drag = null; const x = d.position.x; if (x < -3.5) place(d.userData.id, 'uni'); else if (x > 3.5) place(d.userData.id, 'pluri'); else tween(0.4, (k) => d.position.lerp(d.userData.home, k)); },
    onHover(ray) { return !!pick(tokens, true, ray); },
    update(dt, t) { tokens.forEach((k, i) => { if (!S.placed[k.userData.id] && k !== drag) k.userData.model.rotation.y = t * 0.6 + i; }); },
    exit() { hideFoto(); },
    describe: () => `Clasificación: ${Object.keys(S.placed).length} de ${ORG.length} ubicados.\nUnicelulares: ${ORG.filter((o) => o.uni).map((o) => o.name).join(', ')}. Pluricelulares: ${ORG.filter((o) => !o.uni).map((o) => o.name).join(', ')}.\nOrganización: ${LEVELS.join(' → ')}.\nSin ubicar: ${ORG.filter((o) => !S.placed[o.id]).map((o) => o.name).join(', ') || 'ninguno'}.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 140"><text x="100" y="20" fill="#4de6c8" font-size="13" font-weight="800" text-anchor="middle">UNICELULARES</text><text x="300" y="20" fill="#ffb14a" font-size="13" font-weight="800" text-anchor="middle">PLURICELULARES</text>${ORG.map((o, i) => `<text x="${o.uni ? 100 : 300}" y="${42 + (i % 4) * 22}" fill="#fff" font-size="12" font-weight="800" text-anchor="middle">${S.placed[o.id] ? o.name : '—'}</text>`).join('')}</svg>`,
  };
  mod.test = {S, place, select, ORG, tokOf};
  renderSide();
  return mod;
}
