// MICROVERSO · Misión final: Rescatá la célula. Cada problema se resuelve eligiendo el orgánulo correcto (tocándolo en 3D o con la lista).
import * as THREE from 'three';
import {E, newScene, addLabel, pick, fly} from '../core/engine.js';
import {mesh, std, keyLight, glowSprite, setOpacity} from '../lib/gfx.js';
import {h} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {buildCell, INFO, highlight} from './cellkit.js';

const PROBS = [
  {id: 'p1', txt: 'LA CÉLULA SE QUEDÓ SIN ENERGÍA. ¿QUÉ ORGÁNULO LA FABRICA?', ans: 'mitocondria', ok: 'LA MITOCONDRIA TRANSFORMA LA GLUCOSA EN ATP: ¡LA CÉLULA TIENE ENERGÍA!', hint: 'ES LA CENTRAL DE ENERGÍA, UNA CAPSULA CON PLIEGUES ADENTRO.'},
  {id: 'p2', txt: 'ESTÁN PERDIDAS LAS INSTRUCCIONES (ADN). ¿QUIÉN LAS GUARDA?', ans: 'nucleo', ok: 'EL NÚCLEO GUARDA EL ADN Y DIRIGE LA CÉLULA.', hint: 'ES EL CENTRO DE CONTROL: UNA ESFERA GRANDE Y VIOLETA.'},
  {id: 'p3', txt: 'NO SE ESTÁN FABRICANDO PROTEÍNAS. ¿QUIÉNES LAS ARMAN?', ans: 'ribosoma', ok: 'LOS RIBOSOMAS ARMAN LAS PROTEÍNAS SIGUIENDO LAS INSTRUCCIONES.', hint: 'SON LAS PELOTITAS MUY CHICAS, CELESTES.'},
  {id: 'p4', txt: 'ENTRAN SUSTANCIAS QUE NO DEBERÍAN. ¿QUÉ CONTROLA LA ENTRADA Y SALIDA?', ans: 'membrana', ok: 'LA MEMBRANA DEJA PASAR SOLO LO QUE LA CÉLULA NECESITA.', hint: 'ES LA PIEL ROSADA QUE RODEA LA CÉLULA POR DENTRO DE LA PARED.'},
  {id: 'p5', txt: 'LA PLANTA NO PUEDE HACER SU ALIMENTO CON LUZ. ¿QUÉ ORGÁNULO HACE LA FOTOSÍNTESIS?', ans: 'cloroplasto', ok: 'LOS CLOROPLASTOS USAN LA LUZ DEL SOL PARA FABRICAR ALIMENTO Y OXÍGENO.', hint: 'SON VERDES Y TIENEN PILAS DE DISCOS ADENTRO.'},
];

export function createRescate() {
  const scene = newScene(0x0a0a18, [34, 90]);
  const hemi = new THREE.HemisphereLight(0xcdbbff, 0x1a0a30, 0.35); scene.add(hemi); const key = keyLight(scene, {pos: [4, 9, 10], intensity: 0.7, area: 14});
  const S = {i: 0, solved: new Set(), tries: 0, done: false};
  const cell = buildCell('vegetal'); scene.add(cell.root);
  Object.values(cell.parts).forEach((p) => { if (p.shell) setOpacity(p.group, p.id === 'citoplasma' ? 0.1 : 0.25); });
  const wrap = h('div', {class: 'ctl'});
  const tagL = addLabel(() => new THREE.Vector3(0, 99, 0), '', 'tag');
  const fbEl = h('div', {'aria-live': 'polite', style: {fontWeight: 700, textTransform: 'uppercase', minHeight: '2.6rem', marginTop: '.4rem'}});
  const heal = () => { const f = S.solved.size / PROBS.length; hemi.intensity = 0.35 + f * 0.7; key.intensity = 0.7 + f * 1.4; };
  const choose = (id) => {
    if (S.done) return; const pr = PROBS[S.i];
    if (id === pr.ans) {
      sfx.win && sfx.win(); S.solved.add(pr.id); highlight(cell.parts[id], true, 0.9); setTimeout(() => highlight(cell.parts[id], false), 2500);
      fbEl.textContent = pr.ok; nova.say(pr.ok, {id: pr.id + 'ok'}); UI.reto(pr.id, '¡PROBLEMA RESUELTO!');
      const wp = new THREE.Vector3(); cell.parts[id].group.getWorldPosition(wp); fly(wp.clone().add(new THREE.Vector3(0, 0.5, 8)), wp, 1.1);
      S.i++; heal(); if (S.i >= PROBS.length) { S.done = true; UI.reto('fin', '¡RESCATASTE LA CÉLULA!'); fbEl.textContent = '¡RESCATASTE LA CÉLULA! CADA ORGÁNULO CUMPLE UNA FUNCIÓN IMPORTANTE.'; setTimeout(() => fly(new THREE.Vector3(0, 2, 18), new THREE.Vector3(0, 0, 0), 1.4), 1800); }
      setTimeout(render, 600);
    } else { S.tries++; const msg = `NO ES ${INFO[id].name}. PISTA: ${pr.hint}`; fbEl.textContent = msg; nova.say(msg, {id: 'w' + Math.random()}); }
  };
  const render = () => {
    wrap.replaceChildren();
    if (S.done) { wrap.append(h('p', {style: {fontWeight: 800, textTransform: 'uppercase'}}, '¡MISIÓN CUMPLIDA!'), h('button', {class: 'btn primary', style: {width: '100%'}, onClick: () => { S.i = 0; S.solved.clear(); S.done = false; heal(); render(); }}, 'JUGAR OTRA VEZ')); return; }
    wrap.append(h('div', {class: 'lab'}, h('span', {}, `PROBLEMA ${S.i + 1} DE ${PROBS.length}`)), h('p', {style: {fontWeight: 800, margin: '.2rem 0 .5rem', textTransform: 'uppercase'}}, PROBS[S.i].txt));
    const g = h('div', {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.3rem'}});
    cell.order.filter((id) => !cell.parts[id].shell || id === 'membrana').forEach((id) => g.append(h('button', {class: 'btn', type: 'button', style: {fontSize: '.72rem', padding: '.4rem .2rem'}, onClick: () => choose(id)}, INFO[id].name)));
    wrap.append(g);
  };
  const mod = {
    title: 'RESCATÁ LA CÉLULA', scene,
    nova: 'LA CÉLULA ESTÁ EN PROBLEMAS Y SE APAGÓ. TOCÁ EL ORGÁNULO QUE PUEDE AYUDAR.',
    consigna: 'RESOLVÉ LOS 5 PROBLEMAS TOCANDO EL ORGÁNULO CORRECTO.',
    cam: {pos: [0, 2, 17], from: [4, 6, 26], target: [0, 0, 0], minD: 5, maxD: 30, minPolar: 0.2, maxPolar: 2.9, orbit: true},
    retos: [...PROBS.map((p, i) => ({id: p.id, text: `PROBLEMA ${i + 1}`})), {id: 'fin', text: 'RESCATÁ LA CÉLULA'}],
    hints: ['LEÉ EL PROBLEMA Y PENSÁ: ¿QUÉ ORGÁNULO HACE ESE TRABAJO?', 'PODÉS TOCAR EL ORGÁNULO EN LA CÉLULA O ELEGIRLO EN LA LISTA.', 'SI TE EQUIVOCÁS, RECIBÍS UNA PISTA. NO HAY PENALIDAD.'],
    controls: () => [{k: 'node', el: wrap}, {k: 'node', el: fbEl}],
    onClick(ray) {
      const all = ray.intersectObject(cell.root, true).filter((x) => x.object.visible !== false && x.object.userData.part);
      const inner = all.find((x) => !cell.parts[x.object.userData.part]?.shell); const id = (inner || all[0])?.object.userData.part; if (id) choose(id);
    },
    onHover(ray) { return !!pick([cell.root], true, ray); },
    update(dt, t) { cell.update(t); cell.root.rotation.y += dt * 0.12; },
    describe: () => `Misión: rescatar la célula. Problema ${Math.min(S.i + 1, PROBS.length)} de ${PROBS.length}.\n${S.done ? 'Misión cumplida.' : PROBS[S.i].txt + ' Opciones: ' + cell.order.map((i) => INFO[i].name).join(', ')}`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 ${PROBS.length * 24 + 10}">${PROBS.map((p, i) => `<circle cx="18" cy="${20 + i * 24}" r="8" fill="${S.solved.has(p.id) ? '#62ff9a' : '#444a78'}"/><text x="36" y="${25 + i * 24}" fill="#fff" font-size="12" font-weight="800">PROBLEMA ${i + 1}</text>`).join('')}</svg>`,
  };
  mod.test = {S, choose, PROBS};
  render(); heal();
  return mod;
}
