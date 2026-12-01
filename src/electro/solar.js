// ELECTROLAB · Experimento 6: Energía solar. Casa con paneles; hora del día, orientación e inclinación.
// Modelo cualitativo: generación ∝ cos(ángulo de incidencia) entre los rayos y la normal del panel (hemisferio sur: el Sol pasa por el norte).
import * as THREE from 'three';
import {E, newScene, addLabel, pick} from '../core/engine.js';
import {box, rbox, cyl, sph, mesh, std, metal, emis, glowSprite, keyLight, gridTex} from '../lib/gfx.js';
import {h, clamp, fmt} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const hh = (v) => { const H = Math.floor(v), M = Math.round((v - H) * 60); return `${String(H).padStart(2, '0')}:${String(M % 60).padStart(2, '0')}`; };
const DIRS = [['N', 'NORTE', 0], ['E', 'ESTE', 90], ['S', 'SUR', 180], ['O', 'OESTE', 270]];

export function createSolar() {
  const scene = newScene(0x7fb8f0, [60, 160]);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3a5a30, 0.7); scene.add(hemi);
  const sunL = keyLight(scene, {pos: [0, 12, 10], intensity: 2.0, area: 14, far: 60, color: 0xfff1c9});
  const S = {hour: 12, tilt: 30, orient: 'N', clouds: false, house: 0, maxGen: 0, seenOrient: new Set(), best: false, cover: false};
  mesh(new THREE.PlaneGeometry(90, 60), std(0x4f8a3c, {roughness: 0.95}), scene, {rot: [-Math.PI / 2, 0, 0], pos: [0, -0.02, 0], cast: false});
  // brújula en el piso
  const comp = new THREE.Group(); scene.add(comp);
  mesh(new THREE.RingGeometry(6.6, 7, 64), new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide}), comp, {rot: [-Math.PI / 2, 0, 0], pos: [0, 0.03, 0], cast: false});
  // convención: norte = -z (al fondo), este = +x
  const T = {N: [0, -7.6], S: [0, 7.6], E: [7.6, 0], O: [-7.6, 0]};
  const addCard = (k) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(10,10,40,.85)'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.fillStyle = k === 'N' ? '#ffd84a' : '#fff'; x.font = '800 78px MPlus, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 64, 70); const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), depthTest: false})); sp.scale.set(1.6, 1.6, 1); sp.position.set(T[k][0], 0.8, T[k][1]); sp.renderOrder = 9; comp.add(sp); };
  ['N', 'S', 'E', 'O'].forEach(addCard);
  /* casa girable: el techo apunta hacia donde mira el panel */
  const houseG = new THREE.Group(); scene.add(houseG);
  rbox(5, 2.6, 4, 0.1, std(0xf1e6d3, {roughness: 0.8}), houseG, {pos: [0, 1.3, 0]});
  box(1, 1.6, 0.1, std(0x7a4a2a, {roughness: 0.6}), houseG, {pos: [0, 0.8, 2.05]});
  const winMat = new THREE.MeshStandardMaterial({color: 0x9bb8dc, emissive: 0xffd36a, emissiveIntensity: 0, roughness: 0.2});
  for (const x of [-1.7, 1.7]) mesh(new THREE.BoxGeometry(0.9, 0.8, 0.1), winMat, houseG, {pos: [x, 1.5, 2.05], cast: false});
  // techo a dos aguas: la cara del panel mira a +z local (frente de la casa)
  const roof = new THREE.Group(); roof.position.set(0, 2.6, 0); houseG.add(roof);
  const rf = std(0xb5483a, {roughness: 0.7});
  const slope = 0.6; // radianes de la cubierta (fija)
  const rl = box(5.4, 0.16, 2.7, rf, roof, {pos: [0, 0.75, 1.2], rot: [slope, 0, 0]});
  const rr = box(5.4, 0.16, 2.7, rf, roof, {pos: [0, 0.75, -1.2], rot: [-slope, 0, 0]});
  // soporte + panel (inclinación regulable, apoyado sobre el faldón frontal)
  const panelPivot = new THREE.Group(); roof.add(panelPivot);
  cyl(0.09, 0.09, 1.7, metal(0xdfe6ff, 0.3), roof, {pos: [0, 0.9, 0]}, 10);
  const pMat = new THREE.MeshStandardMaterial({color: 0x142a6e, roughness: 0.18, metalness: 0.6, emissive: 0x2a6bff, emissiveIntensity: 0});
  const panel = mesh(new THREE.BoxGeometry(4.2, 0.1, 2.0), pMat, panelPivot, {pos: [0, 0.1, 0]});
  for (let i = -3; i <= 3; i++) box(0.02, 0.012, 2.0, std(0x9fb4ff, {roughness: 0.3}), panel, {pos: [i * 0.6, 0.056, 0], cast: false});
  for (let i = -3; i <= 3; i++) box(4.2, 0.012, 0.02, std(0x9fb4ff, {roughness: 0.3}), panel, {pos: [0, 0.056, i * 0.3], cast: false});
  const normalArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.2, 0), 2.2, 0xffd84a, 0.5, 0.35); panelPivot.add(normalArrow);
  /* sol y rayos */
  const sun = sph(0.9, emis(0xffd84a, 3), scene, {cast: false}, 24); const sunGlow = glowSprite(0xffd84a, 6, 0.8); sun.add(sunGlow);
  const rays = new THREE.Group(); scene.add(rays);
  const rayMat = new THREE.LineBasicMaterial({color: 0xffe27a, transparent: true, opacity: 0.8});
  const rayL = []; for (let i = 0; i < 5; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), rayMat); rays.add(l); rayL.push(l); }
  // nubes
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) sph(1.1 - j * 0.1, std(0xffffff, {roughness: 1, transparent: true, opacity: 0.92}), c, {pos: [j * 0.9 - 1.3, (j % 2) * 0.3, 0], scale: [1.4, 0.8, 1]}, 14); c.position.set(-6 + i * 2.4, 11 + (i % 2) * 1.2, -2 + i * 0.4); clouds.add(c); }
  clouds.visible = false;
  // luz/ batería
  const bar = new THREE.Group(); bar.position.set(6.2, 0, -3.6); scene.add(bar);
  cyl(0.9, 0.9, 1.6, std(0x30365e, {roughness: 0.4}), bar, {pos: [0, 0.8, 0]});
  const fill = box(1.2, 1, 1.2, emis(0x62ff9a, 1), bar, {pos: [0, 2.0, 0], cast: false});
  // luces de la casa
  const bulb = sph(0.2, emis(0xffd36a, 0), scene, {pos: [0, 3, 0], cast: false}, 12);

  const sunVec = () => { // hemisferio sur: sale por el este (+x), pasa por el norte (-z), se pone al oeste (-x)
    const t = clamp((S.hour - 6) / 12, 0, 1), az = (1 - t) * Math.PI;           // 0 = este, π = oeste
    const el = Math.sin(t * Math.PI) * (70 * Math.PI / 180);                     // elevación máxima 70°
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)); // x=este, -z=norte
    return {dir, el, up: S.hour > 6 && S.hour < 18};
  };
  const normal = () => { // normal del panel en el mundo
    const dirIdx = DIRS.find((d) => d[0] === S.orient)[2]; // azimut de la cara: 0=N,90=E,180=S,270=O
    const yaw = THREE.MathUtils.degToRad(dirIdx);
    const tl = THREE.MathUtils.degToRad(S.tilt);
    const horiz = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw)); // N=(0,0,-1), E=(1,0,0)
    return horiz.multiplyScalar(Math.sin(tl)).add(new THREE.Vector3(0, Math.cos(tl), 0)).normalize();
  };
  const gen = () => { const sv = sunVec(); if (!sv.up) return 0; const c = Math.max(0, normal().dot(sv.dir)); const atm = Math.pow(Math.sin(Math.max(0.05, sv.el)), 0.35); return clamp(c * atm * (S.clouds ? 0.22 : 1), 0, 1); };

  const mod = {
    title: 'ENERGÍA SOLAR', scene,
    nova: 'MOVÉ EL SOL, GIRÁ EL PANEL Y CAMBIÁ SU INCLINACIÓN. VAS A VER CUÁNTA ENERGÍA GENERA.',
    consigna: 'CAMBIÁ LA HORA, LA ORIENTACIÓN Y LA INCLINACIÓN DEL PANEL.',
    cam: {pos: [8, 9, 19], from: [10, 14, 27], target: [0, 3.6, 0], minD: 7, maxD: 34, minPolar: 0.3, maxPolar: 1.5, orbit: true},
    retos: [
      {id: 'mediodia', text: 'BUSCÁ LA HORA DE MÁXIMA GENERACIÓN'},
      {id: 'noche', text: 'PONÉ EL SOL FUERA DEL CIELO DE DÍA: ¿GENERA?'},
      {id: 'orient', text: 'MIRÁ HACIA EL SUR Y COMPARÁ CON EL NORTE'},
      {id: 'nubes', text: 'ACTIVÁ LAS NUBES Y MIRÁ QUÉ PASA'},
    ],
    hints: ['USÁ EL DESLIZADOR DE HORA. AL MEDIODÍA EL SOL ESTÁ MÁS ALTO.', 'EN ARGENTINA EL SOL PASA POR EL NORTE: EL PANEL MIRANDO AL NORTE RECIBE MÁS.', 'EL PANEL GENERA MÁS CUANDO LOS RAYOS LE LLEGAN DE FRENTE (LA FLECHA AMARILLA APUNTA AL SOL).'],
    controls: () => [
      {k: 'slider', id: 'hour', label: 'HORA DEL DÍA', min: 5, max: 19, step: 0.25, value: S.hour, unit: ' h', fmt: hh, onInput: (v) => { S.hour = v; if (!sunVec().up && v < 5.5) { /* noche */ } if (v >= 5.5 && v <= 6) UI.reto('noche', ''); }},
      {k: 'slider', id: 'tilt', label: 'INCLINACIÓN DEL PANEL', min: 0, max: 80, step: 1, value: S.tilt, unit: '°', onInput: (v) => { S.tilt = v; }},
      {k: 'seg', id: 'orient', label: 'EL PANEL MIRA AL…', value: S.orient, options: DIRS.map(([v, l]) => ({v, label: l})), onChange: (v) => { S.orient = v; S.seenOrient.add(v); if (S.seenOrient.has('N') && S.seenOrient.has('S')) UI.reto('orient', '¡COMPARASTE NORTE Y SUR!'); }},
      {k: 'toggle', id: 'clouds', label: 'NUBES', value: S.clouds, onChange: (v) => { S.clouds = v; clouds.visible = v; if (v) UI.reto('nubes', '¡LAS NUBES BAJAN LA GENERACIÓN!'); }},
      {k: 'group', label: 'MEDICIONES'},
      {k: 'meter', label: 'GENERACIÓN (CUALITATIVA)', get: () => ({v: gen(), text: `${Math.round(gen() * 100)} %`, color: '#ffd84a'})},
      {k: 'text', label: 'ALTURA DEL SOL', get: () => `${Math.round(THREE.MathUtils.radToDeg(sunVec().el))}°`},
      {k: 'text', label: 'ÁNGULO RAYOS–PANEL', get: () => { const sv = sunVec(); return sv.up ? `${Math.round(THREE.MathUtils.radToDeg(Math.acos(clamp(normal().dot(sv.dir), -1, 1))))}° (0° = DE FRENTE)` : 'NO HAY SOL'; }},
      {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'MODELO CUALITATIVO: GENERACIÓN PROPORCIONAL AL COSENO DEL ÁNGULO ENTRE LOS RAYOS Y EL PANEL. NO SON KILOWATTS REALES.')},
    ],
    update(dt, t) {
      const sv = sunVec(), g = gen();
      sun.visible = true; sun.position.copy(sv.dir.clone().multiplyScalar(17)); sun.position.y = Math.max(sun.position.y, -3);
      sun.material.emissiveIntensity = sv.up ? 3 : 0.2; sunGlow.material.opacity = sv.up ? 0.8 : 0.05;
      sunL.intensity = sv.up ? (S.clouds ? 0.7 : 1.9) * Math.max(0.2, Math.sin(sv.el + 0.1)) : 0.04; sunL.position.copy(sv.dir.clone().multiplyScalar(14)); sunL.target.position.set(0, 0, 0);
      scene.background = new THREE.Color().setHex(sv.up ? 0x7fb8f0 : 0x0a1030).lerp(new THREE.Color(0x24376e), sv.up ? Math.max(0, 1 - sv.el * 3) * 0.7 : 0.9);
      hemi.intensity = sv.up ? 0.7 : 0.2;
      // panel: el pivote orienta la cara; el techo siempre mira al frente de la casa -> giramos la casa
      houseG.rotation.y = 0;
      const yaw = THREE.MathUtils.degToRad(DIRS.find((d) => d[0] === S.orient)[2]);
      // orientación del panel: giramos solo el pivote (el soporte se apoya sobre el techo de cualquier forma)
      panelPivot.rotation.set(0, 0, 0);
      const n = normal();
      panelPivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      panelPivot.position.set(0, 1.75, 0);
      pMat.emissiveIntensity = g * 1.4;
      // rayos
      rayL.forEach((l, i) => { const off = new THREE.Vector3((i - 2) * 0.8, 0, 0); const a = sun.position.clone().add(off), b = panel.getWorldPosition(new THREE.Vector3()).add(off.multiplyScalar(0.3)); l.geometry.setFromPoints([a, b]); l.visible = sv.up; l.material.opacity = S.clouds ? 0.3 : 0.8; });
      normalArrow.setLength(1.2 + g * 1.4, 0.45, 0.3);
      // consumo de la casa
      S.house += ((g > 0.15 ? 1 : 0) - S.house) * Math.min(1, dt * 3);
      winMat.emissiveIntensity = S.house * 1.2; bulb.material.emissiveIntensity = S.house * 3;
      fill.scale.y = Math.max(0.05, g * 1.8); fill.position.y = 1.6 + fill.scale.y / 2;
      S.maxGen = Math.max(S.maxGen, g);
      if (g > 0.92) UI.reto('mediodia', '¡ENCONTRASTE LA MÁXIMA GENERACIÓN!');
      if (!sv.up && g === 0 && S.hour >= 18.25) UI.reto('noche', '¡DE NOCHE NO HAY SOL: NO GENERA!');
    },
    describe: () => { const sv = sunVec(); return `Hora: ${hh(S.hour)}. Altura del Sol: ${Math.round(THREE.MathUtils.radToDeg(sv.el))}°. Panel mirando al ${DIRS.find((d) => d[0] === S.orient)[1].toLowerCase()}, inclinado ${S.tilt}°. Nubes: ${S.clouds ? 'sí' : 'no'}.\nGeneración (cualitativa): ${Math.round(gen() * 100)} %.\nEn el hemisferio sur el Sol pasa por el norte; el panel rinde más cuando recibe los rayos de frente.`; },
    svg2d: () => { const pts = []; const keep = {...S}; for (let x = 0; x <= 14; x += 0.5) { S.hour = 5 + x; pts.push(`${20 + (x / 14) * 360},${120 - gen() * 100}`); } S.hour = keep.hour; const cx = 20 + ((S.hour - 5) / 14) * 360; return `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Generación durante el día"><polyline fill="none" stroke="#ffd84a" stroke-width="4" points="${pts.join(' ')}"/><line x1="${cx}" x2="${cx}" y1="10" y2="122" stroke="#4db8ff" stroke-width="3"/><text x="200" y="136" fill="#fff" font-size="11" font-weight="800" text-anchor="middle">DE 5 H A 19 H</text></svg>`; },
  };
  mod.test = {S, gen, sunVec, normal, setHour: (v) => { S.hour = v; }, setOrient: (o) => { S.orient = o; }, setTilt: (v) => { S.tilt = v; }};
  return mod;
}
