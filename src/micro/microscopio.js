// MICROVERSO · Experimento 2: Microscopio virtual 3D. Preparados: cebolla, mucosa bucal, bacterias, ameba y levaduras.
// El campo del ocular se dibuja con un modelo procedural (RECREACIÓN DIDÁCTICA). Si hay una foto real en assets/fotos, se muestra aparte con la insignia FOTO REAL.
import * as THREE from 'three';
import {E, newScene, addLabel, pick, fly} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, keyLight, gridTex, tube} from '../lib/gfx.js';
import {h, clamp, rng} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {showFoto, hideFoto, hasFoto} from '../core/photos.js';

const SPEC = {
  cebolla: {name: 'CEBOLLA (EPIDERMIS)', foto: 'micro-cebolla', tip: 'CÉLULAS VEGETALES: SE VEN LAS PAREDES RECTAS, COMO LADRILLOS, Y UN NÚCLEO EN CADA UNA.', stain: '#e9b3d6', bg: '#f4e3ee'},
  mucosa: {name: 'MUCOSA BUCAL (CÉLULAS DE LA BOCA)', foto: 'micro-mucosa', tip: 'CÉLULAS ANIMALES: SON PLANAS, DE FORMA IRREGULAR Y CON UN NÚCLEO PEQUEÑO.', stain: '#c8d6f5', bg: '#eef2fb'},
  bacterias: {name: 'BACTERIAS', foto: 'micro-bacterias', tip: 'SON SERES UNICELULARES MUY PEQUEÑOS, EN FORMA DE BASTÓN O DE BOLITA. NO TIENEN NÚCLEO.', stain: '#7a4aa8', bg: '#f0ecf6'},
  ameba: {name: 'AMEBA', foto: 'micro-ameba', tip: 'ES UN SER UNICELULAR QUE SE MUEVE Y SE ALIMENTA CON PROLONGACIONES LLAMADAS SEUDÓPODOS.', stain: '#5ab8a8', bg: '#e8f4f1'},
  levadura: {name: 'LEVADURAS', foto: 'micro-levadura', tip: 'SON HONGOS UNICELULARES. SE MULTIPLICAN POR BROTES, COMO PEQUEÑAS YEMAS.', stain: '#d8a85a', bg: '#f8f0df'},
};
const MAGS = [40, 100, 400];
const SIZE = 512;

function drawSpec(ctx, key, mag, t, seed = 7) {
  const R = rng(seed), W = SIZE, Hh = SIZE; ctx.save();
  const sp = SPEC[key]; ctx.fillStyle = sp.bg; ctx.fillRect(0, 0, W, Hh);
  const z = mag / 100; // escala visual
  ctx.translate(W / 2, Hh / 2); ctx.scale(z, z); ctx.translate(-W / 2, -Hh / 2);
  const pad = 600; // dibujamos más allá del borde para que el zoom salga lleno
  if (key === 'cebolla') {
    const cw = 76, ch = 38;
    for (let y = -pad; y < Hh + pad; y += ch) for (let x = -pad; x < W + pad; x += cw) {
      const ox = ((Math.floor((y + pad) / ch) % 2) * cw * 0.15) + R() * 2, w = cw - 4 + R() * 3, hh = ch - 3;
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = '#a05f8a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(x + ox, y, w, hh, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(150,100,170,.55)'; ctx.beginPath(); ctx.ellipse(x + ox + w * (0.3 + R() * 0.3), y + hh / 2, 6, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(120,60,140,.9)'; ctx.beginPath(); ctx.arc(x + ox + w * 0.45, y + hh / 2, 1.6, 0, 7); ctx.fill();
    }
  } else if (key === 'mucosa') {
    for (let i = 0; i < 70; i++) {
      const cx = (R() - 0.5) * 1000 + W / 2, cy = (R() - 0.5) * 1000 + Hh / 2, rx = 26 + R() * 22, ry = 20 + R() * 18, rot = R() * 3;
      ctx.fillStyle = 'rgba(220,230,250,.55)'; ctx.strokeStyle = '#6a82c2'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(80,60,160,.75)'; ctx.beginPath(); ctx.arc(cx + (R() - 0.5) * 8, cy + (R() - 0.5) * 6, 5 + R() * 2, 0, 7); ctx.fill();
    }
  } else if (key === 'bacterias') {
    for (let i = 0; i < 110; i++) {
      const cx = (R() - 0.5) * 1000 + W / 2 + Math.sin(t * 0.8 + i) * 4, cy = (R() - 0.5) * 1000 + Hh / 2 + Math.cos(t * 0.7 + i * 1.3) * 4, rot = R() * 3.14 + t * 0.15 * (i % 2 ? 1 : -1);
      ctx.fillStyle = 'rgba(100,50,150,.85)';
      if (i % 3 === 0) { ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 9, cy + 2, 5, 0, 7); ctx.fill(); }
      else { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.beginPath(); ctx.roundRect(-11, -3.5, 22, 7, 3.5); ctx.fill(); ctx.restore(); }
    }
  } else if (key === 'ameba') {
    for (let k = 0; k < 4; k++) {
      const cx = W / 2 + (k - 1.5) * 200 * (k % 2 ? 0.8 : 1) + Math.sin(t * 0.5 + k) * 12, cy = Hh / 2 + ((k * 97) % 160 - 80) + Math.cos(t * 0.4 + k) * 10;
      ctx.fillStyle = 'rgba(120,200,190,.5)'; ctx.strokeStyle = '#2f8a7c'; ctx.lineWidth = 2; ctx.beginPath();
      for (let a = 0; a <= 6.4; a += 0.1) { const r = 48 + Math.sin(a * 3 + t * 1.4 + k) * 14 + Math.sin(a * 5 - t + k * 2) * 8; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.85; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(60,40,140,.8)'; ctx.beginPath(); ctx.arc(cx - 6, cy, 9, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(cx + 18, cy + 8, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#2f8a7c'; ctx.stroke();
    }
  } else {
    for (let i = 0; i < 70; i++) {
      const cx = (R() - 0.5) * 1000 + W / 2, cy = (R() - 0.5) * 1000 + Hh / 2, r = 14 + R() * 6, rot = R() * 6;
      ctx.fillStyle = 'rgba(230,190,110,.8)'; ctx.strokeStyle = '#a8742a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.2, r, rot, 0, 7); ctx.fill(); ctx.stroke();
      if (i % 3 === 0) { ctx.beginPath(); ctx.ellipse(cx + Math.cos(rot) * r * 1.4, cy + Math.sin(rot) * r * 1.4, r * 0.6, r * 0.5, rot, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,80,30,.6)'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function createMicroscopio() {
  const scene = newScene(0x10122b, [30, 80]);
  scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x1a1030, 0.9));
  keyLight(scene, {pos: [4, 9, 7], intensity: 2.0, area: 10, color: 0xfff6ee});
  mesh(new THREE.BoxGeometry(24, 0.4, 12), std(0x2a2f55, {roughness: 0.4, metalness: 0.4}), scene, {pos: [0, -0.2, 0], cast: false});
  const S = {spec: 'cebolla', mag: 40, focus: 0.5, light: 0.8, seen: new Set(), maxMag: 40, focused: false, t: 0, off: [0, 0]};
  // microscopio 3D
  const mic = new THREE.Group(); mic.position.set(-3.2, 0, 0); scene.add(mic);
  const body = std(0xe9edf8, {roughness: 0.35, metalness: 0.5});
  rbox(3.2, 0.4, 2.8, 0.12, body, mic, {pos: [0, 0.2, 0]});
  const arm = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.38, 20, 48, Math.PI * 0.9), body); arm.position.set(-0.3, 2.3, 0); arm.rotation.set(0, 0, -Math.PI * 0.05 - 0.5); arm.castShadow = true; mic.add(arm);
  cyl(0.35, 0.35, 3.8, body, mic, {pos: [-1.3, 2.1, 0]}, 24);
  box(2.2, 0.16, 1.9, metal(0x30365e, 0.3), mic, {pos: [0.3, 1.5, 0]});
  const slide = box(1.2, 0.05, 0.4, glass(0xbfe8ff, 0.5), mic, {pos: [0.3, 1.62, 0], cast: false}); const spot = sph(0.09, std(0xff7aa8), mic, {pos: [0.3, 1.66, 0], cast: false}, 12);
  const turret = new THREE.Group(); turret.position.set(0.3, 2.7, 0); mic.add(turret);
  cyl(0.5, 0.5, 0.2, metal(0x30365e), turret, {}, 24);
  const objs = [0, 1, 2].map((i) => { const a = i * 2.1; const o = cyl(0.14 + i * 0.02, 0.12, 0.7 + i * 0.12, metal(0xc7cee8, 0.25), turret, {pos: [Math.cos(a) * 0.3, -0.45, Math.sin(a) * 0.3]}, 18); return o; });
  const tube2 = cyl(0.3, 0.3, 2.2, metal(0x30365e), mic, {pos: [0.3, 4.3, 0]}, 24); const eye = cyl(0.22, 0.28, 0.5, std(0x151a38), mic, {pos: [0.3, 5.55, 0]}, 24);
  const knob = cyl(0.42, 0.42, 0.28, metal(0x2a3380, 0.4), mic, {pos: [-1.3, 1.5, 0.95], rot: [Math.PI / 2, 0, 0]}, 24);
  const lamp = sph(0.22, emis(0xfff0c0, 0.5), mic, {pos: [0.3, 0.55, 0], cast: false}, 16);
  // campo del ocular como pantalla
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Group(); screen.position.set(4.0, 3.9, 0); scene.add(screen);
  const fieldMat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false});
  const field = mesh(new THREE.CircleGeometry(2.7, 64), fieldMat, screen, {cast: false});
  mesh(new THREE.RingGeometry(2.7, 2.95, 64), std(0x151a38, {roughness: 0.4, metalness: 0.5}), screen, {pos: [0, 0, 0.01], cast: false});
  const lab = addLabel(() => new THREE.Vector3(4.0, 7.0, 0), 'CAMPO DEL OCULAR', 'tag');
  const cap = addLabel(() => new THREE.Vector3(4.0, 0.9, 0), '', 'tag');
  let lastKey = '', lastT = -9;
  const draw = (t) => {
    const key = [S.spec, S.mag, S.focus.toFixed(2), S.light.toFixed(2)].join('|'); const anim = S.spec === 'bacterias' || S.spec === 'ameba';
    if (key === lastKey && !(anim && t - lastT > 0.12)) return; lastKey = key; lastT = t;
    const idealFocus = 0.3 + (MAGS.indexOf(S.mag)) * 0.18;
    const blur = Math.abs(S.focus - idealFocus) * 14;
    ctx.save(); ctx.filter = `blur(${blur.toFixed(1)}px)`; drawSpec(ctx, S.spec, S.mag, t); ctx.restore(); ctx.filter = 'none';
    // iluminación + viñeta de lente
    ctx.fillStyle = `rgba(0,0,0,${(1 - S.light) * 0.75})`; ctx.fillRect(0, 0, SIZE, SIZE);
    const g = ctx.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.3, SIZE / 2, SIZE / 2, SIZE * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
    tex.needsUpdate = true; S.blur = blur;
    if (blur < 1.6 && !S.focused) { S.focused = true; UI.reto('enfoque', '¡ENFOCASTE LA MUESTRA!'); }
  };
  const setSpec = (k) => {
    S.spec = k; S.seen.add(k); S.focused = false; UI.set('spec', k);
    const sp = SPEC[k]; nova.say(`${sp.name}. ${sp.tip}`, {id: 'sp' + k});
    if (hasFoto(sp.foto)) showFoto(sp.foto, sp.name); else hideFoto();
    cap.set('RECREACIÓN DIDÁCTICA' + (hasFoto(sp.foto) ? ' · FOTO REAL AL COSTADO' : ''));
    spot.material.color.set(sp.stain);
    if (S.seen.size >= 5) UI.reto('todos', '¡OBSERVASTE LOS 5 PREPARADOS!');
  };
  const setMag = (m) => { S.mag = m; S.maxMag = Math.max(S.maxMag, m); UI.set('mag', m); objs.forEach((o, i) => { o.material.emissive.setHex(MAGS[i] === m ? 0x2a6bff : 0); o.material.emissiveIntensity = 0.8; }); turret.userData.to = -MAGS.indexOf(m) * 2.1; if (m === 400) UI.reto('aumento', '¡USASTE EL MAYOR AUMENTO!'); };
  const mod = {
    title: 'MICROSCOPIO VIRTUAL', scene,
    nova: 'ELEGÍ UN PREPARADO, CAMBIÁ EL AUMENTO Y ENFOCÁ HASTA VER NÍTIDO.',
    consigna: 'ELEGÍ UN PREPARADO, CAMBIÁ EL AUMENTO Y ENFOCÁ.',
    cam: {pos: [1.0, 4.4, 14.5], from: [1, 8, 22], target: [0.6, 3.1, 0], minD: 5, maxD: 28, minPolar: 0.5, maxPolar: 1.6, orbit: true},
    retos: [{id: 'enfoque', text: 'ENFOCÁ UN PREPARADO HASTA VERLO NÍTIDO'}, {id: 'aumento', text: 'USÁ EL MAYOR AUMENTO (400×)'}, {id: 'todos', text: 'OBSERVÁ LOS 5 PREPARADOS'}],
    hints: ['USÁ EL DESLIZADOR "ENFOQUE" HASTA QUE LA IMAGEN SE VEA NÍTIDA.', 'CON MÁS AUMENTO VES MENOS CÉLULAS PERO MÁS GRANDES, Y HAY QUE ENFOCAR DE NUEVO.', 'COMPARÁ LA CEBOLLA (PAREDES RECTAS) CON LA MUCOSA BUCAL (CÉLULAS REDONDEADAS).'],
    controls: () => [
      {k: 'select', id: 'spec', label: 'PREPARADO', value: S.spec, options: Object.keys(SPEC).map((v) => ({v, label: SPEC[v].name})), onChange: setSpec},
      {k: 'seg', id: 'mag', label: 'AUMENTO (OBJETIVO)', value: S.mag, options: MAGS.map((m) => ({v: m, label: m + '×'})), onChange: (v) => { setMag(+v); }},
      {k: 'slider', id: 'focus', label: 'ENFOQUE (TORNILLO)', min: 0, max: 100, step: 1, value: 50, unit: '', onInput: (v) => { S.focus = v / 100; }},
      {k: 'slider', id: 'light', label: 'LUZ DEL MICROSCOPIO', min: 30, max: 100, step: 1, value: 80, unit: '%', onInput: (v) => { S.light = v / 100; }},
      {k: 'text', label: 'NITIDEZ', get: () => (S.blur < 1.6 ? 'ENFOCADO' : S.blur < 5 ? 'CASI ENFOCADO' : 'DESENFOCADO')},
      {k: 'text', label: 'QUÉ ESTÁS VIENDO', get: () => SPEC[S.spec].tip},
      {k: 'node', el: h('p', {style: {fontSize: '.78rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'LA IMAGEN ES UNA RECREACIÓN DIDÁCTICA. SI SUMÁS FOTOS REALES (VER README) APARECEN CON LA INSIGNIA "FOTO REAL".')},
    ],
    update(dt, t) {
      S.t = t; draw(t);
      turret.rotation.y += ((turret.userData.to ?? 0) - turret.rotation.y) * Math.min(1, dt * 6);
      lamp.material.emissiveIntensity = S.light * 2;
      knob.rotation.z = S.focus * 8;
    },
    describe: () => `Preparado: ${SPEC[S.spec].name}. Aumento ${S.mag}×. Enfoque: ${S.blur < 1.6 ? 'nítido' : 'desenfocado'}.\n${SPEC[S.spec].tip}`,
    svg2d: () => `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Campo del microscopio"><circle cx="200" cy="70" r="60" fill="${SPEC[S.spec].bg}" stroke="#8b7aea" stroke-width="4"/><text x="200" y="76" text-anchor="middle" font-size="14" font-weight="800" fill="#222">${SPEC[S.spec].name.split(' ')[0]}</text><text x="200" y="136" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">${S.mag}×</text></svg>`,
    exit() { hideFoto(); },
  };
  mod.test = {S, setSpec, setMag, draw, SPEC};
  setMag(40); setSpec('cebolla');
  return mod;
}
