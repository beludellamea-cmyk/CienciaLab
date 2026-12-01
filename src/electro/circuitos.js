// ELECTROLAB · Experimento 1: Construcción de circuitos.
// Física: análisis nodal (pila con resistencia interna, lámparas, interruptor y cables resistivos). La lámpara se enciende
// únicamente si hay un camino cerrado con corriente suficiente.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, rayPlaneY, fly} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, textSprite, keyLight, woodTex, Swarm, tube, shadows, V3} from '../lib/gfx.js';
import {h, clamp, fmt, ease} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const V_EMF = 3.0, R_INT = 0.3, R_LAMP = 6.0, R_CABLE = 0.02, R_SW = 0.01;
const P_LAMP_NOM = 1.5;
const CABLE_COLORS = [0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00, 0x8e24aa, 0x00acc1];

/** Resuelve un sistema lineal Ax=b por eliminación gaussiana con pivoteo. */
function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-12;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d;
      if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
    x[i] = s / (A[i][i] || 1e-12);
  }
  return x;
}

export function createCircuitos() {
  const scene = newScene(0x0d1236, [26, 70]);
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x1a1030, 0.7));
  const key = keyLight(scene, {pos: [3, 12, 6], intensity: 2.2, area: 11, far: 40, color: 0xfff1de});
  // cuarto
  mesh(new THREE.PlaneGeometry(80, 80), std(0x0f1440, {roughness: 0.5}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -3, 0], cast: false});
  box(40, 14, 0.5, std(0x151c5a, {roughness: 0.7}), scene, {pos: [0, 4, -9]});
  // mesa
  const wt = woodTex(); wt.repeat.set(2, 1);
  rbox(15, 0.6, 8.4, 0.12, std(0xffffff, {map: wt, roughness: 0.55}), scene, {pos: [0, -0.3, 0]});
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.5, 2.7, 0.5, std(0x5a3d22, {roughness: 0.6}), scene, {pos: [sx * 6.8, -1.65, sz * 3.6]});
  // tapete de laboratorio con cuadrícula
  const mat = mesh(new THREE.PlaneGeometry(14.2, 7.6), std(0x14234a, {roughness: 0.8}), scene, {pos: [0, 0.005, 0], rot: [-Math.PI / 2, 0, 0], cast: false});
  const grid = new THREE.GridHelper(14, 28, 0x2c4a9a, 0x1f3573); grid.position.y = 0.012; grid.scale.z = 7.6 / 14; scene.add(grid);
  const BX = 6.3, BZ = 3.2;

  const comps = [];
  const terms = [];
  const bodyPick = [];
  const lampMat = (c) => emis(c, 0);

  const mkTerm = (comp, name, local) => {
    const t = {id: terms.length, name, comp, local: new THREE.Vector3(...local), node: terms.length, ring: null};
    const g = comp.group;
    const post = cyl(0.1, 0.12, 0.22, metal(0xe8c46a, 0.25), g, {pos: [local[0], local[1], local[2]]}, 18);
    const nut = mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 20), metal(0xcfa84a, 0.3), g, {pos: [local[0], local[1] - 0.05, local[2]], rot: [Math.PI / 2, 0, 0]});
    const ring = mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 32), emis(0xffffff, 0), g, {pos: [local[0], local[1] + 0.02, local[2]], rot: [Math.PI / 2, 0, 0], cast: false});
    ring.visible = false;
    const hit = mesh(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), g, {pos: [local[0], local[1] + 0.1, local[2]], cast: false, receive: false});
    hit.userData.term = t; t.ring = ring; t.hit = hit; t.post = post;
    comp.terms.push(t); terms.push(t);
    return t;
  };
  const wp = (t) => t.comp.group.localToWorld(t.local.clone());

  // --- PILA ---
  const mkBattery = () => {
    const g = new THREE.Group(); scene.add(g);
    const c = {kind: 'pila', name: 'PILA', group: g, hw: 1.5, hd: 0.7, terms: [], g};
    rbox(2.8, 0.3, 1.2, 0.08, std(0x20253f, {roughness: 0.5}), g, {pos: [0, 0.15, 0]}).userData.comp = c;
    const body1 = cyl(0.36, 0.36, 1.9, std(0x2c9a4a, {roughness: 0.35, metalness: 0.2}), g, {pos: [0, 0.62, 0.0], rot: [0, 0, Math.PI / 2]}); body1.userData.comp = c;
    cyl(0.365, 0.365, 0.5, std(0xd9b94a, {roughness: 0.3, metalness: 0.5}), g, {pos: [0, 0.62, 0], rot: [0, 0, Math.PI / 2]}).userData.comp = c;
    cyl(0.14, 0.14, 0.16, metal(0xe9eaf3, 0.25), g, {pos: [1.03, 0.62, 0], rot: [0, 0, Math.PI / 2]}).userData.comp = c;
    cyl(0.36, 0.36, 0.06, metal(0xbfc3d6, 0.25), g, {pos: [-0.96, 0.62, 0], rot: [0, 0, Math.PI / 2]}).userData.comp = c;
    const plus = textSprite('+', {color: '#ff5a5a', size: 0.5}); plus.position.set(1.0, 1.45, 0); g.add(plus);
    const minus = textSprite('−', {color: '#7ab8ff', size: 0.5}); minus.position.set(-1.0, 1.45, 0); g.add(minus);
    mkTerm(c, 'PILA +', [1.0, 1.0, -0.05]); mkTerm(c, 'PILA −', [-1.0, 1.0, -0.05]);
    c.glow = glowSprite(0xff7a40, 3.2, 0); c.glow.position.set(0, 0.8, 0); g.add(c.glow);
    return c;
  };
  // --- LÁMPARA ---
  const mkLamp = (n) => {
    const g = new THREE.Group(); scene.add(g);
    const c = {kind: 'lampara', name: 'LÁMPARA ' + n, group: g, hw: 0.95, hd: 0.9, terms: [], g, b: 0, bs: 0};
    rbox(1.8, 0.3, 1.5, 0.08, std(0x20253f, {roughness: 0.5}), g, {pos: [0, 0.15, 0]}).userData.comp = c;
    cyl(0.4, 0.46, 0.34, metal(0xb9bfd8, 0.3), g, {pos: [0, 0.46, -0.1]}).userData.comp = c;
    for (let k = 0; k < 3; k++) mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 24), metal(0x8a90ac, 0.4), g, {pos: [0, 0.38 + k * 0.1, -0.1], rot: [Math.PI / 2, 0, 0]});
    const bulb = lathe([[0.001, 0], [0.22, 0.02], [0.36, 0.16], [0.6, 0.55], [0.64, 0.95], [0.42, 1.4], [0.001, 1.55]], glass(0xfff4cf, 0.3), g, {pos: [0, 0.63, -0.1], cast: false});
    bulb.userData.comp = c;
    cyl(0.025, 0.025, 0.5, metal(0x777f9a), g, {pos: [-0.15, 0.95, -0.1]}); cyl(0.025, 0.025, 0.5, metal(0x777f9a), g, {pos: [0.15, 0.95, -0.1]});
    c.fil = tube([[-0.15, 1.2, -0.1], [-0.08, 1.28, -0.1], [0, 1.18, -0.1], [0.08, 1.28, -0.1], [0.15, 1.2, -0.1]], 0.025, new THREE.MeshStandardMaterial({color: 0x555a70, emissive: 0xffaa33, emissiveIntensity: 0, roughness: 0.4}), g, {cast: false}, 20, 8);
    c.glow = glowSprite(0xffd27a, 4.5, 0); c.glow.position.set(0, 1.35, -0.1); g.add(c.glow);
    c.light = new THREE.PointLight(0xffc870, 0, 12, 2); c.light.position.set(0, 1.5, -0.1); g.add(c.light);
    c.bulbMat = bulb.material;
    mkTerm(c, `LÁMPARA ${n} · A`, [-0.55, 0.4, 0.5]); mkTerm(c, `LÁMPARA ${n} · B`, [0.55, 0.4, 0.5]);
    return c;
  };
  // --- INTERRUPTOR ---
  const mkSwitch = () => {
    const g = new THREE.Group(); scene.add(g);
    const c = {kind: 'interruptor', name: 'INTERRUPTOR', group: g, hw: 1.0, hd: 0.7, terms: [], g, open: true};
    rbox(2.0, 0.3, 1.2, 0.08, std(0x20253f, {roughness: 0.5}), g, {pos: [0, 0.15, 0]}).userData.comp = c;
    box(0.3, 0.25, 0.3, metal(0xb9bfd8), g, {pos: [-0.65, 0.4, 0]}).userData.comp = c;
    box(0.3, 0.25, 0.3, metal(0xb9bfd8), g, {pos: [0.65, 0.4, 0]}).userData.comp = c;
    const lever = new THREE.Group(); lever.position.set(-0.65, 0.58, 0); g.add(lever);
    const arm = box(1.3, 0.1, 0.22, metal(0xd6d9ea, 0.3), lever, {pos: [0.65, 0, 0]}); arm.userData.lever = c;
    const knob = sph(0.17, std(0xe53935, {roughness: 0.3}), lever, {pos: [0.65, 0.17, 0]}, 20); knob.userData.lever = c;
    const hitL = mesh(new THREE.BoxGeometry(1.4, 0.5, 0.6), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), lever, {pos: [0.65, 0.1, 0], cast: false, receive: false});
    hitL.userData.lever = c;
    c.lever = lever; c.leverAng = 0.9;
    mkTerm(c, 'INTERRUPTOR · A', [-0.65, 0.62, 0.38]); mkTerm(c, 'INTERRUPTOR · B', [0.65, 0.62, 0.38]);
    c.spark = glowSprite(0xfff0a0, 1.2, 0); c.spark.position.set(0.55, 0.7, 0); g.add(c.spark);
    return c;
  };
  const pila = mkBattery(), l1 = mkLamp(1), l2 = mkLamp(2), sw = mkSwitch();
  comps.push(pila, sw, l1, l2);
  const HOME = [[-4.4, 0.4], [-1.3, 2.4], [1.9, -1.5], [4.8, 1.3]];
  const goHome = () => comps.forEach((c, i) => c.group.position.set(HOME[i][0], 0, HOME[i][1]));
  goHome();
  comps.forEach((c) => c.group.traverse((o) => { if (o.isMesh && o.material.colorWrite !== false) bodyPick.push(o); }));
  const hitTerms = terms.map((t) => t.hit);

  /* ---------- cables ---------- */
  const cables = [];
  const cableGroup = new THREE.Group(); scene.add(cableGroup);
  const cableMat = (c) => std(c, {roughness: 0.4, metalness: 0.05});
  const hitMat = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  const cableCurve = (a, b) => {
    const A = wp(a), B = wp(b), d = A.distanceTo(B);
    const lift = 0.7 + Math.min(1.6, d * 0.18);
    const pts = [A.clone(), A.clone().add(new THREE.Vector3(0, 0.55, 0)), A.clone().lerp(B, 0.3).add(new THREE.Vector3(0, lift, 0.0)), A.clone().lerp(B, 0.7).add(new THREE.Vector3(0, lift, 0.0)), B.clone().add(new THREE.Vector3(0, 0.55, 0)), B.clone()];
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  };
  const rebuildCable = (c) => {
    const curve = cableCurve(c.a, c.b);
    c.curve = curve;
    c.len = curve.getLength();
    if (c.mesh) { c.mesh.geometry.dispose(); c.hit.geometry.dispose(); c.mesh.geometry = new THREE.TubeGeometry(curve, 40, 0.075, 8); c.hit.geometry = new THREE.TubeGeometry(curve, 24, 0.24, 6); }
  };
  const addCable = (a, b, silent) => {
    if (a === b) return null;
    if (cables.some((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a))) return null;
    const c = {a, b, col: CABLE_COLORS[cables.length % CABLE_COLORS.length], I: 0};
    const curve = cableCurve(a, b);
    c.curve = curve; c.len = curve.getLength();
    c.mesh = mesh(new THREE.TubeGeometry(curve, 40, 0.075, 8), cableMat(c.col), cableGroup);
    c.hit = mesh(new THREE.TubeGeometry(curve, 24, 0.24, 6), hitMat, cableGroup, {cast: false, receive: false});
    c.hit.userData.cable = c; c.mesh.userData.cable = c;
    cables.push(c);
    if (!silent) sfx.zap();
    recompute();
    UI.resetHints();
    refreshCableList();
    return c;
  };
  const removeCable = (c) => {
    c.mesh.geometry.dispose(); c.hit.geometry.dispose(); cableGroup.remove(c.mesh); cableGroup.remove(c.hit);
    cables.splice(cables.indexOf(c), 1);
    sfx.pop(); recompute(); refreshCableList();
  };
  const clearCables = () => { [...cables].forEach((c) => { c.mesh.geometry.dispose(); c.hit.geometry.dispose(); cableGroup.remove(c.mesh); cableGroup.remove(c.hit); }); cables.length = 0; recompute(); refreshCableList(); };

  /* ---------- solución del circuito ---------- */
  let sol = {I: 0, vt: 0, lampP: [0, 0], lampI: [0, 0], batI: 0, short: false, closed: false, segs: []};
  const recompute = () => {
    const n = terms.length;
    const els = []; // {a,b,g,kind,ref}
    const idx = (t) => t.node;
    els.push({a: idx(pila.terms[0]), b: idx(pila.terms[1]), g: 1 / R_INT, kind: 'bat'});
    [l1, l2].forEach((l) => els.push({a: idx(l.terms[0]), b: idx(l.terms[1]), g: 1 / R_LAMP, kind: 'lamp', ref: l}));
    if (!sw.open) els.push({a: idx(sw.terms[0]), b: idx(sw.terms[1]), g: 1 / R_SW, kind: 'sw'});
    cables.forEach((c) => els.push({a: idx(c.a), b: idx(c.b), g: 1 / R_CABLE, kind: 'cable', ref: c}));
    const gnd = idx(pila.terms[1]), pos = idx(pila.terms[0]);
    const map = []; for (let i = 0; i < n; i++) if (i !== gnd) map.push(i);
    const A = map.map(() => map.map(() => 0)), b = map.map(() => 0);
    const mi = (i) => map.indexOf(i);
    const add = (i, j, g) => { const p = mi(i), q = mi(j); if (p >= 0) A[p][p] += g; if (q >= 0) A[q][q] += g; if (p >= 0 && q >= 0) { A[p][q] -= g; A[q][p] -= g; } };
    els.forEach((e) => add(e.a, e.b, e.g));
    map.forEach((_, i) => { A[i][i] += 1e-9; });
    const I0 = V_EMF / R_INT; // fuente de Norton: inyecta en +
    if (mi(pos) >= 0) b[mi(pos)] += I0;
    const x = gauss(A, b);
    const v = new Array(n).fill(0); map.forEach((node, i) => { v[node] = x[i]; });
    const cur = (e) => e.g * (v[e.a] - v[e.b]);
    sol.lampI = [0, 0]; sol.lampP = [0, 0];
    sol.segs = [];
    els.forEach((e) => {
      const I = cur(e);
      if (e.kind === 'bat') { sol.batI = (I0 - I); sol.vt = v[pos] - v[gnd]; }
      if (e.kind === 'lamp') { const k = e.ref === l1 ? 0 : 1; sol.lampI[k] = I; sol.lampP[k] = I * I * R_LAMP; }
      if (e.kind === 'cable') { e.ref.I = I; }
    });
    sol.I = sol.batI;
    sol.short = sol.I > 2.0;
    sol.closed = sol.I > 0.02;
    // segmentos para animar la corriente: cables y puentes internos de cada componente
    cables.forEach((c) => sol.segs.push({curve: c.curve, len: c.len, I: c.I, key: c}));
    els.forEach((e) => {
      if (e.kind === 'cable' || e.kind === 'bat') return;
      const A_ = terms[e.a], B_ = terms[e.b];
      const pa = wp(A_), pb = wp(B_);
      pa.y += 0.0; pb.y += 0.0;
      sol.segs.push({curve: new THREE.LineCurve3(pa, pb), len: pa.distanceTo(pb), I: cur(e), key: e});
    });
    // dentro de la pila la corriente circula de − a +
    { const pa = wp(pila.terms[1]), pb = wp(pila.terms[0]); sol.segs.push({curve: new THREE.LineCurve3(pa, pb), len: pa.distanceTo(pb), I: sol.batI, key: 'bat'}); }
    evalGoals();
  };

  /* ---------- retos ---------- */
  let hadLit = false;
  const evalGoals = () => {
    const b1 = lampB(0), b2 = lampB(1);
    if (b1 > 0.2 || b2 > 0.2) UI.reto('una', '¡ENCENDISTE UNA LÁMPARA!');
    if (b1 > 0.78 && b2 > 0.78) UI.reto('paralelo', '¡DOS LÁMPARAS CON BRILLO COMPLETO!');
    if (b1 > 0.08 && b2 > 0.08 && b1 < 0.6 && b2 < 0.6 && Math.abs(b1 - b2) < 0.1) { UI.reto('serie', '¡DESCUBRISTE EL CIRCUITO EN SERIE!'); }
    if (b1 > 0.2 || b2 > 0.2) hadLit = true;
    if (hadLit && sw.userToggled && b1 < 0.02 && b2 < 0.02 && sw.open && cables.length >= 2 && inLoopSwitch()) UI.reto('switch', '¡APAGASTE CON EL INTERRUPTOR!');
  };
  const inLoopSwitch = () => cables.some((c) => sw.terms.includes(c.a) || sw.terms.includes(c.b));
  const lampB = (k) => Math.pow(clamp(sol.lampP[k] / P_LAMP_NOM, 0, 1.3), 0.7);

  /* ---------- selección y cableado ---------- */
  let selTerm = null, hoverTerm = null;
  const hoverLabel = addLabel(() => (hoverTerm ? wp(hoverTerm).add(new THREE.Vector3(0, 0.5, 0)) : null), '', 'tag');
  const setSel = (t) => {
    if (selTerm) selTerm.ring.visible = false;
    selTerm = t;
    if (t) { t.ring.visible = true; t.ring.material.emissive.set(0xffd84a); t.ring.material.emissiveIntensity = 2.5; }
  };
  const clickTerm = (t) => {
    if (!selTerm) { setSel(t); sfx.pop(); UI.set('from', String(t.id)); nova.say('AHORA TOCÁ OTRO BORNE PARA CONECTARLO CON UN CABLE.', {id: 'c2'}); return; }
    if (selTerm === t) { setSel(null); sfx.soft(); return; }
    const a = selTerm; setSel(null);
    const c = addCable(a, t);
    if (!c) nova.say('ESOS DOS BORNES YA ESTÁN CONECTADOS.');
    else describeNow();
  };
  const describeNow = () => {
    if (sol.short) nova.say('¡CORTOCIRCUITO! LA CORRIENTE VA DIRECTO SIN PASAR POR UNA LÁMPARA. LA PILA SE CALIENTA. PONÉ UNA LÁMPARA EN EL CAMINO.', {id: 'short'});
  };

  /* ---------- entrada ---------- */
  let drag = null, pend = null;
  const overlap = (c, x, z) => comps.some((o) => o !== c && Math.abs(o.group.position.x - x) < o.hw + c.hw - 0.05 && Math.abs(o.group.position.z - z) < o.hd + c.hd - 0.05);
  const classify = (ray) => {
    const th = pick(hitTerms, false, ray);
    if (th) return {type: 'term', t: th.object.userData.term};
    const lh = pick(comps.filter((c) => c.kind === 'interruptor').map((c) => c.group), true, ray);
    if (lh && lh.object.userData.lever) return {type: 'lever', c: lh.object.userData.lever};
    const ch = pick(cables.map((c) => c.hit), false, ray);
    const bh = pick(bodyPick, false, ray);
    if (ch && (!bh || ch.distance < bh.distance)) return {type: 'cable', c: ch.object.userData.cable};
    if (bh) { let o = bh.object; let comp = o.userData.comp; if (!comp) { let p = o.parent; while (p && !comp) { comp = comps.find((c) => c.group === p); p = p.parent; } } if (comp) return {type: 'body', c: comp, pt: bh.point}; }
    return null;
  };
  const mod = {
    title: 'CONSTRUIR CIRCUITOS', scene,
    nova: 'ARMÁ UN CIRCUITO CERRADO PARA ENCENDER LA LÁMPARA. ARRASTRÁ LAS PIEZAS Y UNÍ LOS BORNES CON CABLES.',
    consigna: 'CONECTÁ LA PILA, UNA LÁMPARA Y CABLES PARA FORMAR UN CIRCUITO CERRADO.',
    cam: {pos: [0, 10.2, 9.6], from: [0, 16, 15], target: [0, 0.3, 0.4], minD: 5, maxD: 22, minPolar: 0.25, maxPolar: 1.35, orbit: true},
    retos: [
      {id: 'una', text: 'ENCENDÉ UNA LÁMPARA'},
      {id: 'switch', text: 'APAGALA CON EL INTERRUPTOR'},
      {id: 'paralelo', text: 'ENCENDÉ DOS LÁMPARAS CON BRILLO COMPLETO'},
      {id: 'serie', text: 'ENCENDÉ DOS LÁMPARAS EN SERIE (BRILLAN MENOS)'},
    ],
    onDown(ray) {
      const c = classify(ray);
      pend = null;
      if (!c) return false;
      if (c.type === 'body') {
        const p = c.c.group.position; const hit = rayPlaneY(0.5, ray);
        drag = {c: c.c, dx: hit ? hit.x - p.x : 0, dz: hit ? hit.z - p.z : 0, moved: false};
        return true;
      }
      pend = c; return true;
    },
    onMove(ray) {
      if (!drag) return;
      const hit = rayPlaneY(0.5, ray); if (!hit) return;
      const c = drag.c;
      const nx = clamp(hit.x - drag.dx, -BX + c.hw, BX - c.hw), nz = clamp(hit.z - drag.dz, -BZ + c.hd, BZ - c.hd);
      if (!overlap(c, nx, nz)) { c.group.position.set(nx, 0, nz); drag.moved = true; refreshCables(c); }
    },
    onUp() { if (drag) { if (drag.moved) { recompute(); sfx.soft(); } drag = null; } },
    onTap(ray) {
      const c = pend; pend = null;
      if (!c) return;
      if (c.type === 'term') clickTerm(c.t);
      else if (c.type === 'lever') toggleSwitch(true);
      else if (c.type === 'cable') removeCable(c.c);
    },
    onClick() { if (selTerm) { setSel(null); } },
    onHover(ray) {
      const c = classify(ray);
      hoverTerm = c && c.type === 'term' ? c.t : null;
      if (hoverTerm) hoverLabel.set(hoverTerm.name);
      hoverLabel.vis = !!hoverTerm;
      return !!c;
    },
  };
  const refreshCables = (comp) => { cables.forEach((c) => { if (c.a.comp === comp || c.b.comp === comp) rebuildCable(c); }); };
  const toggleSwitch = (user) => {
    sw.open = !sw.open; sw.userToggled = sw.userToggled || user; sfx.click();
    UI.set('sw', sw.open);
    recompute();
    sw.spark.material.opacity = sw.open ? 0 : 0.9;
  };

  /* ---------- panel ---------- */
  const termOpts = () => terms.map((t) => ({v: String(t.id), label: t.name}));
  let fromV = '0', toV = '1', delV = '0';
  const cableLabel = (c) => `${c.a.name} ↔ ${c.b.name}`;
  let cableList = null;
  const refreshCableList = () => {
    const sel = UI.el('delc')[0]; if (!sel) return;
    const opts = cables.length ? cables.map((c, i) => ({v: String(i), label: cableLabel(c)})) : [{v: '-1', label: '(NO HAY CABLES)'}];
    sel.replaceChildren(...opts.map((o) => h('option', {value: o.v}, o.label)));
    UI.el('delc').slice(1).forEach((s) => s.replaceChildren(...opts.map((o) => h('option', {value: o.v}, o.label))));
  };
  const energy = () => {
    const pc = V_EMF * sol.I, pe = sol.vt * sol.I, pl = sol.lampP[0] + sol.lampP[1];
    return {pc, pe, light: pl * 0.05, heat: pc - pl * 0.05};
  };
  mod.controls = () => [
    {k: 'group', label: 'MESA: PILA, LÁMPARAS E INTERRUPTOR'},
    {k: 'toggle', id: 'sw', label: 'INTERRUPTOR: ' + (sw.open ? 'ABIERTO' : 'CERRADO'), value: !sw.open, onChange: () => toggleSwitch(true)},
    {k: 'group', label: 'CONECTAR SIN ARRASTRAR'},
    {k: 'select', id: 'from', label: 'DESDE EL BORNE', options: termOpts(), value: fromV, onChange: (v) => { fromV = v; }},
    {k: 'select', id: 'to', label: 'HASTA EL BORNE', options: termOpts(), value: toV, onChange: (v) => { toV = v; }},
    {k: 'btn', label: 'CONECTAR CON UN CABLE', primary: true, onClick: () => { const c = addCable(terms[+fromV], terms[+toV]); if (!c) nova.say('ELEGÍ DOS BORNES DISTINTOS QUE TODAVÍA NO ESTÉN UNIDOS.'); else describeNow(); }},
    {k: 'select', id: 'delc', label: 'QUITAR UN CABLE', options: cables.length ? cables.map((c, i) => ({v: String(i), label: cableLabel(c)})) : [{v: '-1', label: '(NO HAY CABLES)'}], onChange: (v) => { delV = v; }},
    {k: 'row', items: [{label: 'QUITAR', onClick: () => { const i = +(UI.el('delc')[0]?.value ?? -1); if (cables[i]) removeCable(cables[i]); }}, {label: 'QUITAR TODOS', onClick: () => { clearCables(); setSel(null); }}, {label: 'ORDENAR MESA', onClick: () => { goHome(); cables.forEach(rebuildCable); recompute(); }}]},
    {k: 'group', label: 'QUÉ PASA EN EL CIRCUITO'},
    {k: 'text', get: () => (sol.short ? '¡CORTOCIRCUITO! LA CORRIENTE NO PASA POR NINGUNA LÁMPARA.' : sol.closed ? 'CIRCUITO CERRADO: CIRCULA CORRIENTE.' : 'CIRCUITO ABIERTO: NO HAY CAMINO COMPLETO, NO CIRCULA CORRIENTE.')},
    {k: 'meter', label: 'CORRIENTE', get: () => ({v: sol.I / 1.2, text: fmt(Math.min(sol.I, 9.99), 2) + ' A', color: '#ffd84a'})},
    {k: 'meter', label: 'LÁMPARA 1', get: () => ({v: lampB(0), text: lampB(0) > 0.02 ? 'ENCENDIDA ' + Math.round(lampB(0) * 100) + '%' : 'APAGADA', color: '#ffe27a'})},
    {k: 'meter', label: 'LÁMPARA 2', get: () => ({v: lampB(1), text: lampB(1) > 0.02 ? 'ENCENDIDA ' + Math.round(lampB(1) * 100) + '%' : 'APAGADA', color: '#ffe27a'})},
    {k: 'group', label: 'TRANSFORMACIONES DE ENERGÍA'},
    {k: 'meter', label: 'QUÍMICA (SE GASTA EN LA PILA)', get: () => ({v: energy().pc / 4, text: fmt(energy().pc, 2) + ' W', color: '#8dff4a'})},
    {k: 'meter', label: 'ELÉCTRICA (VIAJA POR LOS CABLES)', get: () => ({v: energy().pe / 4, text: fmt(energy().pe, 2) + ' W', color: '#ffe14a'})},
    {k: 'meter', label: 'LUMÍNICA', get: () => ({v: energy().light / 4, text: fmt(energy().light, 2) + ' W', color: '#fff3a0'})},
    {k: 'meter', label: 'TÉRMICA (CALOR)', get: () => ({v: energy().heat / 4, text: fmt(energy().heat, 2) + ' W', color: '#ff6a2b'})},
    {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.4rem 0 0', opacity: 0.9}}, 'MODELO SIMPLIFICADO: PILA DE 3 V, LÁMPARAS INCANDESCENTES (CASI TODO ES CALOR) Y CABLES IDEALES.')},
  ];
  // pistas progresivas
  const wire = (pairs) => pairs.forEach(([a, b]) => addCable(terms[a], terms[b]));
  const missing = () => {
    // solución base: pila+ → lámpara 1 A ; lámpara 1 B → pila −
    const need = [[0, 2], [3, 1]];
    return need.filter(([a, b]) => !cables.some((c) => (c.a.id === a && c.b.id === b) || (c.a.id === b && c.b.id === a)));
  };
  const flash = (ts) => { ts.forEach((t) => { t.ring.visible = true; t.ring.material.emissive.set(0x35ffa8); t.ring.material.emissiveIntensity = 3; }); setTimeout(() => ts.forEach((t) => { if (t !== selTerm) t.ring.visible = false; }), 3500); };
  mod.hints = () => [
    'LA LÁMPARA SE ENCIENDE CUANDO LA CORRIENTE TIENE UN CAMINO COMPLETO: SALE DEL + DE LA PILA, PASA POR LA LÁMPARA Y VUELVE AL −.',
    {text: 'UNÍ EL BORNE + DE LA PILA CON UN BORNE DE LA LÁMPARA 1. TE LOS MARQUÉ EN VERDE.', fx: () => flash([terms[0], terms[2]])},
    {text: 'AHORA UNÍ EL OTRO BORNE DE LA LÁMPARA 1 CON EL − DE LA PILA.', fx: () => flash([terms[3], terms[1]])},
    {text: 'TE CONECTO UN CABLE QUE FALTA. FIJATE POR DÓNDE VA LA CORRIENTE.', fx: () => { const m = missing(); if (m.length) wire([m[0]]); }},
  ];
  mod.focusReto = () => {};

  /* ---------- animación ---------- */
  const dots = new Swarm(260, new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({color: 0xfff2a8, toneMapped: false}), scene);
  const dotPhase = new Map();
  mod.update = (dt, t) => {
    // lámparas
    [l1, l2].forEach((l, k) => {
      const b = lampB(k);
      l.bs += (b - l.bs) * Math.min(1, dt * 10);
      l.fil.material.emissiveIntensity = l.bs * 6;
      l.bulbMat.emissive = l.bulbMat.emissive || new THREE.Color(); l.bulbMat.emissive.setRGB(1, 0.8, 0.4); l.bulbMat.emissiveIntensity = l.bs * 0.6;
      l.glow.material.opacity = l.bs * 0.95; l.glow.scale.setScalar(2.6 + l.bs * 3);
      l.light.intensity = l.bs * 70;
    });
    // pila caliente
    pila.glow.material.opacity += ((sol.short ? 0.9 : 0) - pila.glow.material.opacity) * 0.15;
    // interruptor
    const target = sw.open ? 0.9 : 0.0;
    sw.leverAng += (target - sw.leverAng) * Math.min(1, dt * 14);
    sw.lever.rotation.z = sw.leverAng;
    sw.spark.material.opacity = (!sw.open && sol.I > 0.05) ? 0.25 + Math.sin(t * 20) * 0.1 : 0;
    // puntos de corriente
    let n = 0;
    for (const s of sol.segs) {
      const I = Math.abs(s.I);
      if (I < 0.01 || s.len < 0.05) continue;
      const dir = s.I > 0 ? 1 : -1;
      const cnt = Math.max(2, Math.min(12, Math.round(s.len / 0.75)));
      const speed = 0.9 + Math.min(3, I * 3);
      const ph = ((dotPhase.get(s.key) || 0) + (dt * speed * dir) / s.len);
      const phn = ((ph % 1) + 1) % 1;
      dotPhase.set(s.key, phn);
      for (let i = 0; i < cnt && n < 260; i++) {
        const u = (phn + i / cnt) % 1;
        const p = s.curve.getPointAt(u);
        dots.set(n++, p.x, p.y + 0.02, p.z, 0.8 + Math.min(1, I) * 0.5);
      }
    }
    for (let i = n; i < 260; i++) dots.set(i, 0, -50, 0, 0.0001);
    dots.commit();
    terms.forEach((tm) => { if (tm.ring.visible && tm !== selTerm) tm.ring.rotation.z += dt * 2; });
  };
  mod.describe = () => {
    const lines = [sol.short ? 'CORTOCIRCUITO: la corriente no pasa por ninguna lámpara.' : sol.closed ? 'El circuito está cerrado y circula corriente.' : 'El circuito está abierto: no circula corriente.'];
    lines.push(`Corriente: ${fmt(Math.min(sol.I, 9.99), 2)} A. Lámpara 1: ${lampB(0) > 0.02 ? 'encendida ' + Math.round(lampB(0) * 100) + '%' : 'apagada'}. Lámpara 2: ${lampB(1) > 0.02 ? 'encendida ' + Math.round(lampB(1) * 100) + '%' : 'apagada'}.`);
    lines.push('Interruptor: ' + (sw.open ? 'abierto' : 'cerrado') + '.');
    lines.push('Cables: ' + (cables.length ? cables.map(cableLabel).join('; ') : 'ninguno') + '.');
    const e = energy();
    lines.push(`Energía: química ${fmt(e.pc, 2)} W → eléctrica ${fmt(e.pe, 2)} W → luz ${fmt(e.light, 2)} W y calor ${fmt(e.heat, 2)} W.`);
    return lines.join('\n');
  };
  mod.svg2d = () => {
    const on = (k) => lampB(k);
    const lamp = (x, k, name) => `<g><circle cx="${x}" cy="90" r="30" fill="${on(k) > 0.02 ? `rgb(255,${200 + on(k) * 50 | 0},${80 + on(k) * 100 | 0})` : '#2a2f55'}" stroke="#fff" stroke-width="4"/><text x="${x}" y="150" fill="#fff" font-size="14" font-weight="800" text-anchor="middle">${name}</text></g>`;
    return `<svg class="diag" viewBox="0 0 600 180" role="img" aria-label="Esquema del circuito"><rect x="20" y="60" width="90" height="60" rx="10" fill="#2c9a4a" stroke="#fff" stroke-width="4"/><text x="65" y="95" fill="#fff" font-size="18" font-weight="800" text-anchor="middle">PILA</text>${lamp(250, 0, 'LÁMPARA 1')}${lamp(380, 1, 'LÁMPARA 2')}<rect x="480" y="70" width="90" height="40" rx="8" fill="${sw.open ? '#555' : '#e8c46a'}" stroke="#fff" stroke-width="4"/><text x="525" y="97" fill="#07041c" font-size="14" font-weight="800" text-anchor="middle">${sw.open ? 'ABIERTO' : 'CERRADO'}</text><text x="525" y="150" fill="#fff" font-size="14" font-weight="800" text-anchor="middle">INTERRUPTOR</text></svg>`;
  };
  mod.test = {
    connect: (a, b) => !!addCable(terms[a], terms[b], true), toggle: () => toggleSwitch(true), clear: clearCables, terms, comps, sol: () => sol, lampB, cables: () => cables.length,
    termScreen: (i) => { const p = wp(terms[i]); p.y += 0.1; return p; }, setOpen: (o) => { if (sw.open !== o) toggleSwitch(true); }, move: (ci, x, z) => { comps[ci].group.position.set(x, 0, z); refreshCables(comps[ci]); recompute(); },
  };
  mod.exit = () => {};
  recompute();
  return mod;
}
