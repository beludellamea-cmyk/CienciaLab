// ELECTROLAB · Experimento 5: Central hidroeléctrica (agua → turbina → generador → ciudad), con vista explosionada y corte del generador.
// Modelo: P = ρ·g·Q·h·η (ρ=1000 kg/m³, g=9,8 m/s², η=0,85). Un solo parámetro de compuerta (Q) mueve todo.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, tween} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, keyLight, gridTex, Swarm, setOpacity} from '../lib/gfx.js';
import {h, clamp, fmt} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const RHO = 1000, G = 9.8, ETA = 0.85, QMAX = 60; // m³/s
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createHidro() {
  const scene = newScene(0x0a2038, [40, 110]);
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x1a2a3a, 0.9));
  keyLight(scene, {pos: [6, 14, 10], intensity: 2.2, area: 16, far: 60, color: 0xfff3dc});
  const S = {gate: 0, head: 30, explode: 0, cut: false, view: 'central', city: 0, rot: 0, rotG: 0, phase: 0, units: 0, seen: new Set(), maxP: 0};
  const Qf = () => S.gate * QMAX, Pw = () => RHO * G * Qf() * S.head * ETA; // W
  const Pcity = () => Pw();

  /* ---------- terreno, embalse, represa ---------- */
  mesh(new THREE.PlaneGeometry(80, 40), std(0x2c5a3a, {roughness: 0.95}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -0.02, 2], cast: false});
  const lake = mesh(new THREE.BoxGeometry(11, 0.2, 9), new THREE.MeshPhysicalMaterial({color: 0x2e8fd6, roughness: 0.15, transmission: 0.1, transparent: true, opacity: 0.9}), scene, {pos: [-12.5, 6.1, -1], cast: false});
  const wlevel = mesh(new THREE.BoxGeometry(11, 6, 9), new THREE.MeshStandardMaterial({color: 0x1c6fb2, transparent: true, opacity: 0.55, roughness: 0.2}), scene, {pos: [-12.5, 3.1, -1], cast: false});
  const hill = mesh(new THREE.BoxGeometry(14, 6.4, 12), std(0x4b6b3e, {roughness: 0.95}), scene, {pos: [-12.5, 3.2, -9], cast: true});
  // represa (muro curvo simplificado)
  const dam = mesh(new THREE.BoxGeometry(2.2, 7, 11), std(0xb9bec7, {roughness: 0.85}), scene, {pos: [-6.4, 3.5, -1]});
  const gateM = mesh(new THREE.BoxGeometry(0.4, 2.2, 1.6), std(0x2a3380, {roughness: 0.4, metalness: 0.5}), scene, {pos: [-5.2, 4.1, 0.2]});
  // tubería forzada
  const pen = cyl(0.55, 0.55, 7.2, metal(0x9aa5c8, 0.35), scene, {pos: [-3.1, 3.6, 0.2], rot: [0, 0, 1.0]}, 28);
  // casa de máquinas
  const hm = std(0xd8dde8, {roughness: 0.6, transparent: true, opacity: 0.16}); hm.depthWrite = false;
  rbox(7.2, 3.6, 5.2, 0.15, hm, scene, {pos: [1.2, 1.8, -1.4], cast: false});
  box(7.6, 0.25, 5.6, std(0x5a6384, {roughness: 0.6}), scene, {pos: [1.2, 0.05, -1.4]});
  const arrows = [];
  /* ---------- turbina + generador (grupo explosionable) ---------- */
  const unit = new THREE.Group(); unit.position.set(1.2, 0.5, -1.4); unit.visible = true; scene.add(unit);
  const parts = {};
  const turb = new THREE.Group(); // turbina Francis simplificada
  const runner = lathe([[0.3, 0], [0.9, 0.2], [1.2, 0.5], [1.25, 0.9], [0.5, 0.95], [0.3, 0.9]], metal(0x4aa3ff, 0.3), turb, {}, 40);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; box(0.08, 0.7, 0.9, metal(0xe0e8ff, 0.3), turb, {pos: [Math.cos(a) * 0.82, 0.55, Math.sin(a) * 0.82], rot: [0, -a + 0.5, 0]}); }
  const shaft = cyl(0.14, 0.14, 2.6, metal(0xe9eefb, 0.25), turb, {pos: [0, 1.6, 0]}, 16);
  const volute = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.45, 20, 48), std(0x2a3380, {roughness: 0.4, metalness: 0.6, transparent: true, opacity: 1}));
  volute.rotation.x = Math.PI / 2; volute.position.y = 0.6; volute.castShadow = true; turb.add(volute);
  parts.turb = turb; unit.add(turb);
  const gen = new THREE.Group(); gen.position.y = 2.2; // generador: estator, rotor (imán), bobinas
  const stator = cyl(1.35, 1.35, 1.0, std(0x8a95bd, {roughness: 0.4, metalness: 0.6, transparent: true, opacity: 1}), gen, {pos: [0, 0.5, 0]}, 48);
  stator.material.side = THREE.DoubleSide;
  const coilGroup = new THREE.Group(); coilGroup.position.y = 0.5; gen.add(coilGroup);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const c = mesh(new THREE.TorusGeometry(0.2, 0.09, 10, 20), std(0xd4772a, {roughness: 0.35, metalness: 0.7}), coilGroup, {pos: [Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0], rot: [0, Math.PI / 2 - a, 0]}); }
  const rotor = new THREE.Group(); rotor.position.y = 0.5; gen.add(rotor);
  cyl(0.72, 0.72, 0.9, metal(0x30365e, 0.4), rotor, {}, 32);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(0.34, 0.9, 0.34, std(i % 2 ? 0xff4a3a : 0x3a7bff, {roughness: 0.4, metalness: 0.3}), rotor, {pos: [Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], rot: [0, -a, 0]}); }
  parts.gen = gen; unit.add(gen);
  const cap = cyl(1.4, 1.4, 0.2, metal(0x5a6384, 0.4), unit, {pos: [0, 4.0, 0]}, 40); parts.cap = cap;
  const lab = {turb: addLabel(() => unit.localToWorld(new THREE.Vector3(1.7, 0.6 + S.explode * -1.2, 0)), 'TURBINA', 'tag'), gen: addLabel(() => unit.localToWorld(new THREE.Vector3(1.7, 2.7 + S.explode * 0.9, 0)), 'GENERADOR', 'tag'), rot: addLabel(() => unit.localToWorld(new THREE.Vector3(-1.5, 2.7 + S.explode * 0.9, 0)), 'ROTOR CON IMANES', 'tag')};
  lab.rot.vis = false;
  // canal de descarga + río
  mesh(new THREE.BoxGeometry(12, 0.2, 3), new THREE.MeshStandardMaterial({color: 0x2e8fd6, roughness: 0.2, transparent: true, opacity: 0.9}), scene, {pos: [10, 0.12, 0.8], cast: false});
  // gotas de agua
  const drops = new Swarm(90, new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({color: 0x7fd0ff, emissive: 0x2a7fbf, emissiveIntensity: 0.6, roughness: 0.2}), scene);
  const seed = Array.from({length: 90}, (_, i) => ({o: i / 90, j: ((i * 7919) % 13) / 13 - 0.5}));
  /* ---------- ciudad ---------- */
  const city = new THREE.Group(); city.position.set(9, 0, -8); scene.add(city);
  const wins = [];
  const bMat = std(0x3a4472, {roughness: 0.6});
  [[0, 0, 2, 3.6], [2.4, 0.4, 1.8, 5.4], [-2.4, 0, 1.8, 2.6], [4.6, -0.5, 2.2, 4.2], [-4.4, 0.6, 2, 3.2], [1.2, -2.4, 1.8, 2.2]].forEach(([x, z, w, hh]) => {
    box(w, hh, w, bMat, city, {pos: [x, hh / 2, z]});
    for (let r = 0; r < Math.floor(hh / 0.9); r++) for (let c = 0; c < 2; c++) { const m = new THREE.MeshStandardMaterial({color: 0x222844, emissive: 0xffd36a, emissiveIntensity: 0}); const wi = mesh(new THREE.BoxGeometry(0.45, 0.4, 0.05), m, city, {pos: [x - w / 4 + c * w / 2, 0.8 + r * 0.9, z + w / 2 + 0.03], cast: false}); wi.userData.th = Math.random(); wins.push(wi); }
  });
  for (let i = 0; i < 4; i++) cyl(0.07, 0.07, 3, metal(0x9aa5c8), city, {pos: [-6 + i * 4, 1.5, 3]}).visible = i < 4;
  // cables de transmisión
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(4.6, 3.8, -1.4), new THREE.Vector3(6.4, 4.4, -4), new THREE.Vector3(8, 4.2, -6)]), new THREE.LineBasicMaterial({color: 0xffd84a})); scene.add(wire);
  const cityLab = addLabel(() => new THREE.Vector3(9, 6.9, -8), '', 'tag');
  const sun = glowSprite(0xffffff, 0, 0); scene.add(sun);

  const applyExplode = (v) => {
    S.explode = v;
    parts.turb.position.y = -v * 2.4; parts.gen.position.y = 2.2 + v * 1.6; parts.cap.position.y = 4.0 + v * 3.4;
    rotor.position.y = 0.5 + v * 1.7;
    volute.material.opacity = 1;
    lab.rot.vis = S.cut && v > 0.3;
  };
  const applyCut = (on) => {
    S.cut = on; stator.material.opacity = on ? 0.18 : 1; stator.material.depthWrite = !on; volute.material.opacity = on ? 0.35 : 1;
    if (on) UI.reto('corte', '¡MIRASTE ADENTRO DEL GENERADOR!');
    lab.rot.vis = on && S.explode > 0.3;
    if (on) nova.say('ADENTRO HAY IMANES QUE GIRAN Y BOBINAS DE COBRE. CUANDO LOS IMANES GIRAN, SE GENERA ELECTRICIDAD.', {id: 'corte'});
  };
  const doExplode = (on) => { const a = S.explode, b = on ? 1 : 0; tween(1.2, (k) => applyExplode(a + (b - a) * k), ease); if (on) { UI.reto('explo', '¡ABRISTE LA MÁQUINA EN PIEZAS!'); nova.say('ASÍ SE VE CADA PIEZA: LA TURBINA ABAJO, EL GENERADOR ARRIBA.', {id: 'explo'}); } };

  const mod = {
    title: 'CENTRAL HIDROELÉCTRICA', scene,
    nova: 'ABRÍ LA COMPUERTA: EL AGUA CAE, MUEVE LA TURBINA Y EL GENERADOR ENCIENDE LA CIUDAD.',
    consigna: 'ABRÍ LA COMPUERTA Y MIRÁ EL RECORRIDO DE LA ENERGÍA.',
    cam: {pos: [3.0, 10.5, 28], from: [3.0, 15, 36], target: [1.2, 4.2, -1], minD: 6, maxD: 40, minPolar: 0.4, maxPolar: 1.5, orbit: true},
    retos: [
      {id: 'abrir', text: 'ABRÍ LA COMPUERTA Y ENCENDÉ LA CIUDAD'},
      {id: 'explo', text: 'ABRÍ LA MÁQUINA EN PIEZAS (VISTA EXPLOSIONADA)'},
      {id: 'corte', text: 'MIRÁ ADENTRO DEL GENERADOR (CORTE)'},
      {id: 'altura', text: 'SUBÍ LA ALTURA DEL EMBALSE Y COMPARÁ LA POTENCIA'},
    ],
    hints: ['USÁ EL DESLIZADOR "COMPUERTA" PARA DEJAR PASAR EL AGUA.', 'MÁS AGUA O MÁS ALTURA = MÁS POTENCIA. ES P = 1000 × 9,8 × CAUDAL × ALTURA × 0,85.', 'APRETÁ "ABRIR LA MÁQUINA" Y DESPUÉS "CORTE DEL GENERADOR" PARA VER LOS IMANES Y LAS BOBINAS.'],
    controls: () => [
      {k: 'slider', id: 'gate', label: 'COMPUERTA (CAUDAL DE AGUA)', min: 0, max: 100, step: 1, value: S.gate * 100, unit: '%', onInput: (v) => { S.gate = v / 100; if (v > 0) { sfx.unlock(); } if (v >= 60 && S.city > 0.5) UI.reto('abrir', '¡LA CIUDAD TIENE LUZ!'); }},
      {k: 'slider', id: 'head', label: 'ALTURA DEL EMBALSE (SALTO)', min: 10, max: 60, step: 1, value: S.head, unit: 'm', onInput: (v) => { S.head = v; lake.position.y = 6.1 + (v - 30) / 30 * 0.8; wlevel.scale.y = 1 + (v - 30) / 30 * 0.12; if (S.units && Math.abs(v - S.units) > 15) UI.reto('altura', '¡COMPARASTE DOS ALTURAS!'); if (!S.units) S.units = v; }},
      {k: 'row', items: [{label: 'ABRIR LA MÁQUINA', primary: true, onClick: () => doExplode(S.explode < 0.5)}, {label: 'CORTE DEL GENERADOR', onClick: () => applyCut(!S.cut)}]},
      {k: 'group', label: 'MEDICIONES'},
      {k: 'text', label: 'CAUDAL', get: () => `${fmt(Qf(), 1)} m³/s`},
      {k: 'text', label: 'POTENCIA ELÉCTRICA', get: () => `${fmt(Pw() / 1e6, 2)} MW`},
      {k: 'meter', label: 'CIUDAD ALIMENTADA', get: () => ({v: clamp(Pw() / 1e6 / 30, 0, 1), text: `${Math.round(clamp(Pw() / 1e6 / 30, 0, 1) * 100)} %`, color: '#ffd84a'})},
      {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'CADENA: ENERGÍA POTENCIAL DEL AGUA → CINÉTICA → MECÁNICA DE LA TURBINA → ELÉCTRICA → LUZ. MODELO SIMPLIFICADO (η = 85 %).')},
    ],
    update(dt, t) {
      const Q = S.gate;
      const w = Q * 6; S.rot += w * dt; S.rotG = S.rot;
      turb.rotation.y = S.rot; rotor.rotation.y = S.rot; shaft.rotation.y = S.rot;
      // gotas de agua por la tubería y descarga
      let n = 0;
      seed.forEach((s) => {
        const u = ((s.o + t * (0.15 + Q * 0.85)) % 1);
        if (Q < 0.02) { drops.set(n++, 0, -99, 0, 0); return; }
        let x, y, z = 0.2 + s.j * 0.3;
        if (u < 0.55) { const k = u / 0.55; x = -4.6 + k * 4.4; y = 4.6 - k * 3.2; } else { const k = (u - 0.55) / 0.45; x = 1.6 + k * 12; y = 0.4 + Math.sin(k * 3) * 0.1; z = 0.8 + s.j; }
        drops.set(n++, x, y, z, 0.8);
      });
      drops.commit();
      const P = Pw() / 1e6; S.maxP = Math.max(S.maxP, P);
      const frac = clamp(P / 30, 0, 1); S.city += (frac - S.city) * Math.min(1, dt * 3);
      wins.forEach((wi) => { wi.material.emissiveIntensity = S.city > wi.userData.th * 0.95 + 0.02 ? 1.6 : 0; });
      wire.material.color.setHex(S.city > 0.05 ? 0xffd84a : 0x555a78);
      cityLab.set(`${fmt(P, 1)} MW`);
      if (S.city > 0.5 && S.gate >= 0.5) UI.reto('abrir', '¡LA CIUDAD TIENE LUZ!');
    },
    describe: () => `Caudal: ${fmt(Qf(), 1)} m³/s. Altura del embalse: ${S.head} m. Potencia: ${fmt(Pw() / 1e6, 2)} MW (fórmula P = 1000 × 9,8 × caudal × altura × 0,85).\nRecorrido: el agua del embalse baja por la tubería, mueve la turbina, la turbina hace girar el rotor con imanes del generador y las bobinas producen electricidad para la ciudad.\nMáquina: ${S.explode > 0.5 ? 'abierta en piezas' : 'armada'}. Corte del generador: ${S.cut ? 'sí' : 'no'}.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Cadena de energía"><g font-size="11" font-weight="800" fill="#fff" text-anchor="middle">${['EMBALSE', 'TURBINA', 'GENERADOR', 'CIUDAD'].map((n, i) => `<rect x="${10 + i * 98}" y="40" width="82" height="50" rx="10" fill="${i === 3 && S.city > 0.1 ? '#a37a00' : '#2a3380'}" stroke="#8b7aea" stroke-width="3"/><text x="${51 + i * 98}" y="70">${n}</text>`).join('')}</g><text x="200" y="125" fill="#ffd84a" font-size="13" font-weight="800" text-anchor="middle">${fmt(Pw() / 1e6, 2)} MW</text></svg>`,
  };
  mod.test = {S, Pw, doExplode: (o) => { applyExplode(o ? 1 : 0); }, applyCut, setGate: (v) => { S.gate = v; }};
  return mod;
}
