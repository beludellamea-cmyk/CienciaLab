// ELECTROLAB · Experimento 4: Movimiento y energía (rampa con transformación entre energía potencial y cinética).
// Física: integración numérica del carrito a lo largo de una pista (rampa izquierda de altura variable, piso y rampa fija),
// con rozamiento opcional. Se verifica en todo momento: potencial + cinética + térmica = energía inicial.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, rayPlane, fly} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, keyLight, gridTex, textSprite, shadows} from '../lib/gfx.js';
import {h, clamp, fmt} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const G = 9.8, RUN = 5, XL = -7, XB = -2, FLAT = 4, ANG3 = Math.PI / 6, L3 = 9, HMAX = 4.4, HMIN = 0.5;
const MU = {sin: 0, poco: 0.06, mucho: 0.18};

export function createMovimiento() {
  const scene = newScene(0x0a0e30, [30, 80]);
  scene.add(new THREE.HemisphereLight(0xb7c6ff, 0x24103a, 0.8));
  keyLight(scene, {pos: [4, 12, 9], intensity: 2.2, area: 14, far: 50, color: 0xfff0e0});
  const gt = gridTex('#0b1245', '#1f3fa8', 24); gt.repeat.set(4, 2);
  mesh(new THREE.PlaneGeometry(60, 30), std(0xffffff, {map: gt, roughness: 0.35, metalness: 0.4}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -0.02, 0], cast: false});
  box(60, 14, 0.4, std(0x121a58, {roughness: 0.7}), scene, {pos: [0, 6, -4]});

  const S = {h: 3.2, m: 1, mu: 'sin', s: 0, v: 0, running: false, Q: 0, E0: 0, wheel: 0, maxRight: 0, flatMax: 0, released: false, relH: 0, stopped: false, hasRun: false, stopT: 0};
  let L1 = Math.hypot(RUN, S.h);
  const Ltot = () => L1 + FLAT + L3;
  const P0 = () => new THREE.Vector3(XL, S.h, 0), P1 = new THREE.Vector3(XB, 0, 0), P2 = new THREE.Vector3(XB + FLAT, 0, 0), P3 = new THREE.Vector3(XB + FLAT + L3 * Math.cos(ANG3), L3 * Math.sin(ANG3), 0);
  // devuelve posición, ángulo y pendiente (sin θ descendente) en s
  const at = (s) => {
    if (s <= L1) { const u = s / L1, p0 = P0(); return {p: p0.clone().lerp(P1, u), ang: -Math.atan2(S.h, RUN), sd: S.h / L1, cs: RUN / L1}; }
    if (s <= L1 + FLAT) return {p: P1.clone().lerp(P2, (s - L1) / FLAT), ang: 0, sd: 0, cs: 1};
    return {p: P2.clone().lerp(P3, clamp((s - L1 - FLAT) / L3, 0, 1)), ang: ANG3, sd: -Math.sin(ANG3), cs: Math.cos(ANG3)};
  };

  /* ---------- pista ---------- */
  const trackMat = std(0x7f89c8, {roughness: 0.4, metalness: 0.5});
  const rampL = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 1.6), trackMat); rampL.castShadow = rampL.receiveShadow = true; scene.add(rampL);
  const flat = box(FLAT + 0.3, 0.14, 1.6, trackMat, scene, {pos: [XB + FLAT / 2, -0.07, 0]});
  const rampR = box(L3, 0.14, 1.6, trackMat, scene, {pos: [(P2.x + P3.x) / 2, (P2.y + P3.y) / 2 - 0.07, 0], rot: [0, 0, ANG3]});
  rampR.scale.x = 1;
  const supMat = std(0x2a3380, {roughness: 0.6, transparent: true, opacity: 0.55});
  let sup = null;
  const rebuildLeft = () => {
    L1 = Math.hypot(RUN, S.h);
    const p0 = P0(), mid = p0.clone().lerp(P1, 0.5);
    rampL.geometry.dispose(); rampL.geometry = new THREE.BoxGeometry(L1 + 0.25, 0.14, 1.6);
    rampL.position.set(mid.x, mid.y - 0.07 / Math.cos(0), 0); rampL.rotation.z = -Math.atan2(S.h, RUN);
    rampL.position.y -= 0.0;
    const sh = new THREE.Shape(); sh.moveTo(XL, 0); sh.lineTo(XB, 0); sh.lineTo(XL, S.h - 0.1); sh.lineTo(XL, 0);
    if (sup) { sup.geometry.dispose(); scene.remove(sup); }
    sup = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 1.4, bevelEnabled: false}), supMat); sup.position.z = -0.7; sup.castShadow = false; scene.add(sup);
    handle.position.set(XL - 0.35, S.h + 0.25, 0);
    rule.userData.mark.position.y = S.h;
    hLabelEl.vis = true;
  };
  // soporte de la rampa derecha
  { const sh = new THREE.Shape(); sh.moveTo(P2.x, 0); sh.lineTo(P3.x, 0); sh.lineTo(P3.x, P3.y - 0.1); sh.lineTo(P2.x, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 1.4, bevelEnabled: false}), supMat); m.position.z = -0.7; scene.add(m); }
  for (const x of [XL - 0.1, P3.x + 0.1]) box(0.25, x < 0 ? 5 : 5, 1.7, std(0x2a3380, {roughness: 0.5}), scene, {pos: [x, x < 0 ? 0 : 2.25, 0], scale: [1, 0.001, 1], cast: false}).visible = false;
  box(0.3, 1.2, 1.8, std(0xff6a2b, {roughness: 0.5}), scene, {pos: [P3.x + 0.2, P3.y + 0.35, 0]}); // tope
  // regla de alturas
  const rule = new THREE.Group(); rule.position.set(XL - 1.3, 0, 0); scene.add(rule);
  box(0.12, 5.2, 0.12, metal(0xdfe6ff, 0.3), rule, {pos: [0, 2.6, 0]});
  for (let k = 0; k <= 5; k++) { box(0.5, 0.05, 0.1, std(0xffffff, {emissive: 0xffffff, emissiveIntensity: 0.4}), rule, {pos: [0.3, k, 0]}); const t = textSprite(k + ' m', {color: '#fff', size: 0.34}); t.position.set(-0.55, k, 0); rule.add(t); }
  rule.userData.mark = sph(0.14, emis(0xffd84a, 3), rule, {pos: [0.2, S.h, 0], cast: false}, 16);
  const handle = new THREE.Group(); scene.add(handle);
  sph(0.34, emis(0xffd84a, 1.6), handle, {cast: false}, 24);
  mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), emis(0xffffff, 1.2), handle, {cast: false}).rotation.x = Math.PI / 2;
  const hg = glowSprite(0xffd84a, 2.2, 0.6); handle.add(hg);
  const hLabelEl = addLabel(() => handle.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 'ARRASTRÁ PARA CAMBIAR LA ALTURA', 'tag');

  /* ---------- carrito ---------- */
  const cart = new THREE.Group(); scene.add(cart);
  const body = rbox(1.2, 0.32, 0.8, 0.08, std(0xff7a1a, {roughness: 0.3, metalness: 0.2}), cart, {pos: [0, 0.37, 0]});
  rbox(0.5, 0.22, 0.6, 0.06, std(0x35c8ff, {roughness: 0.2}), cart, {pos: [-0.2, 0.62, 0]});
  const wheels = [];
  for (const x of [-0.4, 0.4]) for (const z of [-0.43, 0.43]) { const w = cyl(0.18, 0.18, 0.14, std(0x222640, {roughness: 0.5}), cart, {pos: [x, 0.18, z], rot: [Math.PI / 2, 0, 0]}, 20); const hub = cyl(0.08, 0.08, 0.16, metal(0xdfe6ff, 0.3), w, {rot: [0, 0, 0]}, 12); wheels.push(w); }
  const cartLabel = addLabel(() => cart.position.clone().add(new THREE.Vector3(0, 1.3, 0)), '', 'tag');
  const cartHit = mesh(new THREE.BoxGeometry(1.5, 1.0, 1.1), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), cart, {pos: [0, 0.5, 0], cast: false, receive: false});

  // barras de energía en 3D (arriba, centradas)
  const bars = new THREE.Group(); bars.position.set(1.2, 5.6, -1.5); scene.add(bars);
  const BC = [[0x4d8bff, 'POTENCIAL'], [0xff9a1a, 'CINÉTICA'], [0xff4a3a, 'TÉRMICA']];
  const barMesh = BC.map(([c, n], i) => {
    const b = box(0.9, 1, 0.9, emis(c, 0.9), bars, {pos: [i * 1.6 - 1.6, 0.5, 0], cast: false});
    const t = textSprite(n, {color: '#fff', size: 0.32}); t.position.set(i * 1.6 - 1.6, -0.35, 0); bars.add(t);
    return b;
  });
  box(5.2, 0.08, 1.2, metal(0x30365e), bars, {pos: [0, -0.04, 0]});

  /* ---------- simulación ---------- */
  const reset = () => {
    S.s = 0; S.v = 0; S.running = false; S.Q = 0; S.released = false; S.maxRight = 0; S.flatMax = 0; S.stopped = false; S.hasRun = false; S.stopT = 0;
    S.E0 = S.m * G * S.h;
    place();
  };
  const place = () => {
    const a = at(S.s);
    cart.position.copy(a.p).add(new THREE.Vector3(-Math.sin(a.ang) * 0.14, Math.cos(a.ang) * 0.14, 0));
    cart.rotation.z = a.ang;
  };
  const release = () => {
    if (S.running) return;
    if (S.s > 0.05 || S.stopped) reset();
    S.running = true; S.released = true; S.relH = S.h; sfx.whoosh();
    if (S.h >= 4.0) UI.reto('alto', '¡SOLTASTE DESDE LO MÁS ALTO!');
    nova.say('EL CARRITO TIENE ENERGÍA POTENCIAL POR ESTAR EN ALTO. AL BAJAR, SE TRANSFORMA EN ENERGÍA DE MOVIMIENTO.', {id: 'rel'});
  };
  const step = (dt) => {
    if (!S.running) return;
    const mu = MU[S.mu];
    const sub = 20, d = dt / sub;
    for (let i = 0; i < sub; i++) {
      const a = at(S.s);
      const ag = G * a.sd, fr = mu * G * a.cs;
      let acc;
      if (Math.abs(S.v) < 1e-3) {
        if (Math.abs(ag) <= fr) { acc = 0; S.v = 0; } else acc = ag - Math.sign(ag) * fr;
      } else acc = ag - Math.sign(S.v) * fr;
      const vOld = S.v;
      S.v += acc * d;
      if (vOld !== 0 && Math.sign(vOld) !== Math.sign(S.v) && mu > 0 && Math.abs(ag) <= fr) S.v = 0; // se frena y queda quieto
      S.Q += mu * S.m * G * a.cs * Math.abs(S.v) * d;
      S.s += S.v * d;
      const lt = Ltot();
      if (S.s < 0) { S.s = 0; S.v = Math.abs(S.v) * 0.0; }
      if (S.s > lt) { S.s = lt; S.v = 0; }
    }
    place();
    S.wheel += S.v * dt / 0.18;
    const y = at(S.s).p.y;
    const onFlat = S.s > L1 && S.s < L1 + FLAT;
    if (onFlat) S.flatMax = Math.max(S.flatMax, Math.abs(S.v));
    if (S.s > L1 + FLAT) S.maxRight = Math.max(S.maxRight, y);
    if (S.flatMax > 8) UI.reto('veloz', '¡PASASTE A MÁS DE 8 M/S!');
    if (S.mu === 'sin' && S.maxRight > 0.97 * S.relH && S.relH > 1 && S.v < 0.5 && S.s > L1 + FLAT && S.relH <= HMAX) UI.reto('misma', '¡SIN ROZAMIENTO SUBE HASTA LA MISMA ALTURA!');
    if (S.mu !== 'sin' && Math.abs(S.v) < 0.02 && S.Q > 1) { S.stopT += dt; if (S.stopT > 0.8) { S.stopped = true; S.running = false; UI.reto('calor', '¡LA ENERGÍA QUE FALTA SE CONVIRTIÓ EN CALOR!'); nova.say('EL CARRITO SE FRENÓ. LA ENERGÍA QUE PERDIÓ SE CONVIRTIÓ EN CALOR POR EL ROZAMIENTO.', {id: 'stop'}); } } else S.stopT = 0;
  };
  const energies = () => {
    const y = at(S.s).p.y, pe = S.m * G * y, ke = 0.5 * S.m * S.v * S.v;
    return {pe, ke, q: S.Q, tot: S.E0};
  };

  /* ---------- entrada ---------- */
  let dragH = false;
  const mod = {
    title: 'MOVIMIENTO Y ENERGÍA', scene,
    nova: 'ARRASTRÁ LA ESFERA AMARILLA PARA CAMBIAR LA ALTURA DE LA RAMPA Y SOLTÁ EL CARRITO.',
    consigna: 'ELEGÍ LA ALTURA, SOLTÁ EL CARRITO Y MIRÁ LAS BARRAS DE ENERGÍA.',
    cam: {pos: [1.8, 5.0, 25], from: [1.8, 9, 34], target: [1.6, 2.2, 0], minD: 8, maxD: 36, minPolar: 0.7, maxPolar: 1.55, orbit: true},
    retos: [
      {id: 'alto', text: 'SOLTÁ EL CARRITO DESDE 4 M O MÁS'},
      {id: 'veloz', text: 'HACELO PASAR POR EL PISO A MÁS DE 8 M/S'},
      {id: 'misma', text: 'SIN ROZAMIENTO: ¿HASTA QUÉ ALTURA SUBE?'},
      {id: 'calor', text: 'CON ROZAMIENTO: DESCUBRÍ A DÓNDE VA LA ENERGÍA'},
    ],
    hints: ['ARRASTRÁ LA ESFERA AMARILLA HACIA ARRIBA O USÁ EL DESLIZADOR DE ALTURA. DESPUÉS APRETÁ SOLTAR.', 'MÁS ALTURA, MÁS ENERGÍA POTENCIAL. ABAJO, ESA ENERGÍA SE TRANSFORMA EN VELOCIDAD.', 'ELEGÍ "SIN ROZAMIENTO" Y SOLTÁ DESDE ARRIBA. FIJATE HASTA DÓNDE SUBE DEL OTRO LADO.', 'PROBÁ CON ROZAMIENTO: LA SUMA DE LAS TRES BARRAS SIGUE SIENDO LA MISMA.'],
    controls: () => [
      {k: 'slider', id: 'h', label: 'ALTURA DE LA RAMPA', min: HMIN, max: HMAX, step: 0.1, value: S.h, unit: 'm', dec: 1, onInput: (v) => { S.h = v; rebuildLeft(); reset(); }},
      {k: 'slider', id: 'm', label: 'MASA DEL CARRITO', min: 0.5, max: 5, step: 0.5, value: S.m, unit: 'kg', dec: 1, onInput: (v) => { S.m = v; S.E0 = S.m * G * S.h; UI.resetHints(); nova.say('LA MASA CAMBIA LA ENERGÍA, PERO NO LA VELOCIDAD. ¡COMPROBALO!', {id: 'masa'}); }},
      {k: 'seg', id: 'mu', label: 'ROZAMIENTO', value: S.mu, options: [{v: 'sin', label: 'SIN'}, {v: 'poco', label: 'POCO'}, {v: 'mucho', label: 'MUCHO'}], onChange: (v) => { S.mu = v; reset(); }},
      {k: 'row', items: [{label: 'SOLTAR', primary: true, onClick: release}, {label: 'VOLVER AL INICIO', onClick: reset}]},
      {k: 'group', label: 'MEDICIONES'},
      {k: 'meter', label: 'VELOCIDAD', get: () => ({v: Math.abs(S.v) / 9.5, text: fmt(Math.abs(S.v), 1) + ' m/s', color: '#ffb020'})},
      {k: 'meter', label: 'ENERGÍA POTENCIAL GRAVITATORIA', get: () => { const e = energies(); return {v: e.pe / Math.max(1, S.E0), text: fmt(e.pe, 1) + ' J', color: '#4d8bff'}; }},
      {k: 'meter', label: 'ENERGÍA CINÉTICA', get: () => { const e = energies(); return {v: e.ke / Math.max(1, S.E0), text: fmt(e.ke, 1) + ' J', color: '#ff9a1a'}; }},
      {k: 'meter', label: 'ENERGÍA TÉRMICA (ROZAMIENTO)', get: () => { const e = energies(); return {v: e.q / Math.max(1, S.E0), text: fmt(e.q, 1) + ' J', color: '#ff4a3a'}; }},
      {k: 'text', label: 'SUMA DE LAS TRES', get: () => { const e = energies(); return `${fmt(e.pe + e.ke + e.q, 1)} J (ENERGÍA INICIAL ${fmt(S.E0, 1)} J)`; }},
      {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'MODELO SIMPLIFICADO: CARRITO QUE DESLIZA (SIN ROTACIÓN DE RUEDAS), G = 9,8 M/S², SIN AIRE.')},
    ],
    onDown(ray) {
      const hh = pick([handle], true, ray);
      if (hh) { dragH = true; return true; }
      return false;
    },
    onMove(ray) {
      if (!dragH) return;
      const p = rayPlane(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0), ray);
      if (!p) return;
      const v = clamp(Math.round((p.y - 0.25) * 10) / 10, HMIN, HMAX);
      if (v !== S.h) { S.h = v; rebuildLeft(); reset(); UI.set('h', v); }
    },
    onUp() { dragH = false; },
    onClick(ray) { if (pick([cartHit], false, ray)) release(); },
    onHover(ray) { return !!pick([handle, cartHit], true, ray); },
    update(dt, t) {
      step(Math.min(dt, 0.033));
      wheels.forEach((w) => { w.rotation.y = S.wheel * 0; w.children[0].rotation.y = 0; w.rotation.x = Math.PI / 2; w.rotation.z = -S.wheel; });
      const e = energies(); const sc = 2.6 / Math.max(1, S.E0);
      [e.pe, e.ke, e.q].forEach((v, i) => { const hgt = Math.max(0.02, v * sc); barMesh[i].scale.y = hgt; barMesh[i].position.y = hgt / 2; });
      cartLabel.set(fmt(Math.abs(S.v), 1) + ' m/s');
      hLabelEl.vis = !S.running;
      handle.children[1].rotation.z += dt;
      hg.material.opacity = 0.5 + Math.sin(t * 3) * 0.12;
    },
    describe: () => { const e = energies(); return `Altura de la rampa: ${fmt(S.h, 1)} m. Masa: ${fmt(S.m, 1)} kg. Rozamiento: ${S.mu}.\nVelocidad: ${fmt(Math.abs(S.v), 1)} m/s.\nEnergía potencial: ${fmt(e.pe, 1)} J. Cinética: ${fmt(e.ke, 1)} J. Térmica: ${fmt(e.q, 1)} J.\nLa suma es ${fmt(e.pe + e.ke + e.q, 1)} J, igual a la energía inicial (${fmt(S.E0, 1)} J).`; },
    svg2d: () => { const e = energies(), sc = 100 / Math.max(1, S.E0); return `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Barras de energía">${[[e.pe, '#4d8bff', 'POTENCIAL'], [e.ke, '#ff9a1a', 'CINÉTICA'], [e.q, '#ff4a3a', 'TÉRMICA']].map(([v, c, n], i) => `<rect x="${40 + i * 120}" y="${120 - v * sc}" width="70" height="${Math.max(1, v * sc)}" fill="${c}"/><text x="${75 + i * 120}" y="136" fill="#fff" font-size="12" font-weight="800" text-anchor="middle">${n}</text>`).join('')}</svg>`; },
  };
  mod.test = {S, release, reset, setH: (v) => { S.h = v; rebuildLeft(); reset(); }, energies, setMu: (m) => { S.mu = m; reset(); }, hit: () => handle.position.clone()};
  rebuildLeft(); reset();
  return mod;
}
