// MICROVERSO · Experimento 6: Construí tu célula. Vista explosionada, encastre asistido, alternativa con botones, pista visual y reintentos sin penalización.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, tween, fly, project} from '../core/engine.js';
import {mesh, sph, std, keyLight, glowSprite, setOpacity, gridTex} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {buildCell, INFO, highlight} from './cellkit.js';

export function createConstrui(startKind = 'animal') {
  const scene = newScene(0x120a2e, [40, 100]);
  scene.add(new THREE.HemisphereLight(0xcdbbff, 0x1a0a30, 1.0)); keyLight(scene, {pos: [4, 9, 10], intensity: 2.0, area: 14});
  const S = {kind: startKind, placed: new Set(), tries: 0, hint: null, done: false, sel: null, builtKinds: new Set()};
  const holder = new THREE.Group(); scene.add(holder);
  let cell = null, pieces = [], ghost = null, drag = null;
  const wrap = h('div', {class: 'ctl'}), fbEl = h('div', {class: 'ctl', 'aria-live': 'polite', style: {minHeight: '2.4rem', fontWeight: 700, textTransform: 'uppercase'}});
  const tagG = addLabel(() => (S.hint && ghost ? ghost.position.clone().add(new THREE.Vector3(0, 1.2, 0)) : new THREE.Vector3(0, 99, 0)), 'AQUÍ VA', 'tag');
  const slots = () => cell.order.filter((id) => !cell.parts[id].shell);
  const fb = (s, say = true) => { fbEl.textContent = s; if (say) nova.say(s, {id: 'f' + Math.random()}); };

  const build = (kind) => {
    S.kind = kind; S.placed.clear(); S.done = false; S.hint = null; S.sel = null; if (cell) holder.remove(cell.root);
    cell = buildCell(kind); holder.add(cell.root);
    pieces = slots().map((id, i, arr) => {
      const p = cell.parts[id]; const a = (i / arr.length) * Math.PI * 2 + 0.4; const rad = kind === "animal" ? 6.0 : 7.4;
      p.start = new THREE.Vector3(Math.cos(a) * rad * 1.15, Math.sin(a) * rad * 0.6 + (kind === 'animal' ? 0 : 0), 1.5);
      p.group.position.copy(p.start); p.group.scale.setScalar(1.0); return p;
    });
    Object.values(cell.parts).forEach((p) => { if (p.shell) setOpacity(p.group, p.id === 'citoplasma' ? 0.1 : 0.22); });
    if (ghost) scene.remove(ghost); ghost = new THREE.Group(); ghost.visible = false; scene.add(ghost);
    mesh(new THREE.SphereGeometry(0.9, 24, 16), new THREE.MeshBasicMaterial({color: 0xffe14a, wireframe: true, transparent: true, opacity: 0.8, toneMapped: false}), ghost, {cast: false});
    S.builtKinds.add(kind); if (S.builtKinds.size === 2) UI.reto('dos', '¡ARMASTE LAS DOS CÉLULAS!');
    render(); UI.set('kind', kind);
  };
  const snap = (p) => {
    S.placed.add(p.id); highlight(p, false); const from = p.group.position.clone();
    tween(0.6, (k) => p.group.position.lerpVectors(from, p.home, k)); sfx.win && sfx.win();
    ghost.visible = false; S.hint = null;
    fb(`¡ENCASTRÓ! ${p.name}: ${p.fn}`);
    if (S.placed.size === 1) UI.reto('primera', '¡COLOCASTE LA PRIMERA PIEZA!');
    if (S.placed.size === pieces.length) { S.done = true; UI.reto('completa', '¡ARMASTE LA CÉLULA!'); fb('¡ARMASTE LA CÉLULA COMPLETA! CADA ORGÁNULO TIENE SU LUGAR Y SU FUNCIÓN.'); fly(new THREE.Vector3(0, 2, 15), new THREE.Vector3(0, 0, 0), 1.4); Object.values(cell.parts).forEach((q) => { if (q.shell) setOpacity(q.group, q.id === 'citoplasma' ? 0.14 : 0.3); }); }
    render();
  };
  const miss = (p) => {
    S.tries++; S.hint = p.id; ghost.position.copy(p.home); ghost.visible = true;
    const from = p.group.position.clone(); tween(0.5, (k) => p.group.position.lerpVectors(from, p.start, k));
    fb(`TODAVÍA NO. MIRÁ LA MARCA AMARILLA: AHÍ VA ${p.name}. PROBÁ DE NUEVO.`);
  };
  const render = () => {
    wrap.replaceChildren(h('div', {class: 'lab'}, h('span', {}, `PIEZAS COLOCADAS: ${S.placed.size} DE ${pieces.length}`)));
    const g = h('div', {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.3rem'}});
    pieces.forEach((p) => g.append(h('button', {class: 'btn', type: 'button', 'aria-pressed': String(S.sel === p.id), disabled: S.placed.has(p.id), style: {fontSize: '.72rem', padding: '.4rem .2rem'}, onClick: () => { S.sel = p.id; ghost.position.copy(p.home); ghost.visible = true; S.hint = p.id; highlight(p, true, 0.6); nova.say(`${p.name}. ${p.fn}`, {id: 'sel' + p.id}); render(); }}, p.name.split(' ').slice(0, 2).join(' ') + (S.placed.has(p.id) ? ' ✓' : ''))));
    wrap.append(g);
    if (S.sel && !S.placed.has(S.sel)) wrap.append(h('div', {class: 'ctl', style: {marginTop: '.4rem'}}, h('button', {class: 'btn primary', style: {width: '100%'}, onClick: () => { const p = cell.parts[S.sel]; S.sel = null; snap(p); }}, 'COLOCAR ESTA PIEZA (SIN ARRASTRAR)')));
  };
  const mod = {
    title: 'CONSTRUÍ TU CÉLULA', scene,
    nova: 'ARRASTRÁ CADA ORGÁNULO A SU LUGAR DENTRO DE LA CÉLULA. SI TE EQUIVOCÁS, TE MUESTRO DÓNDE VA.',
    consigna: 'ARRASTRÁ CADA PIEZA A SU LUGAR O USÁ LOS BOTONES.',
    cam: {pos: [0, 1.5, 17], from: [3, 5, 26], target: [0, 0, 0], minD: 8, maxD: 30, minPolar: 0.3, maxPolar: 2.6, orbit: true},
    retos: [{id: 'primera', text: 'COLOCÁ LA PRIMERA PIEZA'}, {id: 'completa', text: 'ARMÁ LA CÉLULA COMPLETA'}, {id: 'dos', text: 'ARMÁ LA ANIMAL Y LA VEGETAL'}],
    hints: ['ARRASTRÁ UNA PIEZA HACIA LA CÉLULA. SI NO PODÉS ARRASTRAR, ELEGILA EN LA LISTA Y APRETÁ "COLOCAR".', 'LA MARCA AMARILLA MUESTRA DÓNDE VA LA PIEZA.', 'PODÉS EQUIVOCARTE LAS VECES QUE QUIERAS: NO HAY PENALIDAD.'],
    controls: () => [
      {k: 'seg', id: 'kind', label: 'CÉLULA A ARMAR', value: S.kind, options: [{v: 'animal', label: 'ANIMAL'}, {v: 'vegetal', label: 'VEGETAL'}], onChange: (v) => build(v)},
      {k: 'node', el: wrap}, {k: 'node', el: fbEl},
      {k: 'row', items: [{label: 'PISTA', onClick: () => { const p = pieces.find((q) => !S.placed.has(q.id)); if (p) { S.hint = p.id; ghost.position.copy(p.home); ghost.visible = true; fb(`LA PIEZA ${p.name} VA EN LA MARCA AMARILLA.`); } }}, {label: 'EMPEZAR DE NUEVO', onClick: () => build(S.kind)}]},
    ],
    onDown(ray) {
      const hit = pick(pieces.filter((p) => !S.placed.has(p.id)).map((p) => p.group), true, ray); if (!hit) return false;
      let o = hit.object; while (o && !pieces.some((p) => p.group === o)) o = o.parent; if (!o) return false;
      drag = pieces.find((p) => p.group === o); S.sel = drag.id; highlight(drag, true, 0.5); nova.say(`${drag.name}.`, {id: 'd' + drag.id}); return true;
    },
    onMove(ray) { if (!drag) return; const n = E.camera.getWorldDirection(new THREE.Vector3()).negate(); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(0, 0, 0)); const out = new THREE.Vector3(); if (ray.ray.intersectPlane(pl, out)) drag.group.position.copy(out); },
    onUp() {
      if (!drag) return; const p = drag; drag = null; highlight(p, false);
      const a = project(p.group.position), b = project(p.home), dpx = Math.hypot(a.x - b.x, a.y - b.y);
      if (dpx < Math.max(70, E.h * 0.1)) snap(p); else if (project(p.group.position).x > 0 && p.group.position.length() < 3.2) miss(p); else { const from = p.group.position.clone(); tween(0.5, (k) => p.group.position.lerpVectors(from, p.start, k)); }
    },
    onHover(ray) { return !!pick(pieces.filter((p) => !S.placed.has(p.id)).map((p) => p.group), true, ray); },
    update(dt, t) { cell.update(t); ghost.scale.setScalar(1 + Math.sin(t * 5) * 0.12); pieces.forEach((p) => { if (!S.placed.has(p.id) && p !== drag) p.group.rotation.y = t * 0.4; }); },
    describe: () => `Armando una célula ${S.kind}. Colocadas: ${S.placed.size} de ${pieces.length}.\nFaltan: ${pieces.filter((p) => !S.placed.has(p.id)).map((p) => p.name).join(', ') || 'ninguna'}.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 ${pieces.length * 24 + 10}">${pieces.map((p, i) => `<circle cx="18" cy="${20 + i * 24}" r="8" fill="${S.placed.has(p.id) ? '#62ff9a' : '#444a78'}"/><text x="36" y="${25 + i * 24}" fill="#fff" font-size="13" font-weight="800">${p.name}</text>`).join('')}</svg>`,
  };
  build(startKind);
  mod.test = {S, snap: (id) => snap(cell.parts[id]), miss: (id) => miss(cell.parts[id]), build, get pieces() { return pieces; }};
  return mod;
}
