// MICROVERSO · Explorador celular 3D: célula animal y vegetal con rotación, zoom, vistas, corte, explosionado y selección de orgánulos.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, tween, fly} from '../core/engine.js';
import {mesh, std, keyLight, glowSprite, gridTex, setOpacity} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {buildCell, INFO, highlight} from './cellkit.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createExplorador(startKind = 'animal') {
  const scene = newScene(0x120a2e, [34, 90]);
  scene.add(new THREE.HemisphereLight(0xcdbbff, 0x1a0a30, 0.9));
  const key = keyLight(scene, {pos: [5, 9, 8], intensity: 2.0, area: 12, color: 0xfff0ff});
  const rim = new THREE.DirectionalLight(0x7fe6ff, 1.0); rim.position.set(-8, 3, -6); scene.add(rim);
  mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({color: 0x1a1048, roughness: 0.4, metalness: 0.5}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -4.8, 0], cast: false});
  const S = {kind: startKind, sel: null, explode: 0, cut: false, auto: true, light: 1, iso: false, visited: new Set(), explored: false, kinds: new Set([startKind]), views: new Set()};
  E.renderer.localClippingEnabled = true;
  const holder = new THREE.Group(); scene.add(holder);
  let cell = null, labelEl = null, listWrap = h('div', {class: 'ctl'}), infoEl = h('div', {class: 'ctl', 'aria-live': 'polite'});

  const setKind = (k, silent) => {
    S.kind = k; S.kinds.add(k); S.sel = null; S.explode = 0; S.cut = false;
    if (cell) holder.remove(cell.root);
    cell = buildCell(k); holder.add(cell.root); applyExplode(0); cell.setCut(false);
    renderList(); renderInfo(); UI.set('explode', 0); UI.set('cut', false); UI.set('kind', k);
    if (!silent) fly(new THREE.Vector3(0, 2, k === 'animal' ? 14.5 : 18), new THREE.Vector3(0, 0, 0), 1.0);
    if (S.kinds.size === 2) UI.reto('dos', '¡COMPARASTE LAS DOS CÉLULAS!');
    if (!silent) nova.say(k === 'animal' ? 'ESTA ES UNA CÉLULA ANIMAL. NO TIENE PARED NI CLOROPLASTOS.' : 'ESTA ES UNA CÉLULA VEGETAL. TIENE PARED, VACUOLA GRANDE Y CLOROPLASTOS.', {id: 'k' + k});
  };
  const applyExplode = (v) => {
    S.explode = v;
    Object.values(cell.parts).forEach((p) => { if (p.shell) { setOpacity(p.group, 1 - v * 0.85); p.group.visible = v < 0.97 || p.id === 'nucleo'; p.group.position.copy(p.home); } else p.group.position.copy(p.home).lerp(p.ex, v); });
  };
  const select = (id) => {
    if (S.sel) highlight(cell.parts[S.sel], false);
    S.sel = id;
    Object.values(cell.parts).forEach((p) => { p.group.traverse((o) => { if (o.isMesh && o.material.transparent) { if (o.userData._o === undefined) o.userData._o = o.material.opacity; } }); });
    if (id) {
      const p = cell.parts[id]; highlight(p, true, 0.8); S.visited.add(id + S.kind);
      const total = cell.order.length;
      if (cell.order.filter((i) => S.visited.has(i + S.kind)).length >= total - 1) UI.reto('todos', '¡CONOCISTE TODOS LOS ORGÁNULOS!');
      nova.say(`${p.name}. ${p.fn}`, {id: 'p' + id});
      const wp = new THREE.Vector3(); p.group.getWorldPosition(wp);
      labelEl.fn = () => wp;
      fly(wp.clone().add(new THREE.Vector3(0, 0.5, 7.5)), wp, 1.0);
    }
    renderList(); renderInfo();
  };
  const renderList = () => {
    listWrap.replaceChildren(h('div', {class: 'lab'}, h('span', {}, 'ORGÁNULOS')));
    const grid = h('div', {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.35rem'}});
    cell.order.forEach((id) => grid.append(h('button', {class: 'btn', type: 'button', 'aria-pressed': String(S.sel === id), style: {fontSize: '.78rem', padding: '.45rem .4rem'}, onClick: () => { sfx.click(); select(S.sel === id ? null : id); }}, INFO[id].name)));
    listWrap.append(grid);
  };
  const renderInfo = () => {
    infoEl.replaceChildren();
    if (!S.sel) { infoEl.append(h('p', {style: {margin: 0, textTransform: 'uppercase', fontWeight: 700}}, 'TOCÁ UN ORGÁNULO EN LA CÉLULA O EN LA LISTA.')); return; }
    const p = cell.parts[S.sel];
    infoEl.append(h('p', {style: {margin: 0, fontWeight: 800, color: '#ffe14a', textTransform: 'uppercase'}}, p.name), h('p', {style: {margin: '.2rem 0 0', textTransform: 'uppercase'}}, p.fn));
  };
  const view = (name) => {
    S.views.add(name); if (S.views.size >= 3) UI.reto('vistas', '¡MIRASTE LA CÉLULA DESDE 3 LADOS!');
    const d = S.kind === 'animal' ? 13 : 15;
    const P = {superior: [0, d, 0.01], frontal: [0, 0, d], lateral: [d, 0, 0]}[name];
    fly(new THREE.Vector3(...P), new THREE.Vector3(0, 0, 0), 1.0); S.auto = false; UI.set('auto', false);
  };
  const mod = {
    title: 'EXPLORADOR CELULAR 3D', scene,
    nova: 'GIRÁ LA CÉLULA, ACERCATE, CORTALA Y ABRILA. TOCÁ CADA ORGÁNULO PARA CONOCERLO.',
    consigna: 'TOCÁ UN ORGÁNULO. USÁ CORTE Y ABRIR PARA VER ADENTRO.',
    cam: {pos: [0, 2, 14.5], from: [4, 5, 22], target: [0, 0, 0], minD: 4, maxD: 30, minPolar: 0.05, maxPolar: 3.1, orbit: true},
    retos: [
      {id: 'todos', text: 'CONOCÉ CASI TODOS LOS ORGÁNULOS'},
      {id: 'abrir', text: 'ABRÍ LA CÉLULA EN PIEZAS Y VOLVÉ A ARMARLA'},
      {id: 'corte', text: 'HACÉ UN CORTE Y MIRÁ ADENTRO'},
      {id: 'vistas', text: 'MIRÁ LA CÉLULA DESDE ARRIBA, DE FRENTE Y DE COSTADO'},
      {id: 'dos', text: 'COMPARÁ LA CÉLULA ANIMAL Y LA VEGETAL'},
    ],
    hints: ['ARRASTRÁ PARA GIRAR. LA RUEDA O DOS DEDOS HACEN ZOOM.', 'APRETÁ UN ORGÁNULO PARA VER SU NOMBRE Y PARA QUÉ SIRVE.', 'ABRIR SEPARA LAS PIEZAS. CORTE SACA UNA MITAD PARA MIRAR ADENTRO.'],
    controls: () => [
      {k: 'seg', id: 'kind', label: 'CÉLULA', value: S.kind, options: [{v: 'animal', label: 'ANIMAL'}, {v: 'vegetal', label: 'VEGETAL'}], onChange: (v) => setKind(v)},
      {k: 'row', items: [{label: 'ARRIBA', onClick: () => view('superior')}, {label: 'FRENTE', onClick: () => view('frontal')}, {label: 'LADO', onClick: () => view('lateral')}]},
      {k: 'slider', id: 'explode', label: 'ABRIR EN PIEZAS (EXPLOSIONADO)', min: 0, max: 100, step: 1, value: 0, unit: '%', onInput: (v) => { applyExplode(v / 100); if (v > 60) S.explored = true; if (v < 5 && S.explored) UI.reto('abrir', '¡ABRISTE Y VOLVISTE A ARMAR LA CÉLULA!'); }},
      {k: 'row', items: [{label: 'ABRIR / ARMAR', primary: true, onClick: () => { const a = S.explode, b = a > 0.5 ? 0 : 1; tween(1.4, (k) => { applyExplode(a + (b - a) * k); UI.set('explode', Math.round((a + (b - a) * k) * 100)); }, ease); if (b) { S.explored = true; fly(new THREE.Vector3(0, 3, S.kind === 'animal' ? 20 : 24), new THREE.Vector3(0, 0, 0), 1.2); } else if (S.explored) setTimeout(() => UI.reto('abrir', '¡ABRISTE Y VOLVISTE A ARMAR LA CÉLULA!'), 1500); }}]},
      {k: 'toggle', id: 'cut', label: 'CORTE TRANSVERSAL', value: S.cut, onChange: (v) => { S.cut = v; cell.setCut(v, 0); if (v) { UI.reto('corte', '¡MIRASTE ADENTRO!'); fly(new THREE.Vector3(12, 3, 9), new THREE.Vector3(0, 0, 0), 1.0); } }},
      {k: 'toggle', id: 'auto', label: 'GIRAR SOLA', value: S.auto, onChange: (v) => { S.auto = v; }},
      {k: 'slider', id: 'light', label: 'ILUMINACIÓN', min: 30, max: 160, step: 5, value: 100, unit: '%', onInput: (v) => { S.light = v / 100; }},
      {k: 'node', el: listWrap}, {k: 'node', el: infoEl},
      {k: 'node', el: h('p', {style: {fontSize: '.78rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'MODELO 3D DIDÁCTICO: LOS ORGÁNULOS NO ESTÁN A ESCALA NI EN SU POSICIÓN EXACTA.')},
    ],
    onClick(ray) {
      const hit = pick([cell.root], true, ray); if (!hit) { if (S.sel) select(null); return; }
      let o = hit.object; let id = null; while (o) { if (o.userData.part) { id = o.userData.part; break; } o = o.parent; }
      // las capas externas se eligen sólo si no hay orgánulo debajo
      const all = ray.intersectObject(cell.root, true).filter((x) => x.object.visible !== false && x.object.userData.part);
      const inner = all.find((x) => !cell.parts[x.object.userData.part]?.shell);
      id = (inner || all[0])?.object.userData.part;
      if (id) { sfx.click(); select(id); }
    },
    onHover(ray) { return !!pick([cell.root], true, ray); },
    update(dt, t) {
      cell.update(t);
      if (S.auto && !E.flying) holder.rotation.y += dt * 0.25;
      key.intensity = 2.0 * S.light; rim.intensity = S.light;
      if (labelEl) labelEl.set(S.sel ? INFO[S.sel].name : '');
    },
    exit() { E.renderer.localClippingEnabled = false; },
    describe: () => `Célula ${S.kind}. Orgánulos: ${cell.order.map((i) => INFO[i].name).join(', ')}.\n${S.sel ? INFO[S.sel].name + ': ' + INFO[S.sel].fn : 'Ningún orgánulo seleccionado.'}\nAbierta en piezas: ${Math.round(S.explode * 100)} %. Corte: ${S.cut ? 'sí' : 'no'}.`,
    svg2d: () => { const ids = cell.order; return `<svg class="diag" viewBox="0 0 400 ${20 + ids.length * 26}" role="img" aria-label="Lista de orgánulos">${ids.map((id, i) => `<circle cx="20" cy="${22 + i * 26}" r="8" fill="#${INFO[id].color.toString(16).padStart(6, '0')}"/><text x="38" y="${27 + i * 26}" fill="#fff" font-size="13" font-weight="800">${INFO[id].name}</text>`).join('')}</svg>`; },
  };
  labelEl = addLabel(() => labelEl.fn ? labelEl.fn() : new THREE.Vector3(0, 99, 0), '', 'tag'); labelEl.fn = null;
  setKind(startKind, true);
  mod.test = {S, select, setKind, applyExplode, view, get cell() { return cell; }, ids: () => cell.order};
  return mod;
}
