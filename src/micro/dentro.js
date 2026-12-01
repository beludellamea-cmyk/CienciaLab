// MICROVERSO · Experimento 5: Dentro de la célula. Recorrido inmersivo con animaciones de las funciones de cada orgánulo.
import * as THREE from 'three';
import {E, newScene, addLabel, tween, fly} from '../core/engine.js';
import {mesh, sph, std, emis, keyLight, glowSprite, Swarm, setOpacity} from '../lib/gfx.js';
import {h, clamp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {buildCell, INFO, highlight} from './cellkit.js';

const P = (x, y, z) => new THREE.Vector3(x, y, z);
// Cada estación: orgánulo, texto narrado y flujos de partículas [desde, hacia, color, etiqueta] en coordenadas de la célula (puntos relativos al orgánulo).
const STAGES = [
  {id: 'nucleo', title: 'EL NÚCLEO ENVÍA INSTRUCCIONES', say: 'EL NÚCLEO GUARDA EL ADN. DE ALLÍ SALEN COPIAS DE LAS INSTRUCCIONES HACIA LOS RIBOSOMAS.', off: [0, 0, 0], dist: 5.2, flows: [{a: P(0.9, 0, 0), b: P(-1.4, -1.8, 0.8), c: 0xb59bff, k: 'MENSAJE (ARN)'}]},
  {id: 'membrana', title: 'LA MEMBRANA DEJA PASAR', say: 'LA MEMBRANA CONTROLA QUÉ ENTRA Y QUÉ SALE: ENTRAN NUTRIENTES Y SALEN DESECHOS.', off: [-1.2, 1.2, 3.1], dist: 5, flows: [{a: P(0, 2, 7), b: P(0, -0.5, 0.4), c: 0x62ff9a, k: 'NUTRIENTES ↓'}, {a: P(0.4, -0.2, 0.2), b: P(1.2, 2.4, 7), c: 0xff8a5a, k: 'DESECHOS ↑', n: 5}]},
  {id: 'mitocondria', title: 'LA MITOCONDRIA HACE ENERGÍA', say: 'LA MITOCONDRIA USA GLUCOSA Y OXÍGENO PARA FABRICAR ATP, LA ENERGÍA QUE USA TODA LA CÉLULA.', off: [0, 0, 0], dist: 4, which: 1, flows: [{a: P(-2, 1.2, 0.8), b: P(0, 0, 0), c: 0xffd84a, k: 'GLUCOSA'}, {a: P(-2, -1.4, 0.8), b: P(0, 0, 0), c: 0x4db8ff, k: 'OXÍGENO', n: 6}, {a: P(0, 0, 0), b: P(2.4, 1.4, 1.4), c: 0xff6a2b, k: 'ATP (ENERGÍA)', n: 10}]},
  {id: 'ribosoma', title: 'LOS RIBOSOMAS FABRICAN PROTEÍNAS', say: 'LOS RIBOSOMAS LEEN LAS INSTRUCCIONES Y UNEN PIEZAS PEQUEÑAS PARA ARMAR PROTEÍNAS.', off: [0, 0, 0], dist: 5, flows: [{a: P(-2.3, -2.2, 0), b: P(-1.2, -1.4, 0.4), c: 0xffffff, k: 'PIEZAS (AMINOÁCIDOS)', n: 10}], chain: true},
  {id: 'golgi', title: 'EL GOLGI EMPAQUETA Y ENVÍA', say: 'EL GOLGI RECIBE PROTEÍNAS, LAS EMPAQUETA EN BOLSITAS Y LAS ENVÍA ADENTRO O AFUERA DE LA CÉLULA.', off: [0, 0, 0], dist: 4.4, flows: [{a: P(-2.4, -0.4, -1.6), b: P(0, 0, 0), c: 0x4d8bff, k: 'DESDE EL RETÍCULO', n: 6}, {a: P(0, 0, 0), b: P(2.2, 2, 1.0), c: 0xffc23a, k: 'ENVÍO', n: 8}]},
  {id: 'cloroplasto', title: 'LOS CLOROPLASTOS HACEN FOTOSÍNTESIS', say: 'LOS CLOROPLASTOS USAN LUZ, AGUA Y DIÓXIDO DE CARBONO PARA FABRICAR ALIMENTO Y LIBERAR OXÍGENO.', off: [0, 0, 0], dist: 4, which: 0, flows: [{a: P(1.5, 4, 3), b: P(0, 0, 0), c: 0xfff3a0, k: 'LUZ', n: 8}, {a: P(-2.4, 0, 1.2), b: P(0, 0, 0), c: 0x6fd0ff, k: 'AGUA Y CO₂', n: 8}, {a: P(0, 0, 0), b: P(1.5, -2.0, 2.4), c: 0xff9a1a, k: 'ALIMENTO (GLUCOSA)', n: 6}, {a: P(0, 0, 0), b: P(-0.8, 2.4, 2.4), c: 0x4dff9a, k: 'OXÍGENO', n: 6}]},
];

export function createDentro() {
  const scene = newScene(0x0b0626, [26, 70]);
  scene.add(new THREE.HemisphereLight(0xcdbbff, 0x1a0a30, 1.0));
  keyLight(scene, {pos: [5, 9, 8], intensity: 2.0, area: 14, color: 0xfff0ff});
  const S = {i: 0, seen: new Set(), kind: 'vegetal', mode: 'guiado'};
  const cell = buildCell('vegetal'); scene.add(cell.root);
  Object.values(cell.parts).forEach((p) => { if (p.shell) setOpacity(p.group, 0.12); });
  const N = 90; const pm = new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}); const sw = new Swarm(N, new THREE.SphereGeometry(0.11, 10, 8), pm, scene);
  const chain = []; for (let i = 0; i < 12; i++) chain.push(sph(0.1, std(0xffffff, {emissive: 0xaaaaff, emissiveIntensity: 0.6}), scene, {cast: false}, 10));
  const tagL = addLabel(() => tagL.pos || P(0, 99, 0), '', 'tag');
  const cc = new THREE.Color();
  let focusPos = P(0, 0, 0);
  const stage = () => STAGES[S.i];
  const partPos = (st) => { const p = cell.parts[st.id]; let o = p.group; if (st.which !== undefined && p.multi) o = p.group.children[st.which]; const w = new THREE.Vector3(); o.getWorldPosition(w); return w; };
  const go = (i, quiet) => {
    if (S.sel) highlight(cell.parts[S.sel], false);
    S.i = clamp(i, 0, STAGES.length - 1); const st = stage(); S.sel = st.id; highlight(cell.parts[st.id], true, 0.5);
    focusPos = partPos(st);
    fly(focusPos.clone().add(P(0, 0.4, st.dist + 0.5)), focusPos, 1.3);
    S.seen.add(st.id);
    UI.set('est', S.i); renderStations();
    if (!quiet) nova.say(`${st.title}. ${st.say}`, {id: 'e' + st.id});
    if (S.seen.size >= STAGES.length) UI.reto('todos', '¡VISITASTE TODOS LOS ORGÁNULOS!');
    if (S.seen.has('mitocondria')) UI.reto('mito', '¡VISTE CÓMO SE HACE LA ENERGÍA!');
    if (S.seen.has('cloroplasto')) UI.reto('foto', '¡VISTE LA FOTOSÍNTESIS!');
  };
  const wrap = h('div', {class: 'ctl'});
  const renderStations = () => {
    wrap.replaceChildren(h('div', {class: 'lab'}, h('span', {}, `ESTACIÓN ${S.i + 1} DE ${STAGES.length}`)), h('p', {style: {fontWeight: 800, margin: '.2rem 0', color: '#ffe14a', textTransform: 'uppercase'}}, stage().title), h('p', {style: {margin: '0 0 .5rem', textTransform: 'uppercase'}}, stage().say));
    const g = h('div', {style: {display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '.35rem'}});
    STAGES.forEach((s, i) => g.append(h('button', {class: 'btn', type: 'button', 'aria-pressed': String(i === S.i), style: {fontSize: '.72rem', padding: '.4rem .2rem'}, onClick: () => go(i)}, INFO[s.id].name.split(' ')[0])));
    wrap.append(g);
  };
  const mod = {
    title: 'DENTRO DE LA CÉLULA', scene,
    nova: 'ENTRAMOS A LA CÉLULA. VISITÁ CADA ESTACIÓN Y MIRÁ QUÉ HACE CADA ORGÁNULO.',
    consigna: 'RECORRÉ LAS 6 ESTACIONES CON SIGUIENTE O ELEGÍ UNA.',
    cam: {pos: [0, 1.5, 6], from: [6, 6, 20], target: [0, 0, 0], minD: 2, maxD: 26, minPolar: 0.05, maxPolar: 3.1, orbit: true},
    retos: [{id: 'todos', text: 'VISITÁ LAS 6 ESTACIONES'}, {id: 'mito', text: 'MIRÁ CÓMO LA MITOCONDRIA HACE ENERGÍA'}, {id: 'foto', text: 'MIRÁ LA FOTOSÍNTESIS EN EL CLOROPLASTO'}],
    hints: ['APRETÁ SIGUIENTE PARA IR A LA PRÓXIMA ESTACIÓN.', 'LAS PELOTITAS DE COLORES MUESTRAN QUÉ ENTRA Y QUÉ SALE EN CADA ORGÁNULO.', 'PODÉS GIRAR LA CÁMARA ARRASTRANDO.'],
    controls: () => [
      {k: 'row', items: [{label: '◀ ANTERIOR', onClick: () => go(S.i - 1)}, {label: 'SIGUIENTE ▶', primary: true, onClick: () => go(S.i + 1)}]},
      {k: 'node', el: wrap},
      {k: 'node', el: h('p', {style: {fontSize: '.78rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'ANIMACIONES DIDÁCTICAS: SIMPLIFICAN PROCESOS MUY COMPLEJOS Y NO ESTÁN A ESCALA.')},
    ],
    update(dt, t) {
      cell.update(t);
      const st = stage(); let n = 0;
      const base = focusPos;
      (st.flows || []).forEach((f, fi) => {
        const cnt = f.n || 8;
        const tgtCol = cc.setHex(f.c);
        for (let k = 0; k < cnt && n < N; k++) {
          const u = (t * 0.22 + k / cnt + fi * 0.13) % 1;
          const A = f.a.clone(), B = f.b.clone();
          const isAbs = f.a.length() > 3 && st.id === 'membrana';
          const a = isAbs ? A : base.clone().add(A), b = isAbs ? B : base.clone().add(B);
          const q = a.clone().lerp(b, u); q.y += Math.sin(u * Math.PI) * 0.35 * Math.sin(k * 2.1 + t);
          sw.set(n, q.x, q.y, q.z, 0.8 + 0.3 * Math.sin(u * Math.PI)); sw.color(n, tgtCol); n++;
        }
      });
      while (n < N) sw.set(n++, 0, -99, 0, 0);
      sw.commit();
      chain.forEach((c, i) => { c.visible = !!st.chain; if (st.chain) { const k = Math.min(1, (t * 0.4) % 1.6); const on = i < Math.floor(k * 12); c.visible = on; c.position.copy(base).add(P(-1.1 + i * 0.16, -1.2 + Math.sin(i * 0.9 + t) * 0.12 + 0.2, 0.5 + Math.cos(i * 0.9) * 0.1)); } });
      tagL.pos = base.clone().add(P(0, 1.5, 0)); tagL.set(INFO[st.id].name);
    },
    describe: () => `Estación ${S.i + 1} de ${STAGES.length}: ${stage().title}. ${stage().say}\nEstaciones: ${STAGES.map((s) => INFO[s.id].name).join(', ')}.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 ${STAGES.length * 26 + 10}" role="img" aria-label="Estaciones">${STAGES.map((s, i) => `<circle cx="20" cy="${22 + i * 26}" r="9" fill="#${(i === S.i ? 0xffe14a : INFO[s.id].color).toString(16).padStart(6, '0')}"/><text x="40" y="${27 + i * 26}" fill="#fff" font-size="13" font-weight="800">${s.title}</text>`).join('')}</svg>`,
  };
  mod.test = {S, go, STAGES};
  renderStations();
  setTimeout(() => go(0, true), 50);
  return mod;
}
