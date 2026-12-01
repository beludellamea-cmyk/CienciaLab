// Salones de los dos mundos (ELECTROLAB y MICROVERSO) con su menú APRENDER / EXPERIMENTAR / DESAFÍOS.
import * as THREE from 'three';
import {E, newScene} from '../core/engine.js';
import {mesh, box, cyl, sph, std, metal, emis, glass, jelly, bio, glowSprite, keyLight, gridTex, Swarm, tube, wobble, noiseTex} from '../lib/gfx.js';
import {h, rng} from '../core/util.js';
import {store} from '../core/store.js';
import {sfx} from '../core/sfx.js';

const TABS = [['aprender', 'APRENDER'], ['experimentar', 'EXPERIMENTAR'], ['desafios', 'DESAFÍOS']];
const TAB_HINT = {
  aprender: 'MIRÁ, ESCUCHÁ Y EXPLORÁ LOS CONCEPTOS',
  experimentar: 'TOCÁ, MOVÉ Y COMPROBÁ QUÉ PASA',
  desafios: 'USÁ LO QUE APRENDISTE. SIN TIEMPO Y SIN PENALIDADES',
};

function electroHall() {
  const scene = newScene(0x050a24, [14, 48]);
  const gt = gridTex('#0a1342', '#1d3fa8', 12); gt.repeat.set(4, 4);
  mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, {map: gt, roughness: 0.25, metalness: 0.6, envMapIntensity: 1}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  // núcleo de energía
  const core = new THREE.Group(); core.position.set(0, 2.4, 0); scene.add(core);
  const orb = mesh(new THREE.IcosahedronGeometry(0.8, 3), emis(0xffd24a, 2.2), core, {cast: false});
  const glow = glowSprite(0xffb020, 6, 0.7); core.add(glow);
  const rings = [0, 1, 2].map((i) => { const r = mesh(new THREE.TorusGeometry(1.5 + i * 0.35, 0.05, 12, 90), emis([0xffb020, 0x35c8ff, 0xfff06a][i], 1.8), core, {cast: false}); r.rotation.set(i * 1.0, i * 0.6, 0); return r; });
  cyl(0.5, 0.9, 1.2, metal(0x20306e, 0.3), scene, {pos: [0, 0.6, 0]});
  // seis esferas de energía
  const cols = [0xffe14a, 0xff6a2b, 0xfff7b0, 0x4db8ff, 0xc9a46a, 0x8dff4a];
  const orbs = cols.map((c, i) => {
    const g = new THREE.Group(); scene.add(g);
    mesh(new THREE.SphereGeometry(0.42, 32, 24), emis(c, 1.6), g, {cast: false});
    const gl = glowSprite(c, 2.2, 0.6); g.add(gl);
    return g;
  });
  keyLight(scene, {pos: [3, 8, 4], intensity: 1.4, area: 12, color: 0xbcd0ff});
  scene.add(new THREE.HemisphereLight(0x5a7cff, 0x0a0630, 0.8));
  const L = new THREE.PointLight(0xffb020, 80, 18, 2); L.position.set(0, 2.4, 0); scene.add(L);
  return {scene, update(dt, t) {
    core.rotation.y += dt * 0.4; orb.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
    rings.forEach((r, i) => { r.rotation.z += dt * (0.4 + i * 0.25); });
    orbs.forEach((g, i) => { const a = t * 0.35 + (i / 6) * Math.PI * 2; g.position.set(Math.cos(a) * 5, 1.8 + Math.sin(t * 1.2 + i) * 0.35, Math.sin(a) * 5); });
  }};
}

function microHall() {
  const scene = newScene(0x041a1c, [12, 46]);
  scene.environmentIntensity = 0.5;
  mesh(new THREE.PlaneGeometry(60, 60), std(0x062a2d, {roughness: 0.4, metalness: 0.4, map: noiseTex(5, 256, 6, 1.4)}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  const cell = new THREE.Group(); cell.position.set(0, 3.0, 0); scene.add(cell);
  mesh(wobble(new THREE.SphereGeometry(2.2, 64, 48), 0.07, 2.2, 3), jelly(0x3df2b0, 0.38), cell, {cast: false});
  mesh(new THREE.SphereGeometry(0.85, 40, 32), bio(0xff5cc8), cell, {pos: [0.3, 0.2, 0.1]});
  mesh(new THREE.SphereGeometry(0.3, 24, 20), bio(0x8a1a60), cell, {pos: [0.45, 0.35, 0.7]});
  const r = rng(11);
  for (let i = 0; i < 8; i++) {
    const m = mesh(new THREE.CapsuleGeometry(0.16, 0.4, 6, 12), bio(0xff9a3c), cell, {});
    const a = r() * 6.28, b = (r() - 0.5) * 2;
    m.position.set(Math.cos(a) * 1.45, b * 1.1, Math.sin(a) * 1.45); m.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  const bub = new Swarm(60, new THREE.SphereGeometry(0.12, 12, 10), glass(0xaaffee, 0.3), scene);
  const bs = Array.from({length: 60}, () => ({x: (r() - 0.5) * 24, z: (r() - 0.5) * 24 - 4, y: r() * 9, s: 0.4 + r() * 1.6, sp: 0.2 + r() * 0.5}));
  keyLight(scene, {pos: [4, 9, 5], intensity: 1.6, area: 12, color: 0xd8fff2});
  scene.add(new THREE.HemisphereLight(0x7fffe0, 0x08243a, 0.9));
  const L = new THREE.PointLight(0xff5cc8, 60, 16, 2); L.position.set(-3, 3, 3); scene.add(L);
  return {scene, update(dt, t) {
    cell.rotation.y += dt * 0.25; cell.rotation.x = Math.sin(t * 0.3) * 0.15;
    bs.forEach((b, i) => { b.y += dt * b.sp; if (b.y > 10) b.y = 0; bub.set(i, b.x + Math.sin(t * 0.6 + i) * 0.4, b.y, b.z, b.s); });
    bub.commit();
  }};
}

/** list: [{id, mode, title, sub}] del mundo. ctx: {open(id), tab}. */
export function createWorld(kind, list, ctx) {
  const hall = kind === 'electro' ? electroHall() : microHall();
  const name = kind === 'electro' ? 'ELECTROLAB' : 'MICROVERSO';
  const mod = {
    title: name, scene: hall.scene,
    cam: {pos: kind === 'electro' ? [0, 3.2, 12] : [0, 3.6, 11.5], target: [0, 2.2, 0], orbit: true, autoRotate: true, autoRotateSpeed: 0.5, minD: 7, maxD: 16, minPolar: 1.0, maxPolar: 1.65},
    update: hall.update,
  };
  let tab = ctx.tab || 'aprender';
  mod.buildMenu = () => {
    const wrap = h('div', {class: 'worldmenu'});
    const render = () => {
      wrap.replaceChildren(
        h('div', {class: 'tabs', role: 'tablist'}, TABS.map(([k, t]) => h('button', {class: 'btn', type: 'button', role: 'tab', 'aria-selected': k === tab, 'aria-pressed': k === tab, onClick: () => { tab = k; ctx.setTab?.(k); sfx.click(); render(); }}, t))),
        h('div', {class: 'hint'}, TAB_HINT[tab]),
        h('div', {class: 'cards'}, list.filter((x) => x.mode === tab).map((x) => {
          const done = store.countDone(x.id + ':') > 0;
          return h('button', {class: 'btn cardbtn' + (done ? ' done' : ''), type: 'button', onClick: () => { sfx.click(); ctx.open(x.id); }},
            h('b', {}, x.title), h('small', {}, x.sub), done ? h('span', {class: 'st'}, '★ LOGRADO') : null);
        })));
    };
    render();
    return wrap;
  };
  mod.getTab = () => tab;
  return mod;
}
