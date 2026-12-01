// ELECTROLAB · Experimento 2: Laboratorio térmico (calor, temperatura, partículas y cambios de estado).
// Modelo: 200 g de agua; balance de energía con calores específicos y latentes reales; pérdidas al ambiente.
import * as THREE from 'three';
import {E, newScene, addLabel, fly} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, textSprite, keyLight, woodTex, Swarm, between} from '../lib/gfx.js';
import {h, clamp, fmt, rng, lerp} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const M = 200, CI = 2.1, CW = 4.18, LF = 334, LV = 2260, PMAX = 500, KLOSS = 1.0, TAMB = 20;
const H1 = M * CI * 20, H2 = H1 + M * LF, H3 = H2 + M * CW * 100, H4 = H3 + M * LV;
const thermo = (H) => {
  if (H <= H1) return {T: -20 + H / (M * CI), fi: 1, fl: 0, fv: 0};
  if (H <= H2) { const f = (H - H1) / (M * LF); return {T: 0, fi: 1 - f, fl: f, fv: 0}; }
  if (H <= H3) return {T: (H - H2) / (M * CW), fi: 0, fl: 1, fv: 0};
  if (H <= H4) { const f = (H - H3) / (M * LV); return {T: 100, fi: 0, fl: 1 - f, fv: f}; }
  return {T: 100 + (H - H4) / (M * 2.0), fi: 0, fl: 0, fv: 1};
};
const START = {agua: M * CI * 20 + M * LF + M * CW * 20, hielo: M * CI * 10};

export function createTermico() {
  const scene = newScene(0x0b0f2b, [24, 70]);
  scene.add(new THREE.HemisphereLight(0xb7c6ff, 0x24103a, 0.7));
  keyLight(scene, {pos: [4, 11, 7], intensity: 2.0, area: 10, color: 0xfff0e0});
  mesh(new THREE.PlaneGeometry(80, 80), std(0x0e1238, {roughness: 0.6}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -3, 0], cast: false});
  box(40, 14, 0.5, std(0x141a58, {roughness: 0.7}), scene, {pos: [0, 4, -7]});
  const wt = woodTex(); wt.repeat.set(2, 1);
  rbox(15, 0.6, 7.6, 0.12, std(0xffffff, {map: wt, roughness: 0.55}), scene, {pos: [0, -0.3, 0]});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.5, 2.7, 0.5, std(0x5a3d22, {roughness: 0.6}), scene, {pos: [sx * 6.8, -1.65, sz * 3.2]});

  // --- soporte y mechero ---
  const stand = new THREE.Group(); scene.add(stand);
  const mm = metal(0x8e97c4, 0.35);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; between([Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [Math.cos(a) * 0.9, 1.15, Math.sin(a) * 0.9], 0.05, mm, stand); }
  mesh(new THREE.TorusGeometry(1.0, 0.05, 10, 40), mm, stand, {pos: [0, 1.15, 0], rot: [Math.PI / 2, 0, 0]});
  box(1.9, 0.03, 1.9, std(0x666b88, {roughness: 0.7, transparent: true, opacity: 0.8}), stand, {pos: [0, 1.17, 0]});
  const burner = new THREE.Group(); burner.position.set(0, 0, 0); scene.add(burner);
  cyl(0.45, 0.55, 0.16, metal(0x30365e, 0.3), burner, {pos: [0, 0.08, 0]});
  cyl(0.11, 0.11, 0.8, metal(0xc3c9e6, 0.28), burner, {pos: [0, 0.55, 0]});
  cyl(0.17, 0.17, 0.18, metal(0xe8c46a, 0.3), burner, {pos: [0, 0.32, 0]});
  const flames = [[0x2a8cff, 1.0], [0x8fd0ff, 0.62]].map(([c, s]) => {
    const f = lathe([[0.001, 0], [0.12, 0.05], [0.14, 0.2], [0.09, 0.42], [0.001, 0.58]], emis(c, 2.4, {transparent: true, opacity: 0.85, depthWrite: false}), burner, {pos: [0, 0.95, 0], cast: false}, 20);
    f.userData.s = s; return f;
  });
  const fl = glowSprite(0x57a6ff, 2.6, 0.5); fl.position.set(0, 1.1, 0); burner.add(fl);
  const heatLight = new THREE.PointLight(0xff9a50, 0, 9, 2); heatLight.position.set(0, 0.8, 0.4); scene.add(heatLight);

  // --- vaso de precipitados ---
  const beaker = new THREE.Group(); beaker.position.set(0, 1.2, 0); scene.add(beaker);
  const BR = 0.98, BH = 2.3;
  const gm = glass(0xcfeaff, 0.2);
  mesh(new THREE.CylinderGeometry(BR, BR, BH, 56, 1, true), gm, beaker, {pos: [0, BH / 2, 0], cast: false});
  mesh(new THREE.CylinderGeometry(BR, BR * 0.99, 0.06, 56), glass(0xcfeaff, 0.4), beaker, {pos: [0, 0.02, 0], cast: false});
  mesh(new THREE.TorusGeometry(BR, 0.03, 8, 56), glass(0xeaf6ff, 0.6), beaker, {pos: [0, BH, 0], rot: [Math.PI / 2, 0, 0], cast: false});
  for (let k = 1; k <= 5; k++) box(k % 5 === 0 ? 0.3 : 0.16, 0.014, 0.02, std(0xffffff, {emissive: 0xffffff, emissiveIntensity: 0.4}), beaker, {pos: [-BR * 0.78 + 0.04, 0.35 * k + 0.1, BR * 0.62], rot: [0, -0.65, 0], cast: false});
  const water = mesh(new THREE.CylinderGeometry(BR * 0.96, BR * 0.96, 1, 48), new THREE.MeshPhysicalMaterial({color: 0x3b9dff, transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, emissive: 0x0a3a88, emissiveIntensity: 0.35, depthWrite: false}), beaker, {pos: [0, 0.1, 0], cast: false});
  const surf = mesh(new THREE.CircleGeometry(BR * 0.96, 48), new THREE.MeshPhysicalMaterial({color: 0x9fd4ff, transparent: true, opacity: 0.5, roughness: 0.02, clearcoat: 1, depthWrite: false}), beaker, {rot: [-Math.PI / 2, 0, 0], cast: false});
  const ice = [];
  const iceMat = glass(0xd9f4ff, 0.7, {roughness: 0.15});
  const r = rng(21);
  for (let k = 0; k < 5; k++) { const c = rbox(0.44, 0.44, 0.44, 0.07, iceMat, beaker, {cast: false}); c.userData.p = [(r() - 0.5) * 1.1, r() * 6, (r() - 0.5) * 1.1]; ice.push(c); }
  // burbujas y vapor
  const bub = new Swarm(48, new THREE.SphereGeometry(0.05, 10, 8), glass(0xeaffff, 0.6), beaker);
  const bs = Array.from({length: 48}, () => ({x: (r() - 0.5) * 1.5, z: (r() - 0.5) * 1.5, y: r(), sp: 0.7 + r() * 0.8}));
  const steam = new Swarm(50, new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false}), scene);
  const ss = Array.from({length: 50}, () => ({x: (r() - 0.5) * 1.2, z: (r() - 0.5) * 1.2, y: r(), sp: 0.5 + r() * 0.6}));

  // --- termómetro ---
  const thermo3 = new THREE.Group(); thermo3.position.set(0.55, 1.35, 0.1); thermo3.rotation.z = -0.12; scene.add(thermo3);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 16), glass(0xeaf4ff, 0.35), thermo3, {pos: [0, 1.55, 0], cast: false});
  sph(0.1, glass(0xeaf4ff, 0.35), thermo3, {pos: [0, 0, 0], cast: false}, 16);
  const redMat = emis(0xff3a3a, 1.2);
  const bulbR = sph(0.075, redMat, thermo3, {pos: [0, 0, 0], cast: false}, 16);
  const col = mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 12), redMat, thermo3, {cast: false});
  for (let k = 0; k <= 14; k++) box(k % 5 === 0 ? 0.18 : 0.1, 0.012, 0.012, std(0xffffff, {emissive: 0xffffff, emissiveIntensity: 0.5}), thermo3, {pos: [0.1, 0.2 + k * 0.2, 0], cast: false});
  const TY = (T) => 0.2 + ((T + 20) / 140) * 2.8; // altura de la columna en el tubo
  const tLabel = addLabel(() => thermo3.localToWorld(new THREE.Vector3(0.1, 3.3, 0)), '', 'tag');

  // --- lente de partículas ---
  const lens = new THREE.Group(); lens.position.set(-3.9, 2.4, 0.8); lens.scale.setScalar(0.8); scene.add(lens);
  mesh(new THREE.TorusGeometry(2.0, 0.12, 16, 64), metal(0xc3c9e6, 0.3), lens, {});
  mesh(new THREE.CircleGeometry(1.95, 48), glass(0x9fd0ff, 0.12), lens, {cast: false, pos: [0, 0, -0.1]});
  cyl(0.14, 0.14, 1.6, metal(0x30365e, 0.4), lens, {pos: [0, -2.7, 0]});
  const cube = new THREE.Group(); cube.scale.setScalar(0.95); lens.add(cube);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({color: 0x9fe8ff, transparent: true, opacity: 0.7}));
  cube.add(edges);
  const N = 96;
  const pm = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.25, metalness: 0.1, emissive: 0x335577, emissiveIntensity: 0.5});
  const part = new Swarm(N, new THREE.SphereGeometry(0.115, 16, 12), pm, cube);
  const lattice = []; for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) for (let x = 0; x < 6; x++) lattice.push([-0.8 + x * 0.32, -0.88 + y * 0.28, -0.5 + z * 0.33]);
  const P = Array.from({length: N}, (_, i) => ({p: new THREE.Vector3(...lattice[i]), v: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), st: 0, ph: r() * 6.28, fq: 8 + r() * 6}));
  const cSolid = new THREE.Color(0xcfeeff), cLiq = new THREE.Color(0x3a9bff), cGas = new THREE.Color(0xffe9b0);
  const lensLabel = addLabel(() => lens.localToWorld(new THREE.Vector3(0, 2.45, 0)), 'LENTE: ASÍ SE MUEVEN LAS PARTÍCULAS (MODELO)', 'tag');

  /* ---------- simulación ---------- */
  const S = {H: START.agua, I: 0.0, speed: 15, t: 0, mode: 'agua', Edel: 0, hist: [], boilT: 0, hold: 0, start: 'agua', sawLiquid: false, maxT: 20};
  let th = thermo(S.H);
  const stepSim = (dt) => {
    const sdt = dt * S.speed;
    const P = S.I * PMAX;
    const sub = Math.ceil(sdt / 2);
    for (let i = 0; i < sub; i++) {
      const d = sdt / sub;
      const loss = KLOSS * (th.T - TAMB);
      S.H = clamp(S.H + (P - loss) * d, 0, H4 + M * 2 * 20);
      S.Edel += P * d;
      th = thermo(S.H);
    }
    S.t += sdt;
    S.maxT = Math.max(S.maxT, th.T);
  };
  const reset = (mode = S.start) => {
    S.start = mode; S.H = START[mode]; S.t = 0; S.Edel = 0; S.hist.length = 0; S.boilT = 0; th = thermo(S.H);
    P.forEach((q, i) => { q.p.set(...lattice[i]); q.st = 0; });
  };
  const stateText = () => {
    if (th.fi > 0 && th.fl > 0) return 'FUSIÓN (0 °C): HIELO Y AGUA LÍQUIDA A LA VEZ';
    if (th.fv > 0 && th.fv < 1 && th.fl > 0) return 'EBULLICIÓN (100 °C): AGUA Y VAPOR A LA VEZ';
    if (th.fv >= 1) return 'SE EVAPORÓ TODA EL AGUA';
    if (th.fi >= 1) return 'ESTADO SÓLIDO (HIELO)';
    return 'ESTADO LÍQUIDO';
  };

  /* ---------- animación ---------- */
  const tmp = new THREE.Vector3();
  const lensUpdate = (dt, t) => {
    const nSolid = Math.round(N * th.fi), nLiq = Math.round(N * th.fl);
    const spd = Math.sqrt((th.T + 273) / 300);
    const ljTop = -1 + 2 * clamp(((nSolid + nLiq) / N) * 0.75 + 0.05, 0.05, 0.85);
    for (let i = 0; i < N; i++) {
      const q = P[i];
      const st = i < nSolid ? 0 : i < nSolid + nLiq ? 1 : 2;
      if (st !== q.st) { q.v.set(Math.random() - 0.5, st === 2 ? 0.6 : Math.random() - 0.5, Math.random() - 0.5).normalize(); q.st = st; }
      if (st === 0) {
        const amp = 0.012 + 0.07 * clamp((th.T + 30) / 30, 0, 1);
        const L = lattice[i];
        q.p.set(L[0] + Math.sin(t * q.fq + q.ph) * amp, L[1] + Math.cos(t * q.fq * 0.9 + q.ph * 2) * amp, L[2] + Math.sin(t * q.fq * 1.1 + q.ph * 3) * amp);
      } else {
        const sp = (st === 1 ? 0.75 : 2.3) * spd * (st === 1 ? 1 : 1);
        q.v.x += (Math.random() - 0.5) * dt * (st === 1 ? 7 : 1); q.v.y += (Math.random() - 0.5) * dt * (st === 1 ? 7 : 1) - (st === 1 ? dt * 1.2 : 0); q.v.z += (Math.random() - 0.5) * dt * (st === 1 ? 7 : 1);
        q.v.normalize();
        q.p.addScaledVector(q.v, sp * dt);
        const top = st === 1 ? ljTop : 0.98;
        for (const ax of ['x', 'y', 'z']) {
          const lo = ax === 'y' ? -0.98 : -0.98, hi = ax === 'y' ? top : 0.98;
          if (q.p[ax] < lo) { q.p[ax] = lo; q.v[ax] = Math.abs(q.v[ax]); }
          if (q.p[ax] > hi) { q.p[ax] = hi; q.v[ax] = -Math.abs(q.v[ax]); }
        }
      }
      part.set(i, q.p.x, q.p.y, q.p.z, 1);
      part.color(i, st === 0 ? cSolid : st === 1 ? cLiq : cGas);
    }
    part.commit();
  };
  const sampleT = {t: 0};
  const graphs = [];
  const drawGraph = () => {
    graphs.forEach((cv, gi) => {
      if (!cv.isConnected) { graphs[gi] = null; return; }
      const c = cv.getContext('2d'), W = cv.width, Hh = cv.height;
      c.clearRect(0, 0, W, Hh);
      c.fillStyle = '#07041c'; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = '#8b7aea'; c.lineWidth = 1; c.font = '800 11px MPlus, sans-serif'; c.fillStyle = '#e6e1ff';
      for (const T of [0, 50, 100]) { const y = Hh - 14 - ((T + 20) / 140) * (Hh - 24); c.beginPath(); c.moveTo(30, y); c.lineTo(W, y); c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]); c.fillText(T + '°', 2, y + 4); }
      const hs = S.hist; if (hs.length < 2) return;
      const tmax = Math.max(60, hs[hs.length - 1].t);
      c.beginPath(); c.strokeStyle = '#ffb020'; c.lineWidth = 3;
      hs.forEach((p, i) => { const x = 30 + (p.t / tmax) * (W - 36), y = Hh - 14 - ((p.T + 20) / 140) * (Hh - 24); i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.stroke();
      c.fillStyle = '#e6e1ff'; c.fillText('TIEMPO →', W - 62, Hh - 2);
    });
    for (let i = graphs.length - 1; i >= 0; i--) if (!graphs[i]) graphs.splice(i, 1);
  };
  let warned = {};
  const say = (k, txt) => { if (!warned[k]) { warned[k] = 1; nova.say(txt, {id: k}); } };
  let tDraw = 0;
  const mod = {
    title: 'LABORATORIO TÉRMICO', scene,
    nova: 'CALENTÁ EL AGUA CON LA FUENTE DE CALOR. MIRÁ EL TERMÓMETRO Y CÓMO SE MUEVEN LAS PARTÍCULAS.',
    consigna: 'SUBÍ LA INTENSIDAD DEL CALOR Y OBSERVÁ LA TEMPERATURA.',
    cam: {pos: [0.4, 4.4, 12.8], from: [0.4, 7, 18], target: [-0.6, 2.0, 0], minD: 5, maxD: 20, minPolar: 0.5, maxPolar: 1.5, orbit: true},
    retos: [
      {id: 'cien', text: 'LLEVÁ EL AGUA A 100 °C'},
      {id: 'meseta', text: 'MIRÁ HERVIR: ¿LA TEMPERATURA SIGUE SUBIENDO?'},
      {id: 'fusion', text: 'EMPEZÁ CON HIELO Y DERRETILO'},
      {id: 'control', text: 'MANTENÉ EL AGUA ENTRE 50 Y 60 °C DURANTE 10 SEGUNDOS'},
    ],
    hints: [
      'MOVÉ EL DESLIZADOR DE INTENSIDAD. MÁS CALOR ENTREGADO, MÁS RÁPIDO SUBE LA TEMPERATURA.',
      'CUANDO EL AGUA HIERVE, LA ENERGÍA SE USA PARA CAMBIAR DE ESTADO Y LA TEMPERATURA SE QUEDA EN 100 °C. ESPERÁ Y MIRÁ EL GRÁFICO.',
      'PARA EL RETO DE 50 A 60 °C: USÁ INTENSIDAD BAJA, CERCA DEL 7 %, Y ACOMODALA DE A POCO.',
    ],
    controls: () => [
      {k: 'slider', id: 'int', label: 'INTENSIDAD DEL CALOR', min: 0, max: 100, step: 1, value: Math.round(S.I * 100), unit: '%', onInput: (v) => { S.I = v / 100; if (v > 0 && !warned.on) { warned.on = 1; } }},
      {k: 'row', items: [{label: 'APAGAR', onClick: () => { S.I = 0; UI.set('int', 0); }}, {label: 'AL MÁXIMO', onClick: () => { S.I = 1; UI.set('int', 100); }}]},
      {k: 'seg', id: 'sp', label: 'RAPIDEZ DEL TIEMPO', value: String(S.speed), options: [{v: '5', label: '×5'}, {v: '15', label: '×15'}, {v: '60', label: '×60'}], onChange: (v) => { S.speed = +v; }},
      {k: 'seg', id: 'st', label: 'COMENZAR CON', value: S.start, options: [{v: 'agua', label: 'AGUA A 20 °C'}, {v: 'hielo', label: 'HIELO A −10 °C'}], onChange: (v) => { reset(v); }},
      {k: 'btn', label: 'REINICIAR EXPERIMENTO', onClick: () => reset()},
      {k: 'group', label: 'MEDICIONES'},
      {k: 'meter', label: 'TEMPERATURA', get: () => ({v: (th.T + 20) / 140, text: fmt(th.T, 1) + ' °C', color: th.T > 60 ? '#ff6a2b' : th.T < 5 ? '#7fd0ff' : '#ffb020'})},
      {k: 'text', label: 'ESTADO DEL AGUA', get: stateText},
      {k: 'meter', label: 'ENERGÍA TÉRMICA ENTREGADA', get: () => ({v: S.Edel / 400000, text: fmt(S.Edel / 1000, 1) + ' kJ', color: '#ff6a2b'})},
      {k: 'text', label: 'TIEMPO SIMULADO', get: () => `${Math.floor(S.t / 60)} min ${Math.floor(S.t % 60)} s`},
      {k: 'node', el: (() => { const c = h('canvas', {width: 330, height: 150, role: 'img', 'aria-label': 'Gráfico de temperatura en función del tiempo', style: {width: '100%', borderRadius: '12px', border: '3px solid var(--line)'}}); graphs.push(c); return h('div', {class: 'ctl'}, h('div', {class: 'lab'}, h('span', {}, 'TEMPERATURA EN EL TIEMPO')), c); })()},
      {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'MODELO SIMPLIFICADO: 200 G DE AGUA, SIN TAPA, CON PÉRDIDAS DE CALOR AL AIRE. LAS PARTÍCULAS SON UNA REPRESENTACIÓN DIDÁCTICA.')},
    ],
    update(dt, t) {
      stepSim(dt);
      sampleT.t += dt;
      if (sampleT.t > 0.2) { sampleT.t = 0; S.hist.push({t: S.t, T: th.T}); if (S.hist.length > 500) S.hist.shift(); }
      tDraw += dt; if (tDraw > 0.2) { tDraw = 0; drawGraph(); }
      // retos y mensajes
      if (th.T >= 99.5) UI.reto('cien', '¡LLEGASTE A 100 °C!');
      if (th.fv > 0.02 && th.fv < 0.98 && S.I > 0.2) { S.boilT += dt; if (S.boilT > 4) UI.reto('meseta', '¡DESCUBRISTE LA MESETA: HIERVE Y NO SUBE LA TEMPERATURA!'); say('boil', 'MIRÁ: EL AGUA HIERVE Y LA TEMPERATURA SE QUEDA EN 100 GRADOS. LA ENERGÍA SE USA PARA CAMBIAR DE ESTADO.'); }
      if (S.start === 'hielo' && th.fl > 0.98 && th.fi === 0) UI.reto('fusion', '¡EL HIELO SE DERRITIÓ!');
      if (S.start === 'hielo' && th.fi > 0 && th.fl > 0 && S.I > 0.05) say('melt', 'EL HIELO SE DERRITE Y LA TEMPERATURA SE QUEDA EN 0 GRADOS MIENTRAS TANTO.');
      if (th.T >= 50 && th.T <= 60) { S.hold += dt; if (S.hold >= 10) UI.reto('control', '¡MANTUVISTE LA TEMPERATURA CONTROLADA!'); } else S.hold = 0;
      if (th.fv >= 1) say('dry', 'SE EVAPORÓ TODA EL AGUA. BAJÁ LA INTENSIDAD Y REINICIÁ EL EXPERIMENTO.');
      // visual
      const lvl = 0.25 + 1.85 * (1 - th.fv) * 0.62 + 0.2;
      water.scale.y = Math.max(0.02, lvl); water.position.y = 0.06 + lvl / 2; surf.position.y = 0.06 + lvl;
      water.visible = surf.visible = th.fv < 0.999;
      const boilK = clamp((th.T - 90) / 10, 0, 1) * (th.fl > 0 ? 1 : 0);
      water.material.emissiveIntensity = 0.35 + clamp(th.T / 100, 0, 1) * 0.2;
      water.material.color.setHSL(0.58, 0.9, 0.62 - clamp(th.T / 100, 0, 1) * 0.1);
      ice.forEach((c, k) => { const s = Math.pow(clamp(th.fi * 1.1, 0, 1), 0.34); c.visible = th.fi > 0.01; c.scale.setScalar(Math.max(0.01, s)); c.position.set(c.userData.p[0] * 0.8, 0.06 + lvl - 0.06 + Math.sin(t * 1.3 + c.userData.p[1]) * 0.03, c.userData.p[2] * 0.8); c.rotation.y = c.userData.p[1]; });
      bs.forEach((b, i) => { b.y = (b.y + dt * b.sp * (0.5 + boilK)) % 1; const on = boilK > 0 && i < 8 + boilK * 40 ? 1 : 0; bub.set(i, b.x * 0.55, 0.15 + b.y * lvl, b.z * 0.55, on * (0.6 + b.y * 0.6) + 0.0001); });
      bub.commit();
      const steamK = clamp((th.T - 85) / 15, 0, 1) * (th.fl > 0 || th.fv > 0 ? 1 : 0) * clamp(S.I * 3, 0.15, 1);
      ss.forEach((s, i) => { s.y = (s.y + dt * s.sp * 0.45) % 1; const on = i < steamK * 50 ? 1 : 0; steam.set(i, s.x * (0.3 + s.y), 3.4 + s.y * 2.8, s.z * (0.3 + s.y), on * (0.4 + s.y * 1.2) + 0.0001); });
      steam.commit();
      // llama
      const I = S.I;
      flames.forEach((f, i) => { const k = (I > 0.005 ? 0.25 + I * 1.15 : 0.0001) * (1 + Math.sin(t * 22 + i * 2) * 0.08); f.scale.set(f.userData.s * (0.6 + I * 0.7), f.userData.s * k, f.userData.s * (0.6 + I * 0.7)); });
      fl.material.opacity = I * 0.65; heatLight.intensity = I * 40;
      // termómetro
      const h_ = TY(th.T) - 0.1;
      col.scale.y = Math.max(0.02, h_); col.position.y = h_ / 2;
      tLabel.set(fmt(th.T, 1) + ' °C');
      lensUpdate(dt, t);
    },
    describe: () => `Temperatura: ${fmt(th.T, 1)} °C.\nEstado: ${stateText().toLowerCase()}.\nIntensidad del calor: ${Math.round(S.I * 100)} %.\nEnergía entregada: ${fmt(S.Edel / 1000, 1)} kJ en ${Math.floor(S.t / 60)} min ${Math.floor(S.t % 60)} s simulados.\nPartículas: ${th.fi >= 1 ? 'vibran en posiciones fijas (sólido)' : th.fv >= 1 ? 'se mueven muy rápido y libres (gas)' : th.fv > 0 ? 'parte del agua pasa a gas' : th.fi > 0 ? 'el hielo se está derritiendo' : 'se deslizan unas sobre otras (líquido)'}.`,
    svg2d: () => { const y = (T) => 120 - ((T + 20) / 140) * 100; const pts = S.hist.slice(-200); const tm = Math.max(60, pts.length ? pts[pts.length - 1].t : 60); return `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Temperatura en el tiempo"><g stroke="#8b7aea" stroke-dasharray="4 4">${[0, 50, 100].map((T) => `<line x1="30" x2="395" y1="${y(T)}" y2="${y(T)}"/><text x="2" y="${y(T) + 4}" fill="#fff" font-size="11" stroke="none">${T}°</text>`).join('')}</g><polyline fill="none" stroke="#ffb020" stroke-width="3" points="${pts.map((p) => `${30 + (p.t / tm) * 360},${y(p.T)}`).join(' ')}"/></svg>`; },
  };
  mod.test = {S: () => S, th: () => th, reset, setI: (v) => { S.I = v; }, setSpeed: (v) => { S.speed = v; }};
  return mod;
}
