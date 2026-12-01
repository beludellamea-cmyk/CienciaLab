// ELECTROLAB · Experimento 3: Laboratorio del sonido (frecuencia = grave/agudo, amplitud = suave/fuerte).
import * as THREE from 'three';
import {E, newScene, addLabel, pick, fly} from '../core/engine.js';
import {box, rbox, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, keyLight, gridTex, Swarm, between, wobble} from '../lib/gfx.js';
import {h, clamp, fmt} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';

const V_SOUND = 343, SLOW = 80, M2U = 4; // velocidad del sonido (m/s), cámara lenta ×80, 1 m = 4 unidades
const J0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 9; k++) { t *= -(x * x) / (4 * k * k); s += t; } return s; };
const INSTR = [['guitarra', 'GUITARRA'], ['tambor', 'TAMBOR'], ['parlante', 'PARLANTE']];
const ORIG = -2.6; // dónde empieza el aire

export function createSonido() {
  const scene = newScene(0x08092a, [26, 70]);
  scene.add(new THREE.HemisphereLight(0xb7c6ff, 0x2a1048, 0.8));
  keyLight(scene, {pos: [3, 10, 8], intensity: 2.0, area: 12, color: 0xffe9ff});
  const gt = gridTex('#0b1040', '#2a3fb0', 16); gt.repeat.set(5, 3);
  mesh(new THREE.PlaneGeometry(40, 24), std(0xffffff, {map: gt, roughness: 0.3, metalness: 0.4}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  box(40, 12, 0.4, std(0x151b60, {roughness: 0.7}), scene, {pos: [0, 5, -6]});
    cyl(1.9, 2.1, 0.25, metal(0x2a3070, 0.3), scene, {pos: [-4.6, 0.12, 0]});
  const S = {inst: 'guitarra', f: 440, A: 0.6, on: false, t0: -99, t: 0, played: new Set(), slow: true, loud: false, soft: false, env: 0, phase: 0};

  /* ---------- guitarra (vertical, cuerdas visibles) ---------- */
  const guitar = new THREE.Group(); guitar.position.set(-4.6, 0.25, 0); guitar.scale.setScalar(0.62); scene.add(guitar);
  const wood = std(0xc77a3a, {roughness: 0.4, metalness: 0.05, clearcoat: 0});
  const body1 = sph(1.2, wood, guitar, {pos: [0, 1.5, 0], scale: [1, 1, 0.3]}, 40);
  const body2 = sph(0.92, wood, guitar, {pos: [0, 2.95, 0], scale: [1, 1, 0.3]}, 40);
  mesh(new THREE.CircleGeometry(0.34, 32), std(0x120a06, {roughness: 0.9}), guitar, {pos: [0, 1.95, 0.37], cast: false});
  mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 32), std(0x2a1608), guitar, {pos: [0, 1.95, 0.37], cast: false});
  box(0.28, 4.6, 0.14, std(0x4a2a14, {roughness: 0.5}), guitar, {pos: [0, 5.6, 0.12]});
  box(0.5, 0.9, 0.12, std(0x2a1608, {roughness: 0.5}), guitar, {pos: [0, 8.1, 0.1]});
  box(0.75, 0.16, 0.16, std(0x1a0c04), guitar, {pos: [0, 1.05, 0.34]});
  for (let k = 0; k < 6; k++) cyl(0.04, 0.04, 0.12, metal(0xdfe6ff), guitar, {pos: [(k % 2 ? 0.3 : -0.3), 7.85 + Math.floor(k / 2) * 0.22 - 0.1 + 0.15, 0.1], rot: [0, 0, Math.PI / 2]});
  const LS = 6.2, Y0 = 1.05; // longitud de cuerda (de puente a cejuela)
  const strings = [];
  for (let k = 0; k < 6; k++) {
    const x0 = -0.105 + k * 0.042;
    const g = new THREE.PlaneGeometry(0.045 + (5 - k) * 0.004, LS, 1, 60);
    const m = mesh(g, new THREE.MeshStandardMaterial({color: k === 2 ? 0xffe14a : 0xcfd6ff, emissive: k === 2 ? 0xffb020 : 0x000000, emissiveIntensity: k === 2 ? 0.6 : 0, roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide}), guitar, {pos: [x0, Y0 + LS / 2, 0.42], cast: false});
    m.userData = {x0, k, base: Float32Array.from(g.attributes.position.array)};
    strings.push(m);
  }
  const active = strings[2];
  const gHit = mesh(new THREE.BoxGeometry(1.3, 6.4, 0.6), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), guitar, {pos: [0, 4.2, 0.4], cast: false, receive: false});

  /* ---------- tambor ---------- */
  const drum = new THREE.Group(); drum.position.set(-4.6, 0.25, 0); scene.add(drum);
  cyl(1.7, 1.7, 1.8, std(0xd23c3c, {roughness: 0.35, metalness: 0.2}), drum, {pos: [0, 1.0, 0]}, 56);
  for (const y of [0.12, 1.9]) mesh(new THREE.TorusGeometry(1.72, 0.07, 12, 60), metal(0xd6dbf0, 0.25), drum, {pos: [0, y, 0], rot: [Math.PI / 2, 0, 0]});
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; cyl(0.05, 0.05, 1.8, metal(0xd6dbf0, 0.25), drum, {pos: [Math.cos(a) * 1.74, 1.0, Math.sin(a) * 1.74]}, 10); }
  const memGeo = new THREE.RingGeometry(0.001, 1.66, 72, 18); memGeo.rotateX(-Math.PI / 2);
  const memBase = Float32Array.from(memGeo.attributes.position.array);
  const memb = mesh(memGeo, std(0xf6f1e4, {roughness: 0.55, side: THREE.DoubleSide}), drum, {pos: [0, 1.9, 0]});
  const stick = new THREE.Group(); stick.position.set(0.7, 3.2, 0.3); drum.add(stick);
  cyl(0.05, 0.07, 1.8, std(0xe9d3a0, {roughness: 0.5}), stick, {pos: [0.9, 0.0, 0], rot: [0, 0, -1.2]});
  const dHit = mesh(new THREE.CylinderGeometry(1.8, 1.8, 2.4, 20), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), drum, {pos: [0, 1.4, 0], cast: false, receive: false});
  let stickT = 9;

  /* ---------- parlante ---------- */
  const spk = new THREE.Group(); spk.position.set(-4.6, 0.25, 0); scene.add(spk);
  rbox(2.5, 3.8, 1.8, 0.12, std(0x181b34, {roughness: 0.45}), spk, {pos: [0, 1.9, 0]});
  const cone = lathe([[0.2, 0], [0.8, 0.28], [0.85, 0.32]], metal(0xb9c1ea, 0.4), spk, {pos: [0, 1.35, 0.9], rot: [Math.PI / 2, 0, 0]}, 48);
  const dust = sph(0.22, std(0x2a2e55), spk, {pos: [0, 1.35, 0.9], scale: [1, 1, 0.6]}, 20);
  mesh(new THREE.TorusGeometry(0.9, 0.07, 12, 48), std(0x07081a), spk, {pos: [0, 1.35, 0.96]});
  const twt = sph(0.34, metal(0xe0e6ff, 0.3), spk, {pos: [0, 3.0, 0.88], scale: [1, 1, 0.5]}, 24);
  mesh(new THREE.TorusGeometry(0.4, 0.05, 10, 32), std(0x07081a), spk, {pos: [0, 3.0, 0.9]});
  const led = sph(0.08, emis(0x4db8ff, 0), spk, {pos: [0.9, 0.35, 0.92]}, 12);
  const sHit = mesh(new THREE.BoxGeometry(2.6, 3.9, 2), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), spk, {pos: [0, 1.9, 0], cast: false, receive: false});

  /* ---------- aire y oyente ---------- */
  const NR = 5, NC = 46, XE = 7.4;
  const air = new Swarm(NR * NC, new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}), scene);
  const ear = new THREE.Group(); ear.position.set(8.4, 1.9, 0); scene.add(ear);
  sph(0.85, std(0xe9b78a, {roughness: 0.6}), ear, {}, 32);
  mesh(new THREE.TorusGeometry(0.28, 0.07, 10, 24, Math.PI * 1.3), std(0xd9a077, {roughness: 0.6}), ear, {pos: [-0.12, 0, 0.82], rot: [0, Math.PI / 2, 0]});
  const earGlow = glowSprite(0x4db8ff, 2.6, 0); earGlow.position.set(-0.9, 0, 0); ear.add(earGlow);
  const lamb = addLabel(() => new THREE.Vector3(2.4, 4.0, 0), '', 'tag');
  const cc = new THREE.Color();

  const showInst = (id) => {
    S.inst = id; S.t0 = -99; S.on = false; sfx.stopTone();
    guitar.visible = id === 'guitarra'; drum.visible = id === 'tambor'; spk.visible = id === 'parlante';
    S.played.add(id); UI.set('inst', id); UI.set('on', false);
    if (S.played.size === 3) UI.reto('tres', '¡PROBASTE LOS TRES INSTRUMENTOS!');
    nova.say(id === 'guitarra' ? 'LA CUERDA VIBRA CUANDO LA PULSÁS. TOCALA CON EL BOTÓN O CON EL MOUSE.' : id === 'tambor' ? 'GOLPEÁ EL PARCHE: VIBRA Y MUEVE EL AIRE.' : 'EL CONO DEL PARLANTE VIBRA SIN PARAR MIENTRAS SUENA.', {id});
  };
  const noteReto = () => {
    if (S.f < 200) UI.reto('grave', '¡HICISTE UN SONIDO GRAVE!');
    if (S.f > 700) UI.reto('agudo', '¡HICISTE UN SONIDO AGUDO!');
    if (S.A > 0.8) S.loud = true;
    if (S.A < 0.25) S.soft = true;
    if (S.loud && S.soft) UI.reto('volumen', '¡DIFERENCIASTE SONIDO FUERTE Y SUAVE!');
  };
  const trigger = () => {
    sfx.unlock();
    S.t0 = S.t; stickT = 0;
    if (S.inst === 'guitarra') sfx.pluck(S.f, S.A);
    else if (S.inst === 'tambor') sfx.drum(Math.max(60, S.f * 0.6), S.A);
    noteReto();
  };
  const setSpeaker = (on) => {
    S.on = on; UI.set('on', on);
    if (on) { sfx.unlock(); sfx.startTone(S.f, S.A); noteReto(); } else sfx.stopTone();
  };
  const ampEnv = () => {
    if (S.inst === 'parlante') return S.on ? 1 : 0;
    const age = S.t - S.t0;
    return age < 0 ? 0 : Math.exp(-age / (S.inst === 'guitarra' ? 1.6 : 0.55));
  };

  /* ---------- gráfico ---------- */
  const graphs = [];
  const drawGraph = () => {
    graphs.forEach((cv, i) => {
      if (!cv || !cv.isConnected) { graphs[i] = null; return; }
      const c = cv.getContext('2d'), W = cv.width, Hh = cv.height;
      c.fillStyle = '#07041c'; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = '#8b7aea'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, Hh / 2); c.lineTo(W, Hh / 2); c.stroke(); c.setLineDash([]);
      const A = S.A * (Hh / 2 - 8), T = 0.01; // ventana de 10 ms
      c.strokeStyle = '#4db8ff'; c.lineWidth = 3; c.beginPath();
      for (let x = 0; x <= W; x++) { const t = (x / W) * T; const y = Hh / 2 - A * Math.sin(2 * Math.PI * S.f * (t - S.phase * 0)); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      c.fillStyle = '#e6e1ff'; c.font = '800 11px MPlus, sans-serif'; c.fillText('VENTANA: 10 MILISEGUNDOS', 6, Hh - 6); c.fillText(fmt(S.f * T, 1) + ' CICLOS', W - 78, 14);
    });
    for (let i = graphs.length - 1; i >= 0; i--) if (!graphs[i]) graphs.splice(i, 1);
  };
  const band = () => (S.f < 200 ? 'MUY GRAVE' : S.f < 400 ? 'GRAVE' : S.f < 700 ? 'MEDIO' : S.f < 1000 ? 'AGUDO' : 'MUY AGUDO');
  const level = () => (S.A < 0.25 ? 'SUAVE' : S.A < 0.6 ? 'MEDIO' : S.A < 0.85 ? 'FUERTE' : 'MUY FUERTE');
  let tG = 0;

  const mod = {
    title: 'LABORATORIO DEL SONIDO', scene,
    nova: 'TOCÁ UN INSTRUMENTO. CAMBIÁ LA FRECUENCIA Y LA INTENSIDAD Y MIRÁ CÓMO CAMBIAN LAS ONDAS.',
    consigna: 'ELEGÍ UN INSTRUMENTO, TOCALO Y MOVÉ LOS DESLIZADORES.',
    cam: {pos: [1.6, 4.4, 17.5], from: [1.6, 8, 26], target: [1.8, 2.2, 0], minD: 6, maxD: 28, minPolar: 0.6, maxPolar: 1.55, orbit: true},
    retos: [{id: 'grave', text: 'HACÉ UN SONIDO GRAVE (MENOS DE 200 HZ)'}, {id: 'agudo', text: 'HACÉ UN SONIDO AGUDO (MÁS DE 700 HZ)'}, {id: 'volumen', text: 'HACÉ UN SONIDO FUERTE Y OTRO SUAVE'}, {id: 'tres', text: 'PROBÁ LOS TRES INSTRUMENTOS'}],
    hints: ['APRETÁ "TOCAR". EN EL PARLANTE, ACTIVÁ EL SONIDO CONTINUO.', 'LA FRECUENCIA CAMBIA CUÁN GRAVE O AGUDO ES EL SONIDO. LA INTENSIDAD CAMBIA CUÁN FUERTE SUENA.', 'MIRÁ LAS ONDAS: CON MÁS FRECUENCIA LAS ONDAS SE JUNTAN. CON MÁS INTENSIDAD SE MUEVEN MÁS.'],
    controls: () => [
      {k: 'seg', id: 'inst', label: 'INSTRUMENTO', value: S.inst, options: INSTR.map(([v, label]) => ({v, label})), onChange: showInst},
      {k: 'slider', id: 'f', label: 'FRECUENCIA (GRAVE ↔ AGUDO)', min: 80, max: 1000, step: 1, value: S.f, unit: 'Hz', onInput: (v) => { S.f = v; if (S.on) sfx.setTone(S.f, S.A); }, onChange: () => { if (S.inst !== 'parlante') trigger(); else noteReto(); }},
      {k: 'slider', id: 'a', label: 'INTENSIDAD (SUAVE ↔ FUERTE)', min: 5, max: 100, step: 1, value: Math.round(S.A * 100), unit: '%', onInput: (v) => { S.A = v / 100; if (S.on) sfx.setTone(S.f, S.A); }, onChange: () => { if (S.inst !== 'parlante') trigger(); else noteReto(); }},
      {k: 'btn', id: 'play', label: 'TOCAR / GOLPEAR', primary: true, onClick: () => { if (S.inst === 'parlante') setSpeaker(!S.on); else trigger(); }},
      {k: 'toggle', id: 'on', label: 'PARLANTE: SONIDO CONTINUO', value: S.on, onChange: (v) => { if (S.inst !== 'parlante') showInst('parlante'); setSpeaker(v); }},
      {k: 'group', label: 'MEDICIONES'},
      {k: 'text', label: 'ALTURA DEL SONIDO', get: () => `${fmt(S.f)} Hz · ${band()}`},
      {k: 'text', label: 'VOLUMEN', get: () => `${level()} (AMPLITUD ${Math.round(S.A * 100)} %)`},
      {k: 'text', label: 'LONGITUD DE ONDA EN EL AIRE', get: () => `${fmt(V_SOUND / S.f, 2)} m (v = 343 m/s)`},
      {k: 'node', el: (() => { const c = h('canvas', {width: 330, height: 130, role: 'img', 'aria-label': 'Onda de sonido', style: {width: '100%', borderRadius: '12px', border: '3px solid var(--line)'}}); graphs.push(c); return h('div', {class: 'ctl'}, h('div', {class: 'lab'}, h('span', {}, 'ONDA (GRÁFICO REAL)')), c); })()},
      {k: 'node', el: h('p', {style: {fontSize: '.8rem', textTransform: 'uppercase', margin: '.2rem 0 0'}}, 'LAS VIBRACIONES SE MUESTRAN EN CÁMARA LENTA (÷80) PARA PODER VERLAS. EL VOLUMEN DEL SONIDO ESTÁ LIMITADO.')},
    ],
    onClick(ray) {
      const o = S.inst === 'guitarra' ? gHit : S.inst === 'tambor' ? dHit : sHit;
      if (pick([o], false, ray)) { if (S.inst === 'parlante') setSpeaker(!S.on); else trigger(); }
    },
    onHover(ray) { const o = S.inst === 'guitarra' ? gHit : S.inst === 'tambor' ? dHit : sHit; return !!pick([o], false, ray); },
    update(dt, t) {
      S.t = t;
      const env = ampEnv(); S.env += (env - S.env) * Math.min(1, dt * 14);
      const w = 2 * Math.PI * (S.f / SLOW);
      S.phase = t * w;
      const amp = S.env * (0.12 + 0.88 * S.A);
      // guitarra
      if (guitar.visible) strings.forEach((m) => {
        const pos = m.geometry.attributes.position, b = m.userData.base;
        const on = m === active ? amp : 0;
        for (let i = 0; i < pos.count; i++) {
          const y = b[i * 3 + 1] / LS + 0.5; // 0..1
          const side = b[i * 3] > 0 ? 1 : -1;
          pos.setX(i, b[i * 3] + (on ? 0.32 * on * Math.sin(Math.PI * y) * Math.cos(S.phase) + 0.06 * on * Math.sin(2 * Math.PI * y) * Math.cos(2 * S.phase + 0.5) : 0));
        }
        pos.needsUpdate = true;
      });
      // tambor
      if (drum.visible) {
        const p = memGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = memBase[i * 3], z = memBase[i * 3 + 2];
          const r = Math.hypot(x, z) / 1.66;
          p.setY(i, 0.5 * amp * J0(2.405 * r) * Math.cos(S.phase * 0.8));
        }
        p.needsUpdate = true; memGeo.computeVertexNormals();
        stickT += dt;
        const k = clamp(stickT / 0.5, 0, 1);
        stick.position.y = 3.2 - (k < 0.15 ? k / 0.15 : Math.max(0, 1 - (k - 0.15) / 0.5)) * 1.1;
        stick.rotation.z = -0.15 * (1 - k);
      }
      // parlante
      if (spk.visible) {
        const z = 0.9 + Math.sin(S.phase) * 0.09 * amp;
        cone.position.z = z; dust.position.z = z; twt.scale.z = 0.5 + Math.sin(S.phase * 1.3) * 0.12 * amp;
        led.material.emissiveIntensity = S.on ? 3 : 0; spk.position.x = -4.6;
      }
      // aire: onda longitudinal
      const lam = (V_SOUND / S.f) * M2U;
      const k = (2 * Math.PI) / lam;
      let idx = 0;
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
        const x0 = ORIG + (c / (NC - 1)) * (XE - ORIG);
        const d = Math.max(0, x0 - ORIG);
        const env2 = amp * Math.exp(-d * 0.035);
        const ph = k * d - S.phase;
        const xi = (0.12 + 0.3 * S.A) * env2 * Math.sin(ph);
        const comp = -Math.cos(ph) * env2; // >0 = compresión
        air.set(idx, x0 + xi, 0.8 + r * 0.65, ((r % 2) - 0.5) * 0.12, 0.7 + 0.7 * clamp(comp * 1.2 + 0.35, 0, 1) + (amp < 0.02 ? 0 : 0));
        air.color(idx, cc.setHSL(0.58 - clamp(comp, -1, 1) * 0.08, 0.9, 0.55 + clamp(comp, -1, 1) * 0.2));
        idx++;
      }
      air.commit();
      earGlow.material.opacity = clamp(amp * 0.9, 0, 0.9) * (0.7 + 0.3 * Math.sin(S.phase)); ear.rotation.z = Math.sin(S.phase) * 0.02 * amp;
      lamb.set(`${fmt(S.f)} Hz · λ ${fmt(V_SOUND / S.f, 2)} m`);
      tG += dt; if (tG > 0.15) { tG = 0; drawGraph(); }
    },
    exit() { sfx.stopTone(); },
    describe: () => `Instrumento: ${S.inst}. Frecuencia ${fmt(S.f)} Hz (${band().toLowerCase()}). Intensidad ${Math.round(S.A * 100)} % (${level().toLowerCase()}).\nLongitud de onda en el aire: ${fmt(V_SOUND / S.f, 2)} m.\n${S.inst === 'parlante' ? (S.on ? 'El parlante está sonando.' : 'El parlante está en silencio.') : 'Tocá o golpeá para que vibre.'}\nA mayor frecuencia el sonido es más agudo y las ondas están más juntas. A mayor intensidad, la vibración es más grande.`,
    svg2d: () => { const pts = []; const lam = 340 / (S.f / 40); for (let x = 0; x <= 400; x += 4) pts.push(`${x},${70 - Math.sin((x / 400) * Math.PI * 2 * (S.f / 100)) * 55 * S.A}`); return `<svg class="diag" viewBox="0 0 400 140" role="img" aria-label="Onda sonora"><line x1="0" x2="400" y1="70" y2="70" stroke="#8b7aea" stroke-dasharray="4 4"/><polyline fill="none" stroke="#4db8ff" stroke-width="4" points="${pts.join(' ')}"/></svg>`; },
  };
  mod.test = {S, trigger, setSpeaker, showInst};
  showInst('guitarra');
  S.played = new Set(['guitarra']);
  return mod;
}
