// ELECTROLAB · APRENDER: ¿Qué es la energía? y los seis tipos con modelos 3D animados.
import * as THREE from 'three';
import {E, newScene, fly, addLabel, pick, tween} from '../core/engine.js';
import {box, cyl, sph, lathe, mesh, std, metal, emis, glass, glowSprite, keyLight, gridTex, Swarm, rbox, tube, between} from '../lib/gfx.js';
import {h, rng, ease, wait} from '../core/util.js';
import {nova} from '../core/nova.js';
import {UI} from '../core/ui.js';
import {sfx} from '../core/sfx.js';
import {showFoto, hideFoto} from '../core/photos.js';

const TYPES = [
  {id: 'electrica', name: 'ELÉCTRICA', color: 0xffe14a, txt: 'ES LA ENERGÍA DE LAS CARGAS ELÉCTRICAS EN MOVIMIENTO. VIAJA POR LOS CABLES Y HACE FUNCIONAR LÁMPARAS, HELADERAS Y CELULARES.', ej: 'ENCHUFES, PILAS Y RAYOS', tr: 'SE TRANSFORMA EN LUZ, CALOR, SONIDO O MOVIMIENTO.', say: 'LA ENERGÍA ELÉCTRICA VIAJA POR LOS CABLES Y ENCIENDE LAS LÁMPARAS.'},
  {id: 'termica', name: 'TÉRMICA', color: 0xff6a2b, txt: 'ES LA ENERGÍA DEL MOVIMIENTO DE LAS PARTÍCULAS. CUANTO MÁS SE MUEVEN, MÁS CALIENTE ESTÁ EL CUERPO.', ej: 'FOGATA, SOL Y COMIDA CALIENTE', tr: 'PASA DE LO CALIENTE A LO FRÍO.', say: 'LA ENERGÍA TÉRMICA ES EL MOVIMIENTO DE LAS PARTÍCULAS. MÁS MOVIMIENTO, MÁS CALOR.'},
  {id: 'luminica', name: 'LUMÍNICA', color: 0xfff3a0, txt: 'ES LA ENERGÍA QUE VIAJA COMO LUZ. NOS PERMITE VER Y LAS PLANTAS LA USAN PARA FABRICAR ALIMENTO.', ej: 'SOL, LÁMPARAS Y PANTALLAS', tr: 'LA LUZ PUEDE CALENTAR O GENERAR ELECTRICIDAD.', say: 'LA ENERGÍA LUMÍNICA VIAJA COMO LUZ. ¡POR ESO PODEMOS VER!'},
  {id: 'sonora', name: 'SONORA', color: 0x4db8ff, txt: 'ES LA ENERGÍA DE LAS VIBRACIONES QUE VIAJAN POR EL AIRE. NUESTROS OÍDOS LAS RECIBEN COMO SONIDO.', ej: 'VOZ, MÚSICA Y TRUENOS', tr: 'NECESITA UN MEDIO PARA VIAJAR: AIRE, AGUA O SÓLIDOS.', say: 'LA ENERGÍA SONORA SON VIBRACIONES QUE VIAJAN POR EL AIRE.'},
  {id: 'mecanica', name: 'MECÁNICA', color: 0xd9a35c, txt: 'ES LA ENERGÍA DEL MOVIMIENTO Y DE LA POSICIÓN. UN OBJETO QUE SE MUEVE, O QUE ESTÁ EN ALTO, TIENE ENERGÍA MECÁNICA.', ej: 'BICICLETA, CASCADA Y VIENTO', tr: 'SE TRANSFORMA ENTRE ALTURA Y MOVIMIENTO.', say: 'LA ENERGÍA MECÁNICA ES LA DEL MOVIMIENTO Y LA ALTURA.'},
  {id: 'quimica', name: 'QUÍMICA', color: 0x8dff4a, txt: 'ES LA ENERGÍA GUARDADA DENTRO DE LAS SUSTANCIAS. SE LIBERA CUANDO OCURRE UNA REACCIÓN QUÍMICA.', ej: 'PILAS, ALIMENTOS Y COMBUSTIBLES', tr: 'LA PILA LA CONVIERTE EN ELÉCTRICA.', say: 'LA ENERGÍA QUÍMICA ESTÁ GUARDADA EN LAS SUSTANCIAS, COMO EN UNA PILA.'},
];

export function createEnergia() {
  const scene = newScene(0x070b2c, [20, 60]);
  const gt = gridTex('#0a1342', '#1d3fa8', 12); gt.repeat.set(5, 5);
  mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, {map: gt, roughness: 0.3, metalness: 0.5}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  box(40, 12, 0.5, std(0x0e1650, {roughness: 0.6}), scene, {pos: [0, 6, -8]});
  keyLight(scene, {pos: [3, 9, 6], intensity: 1.7, area: 11, color: 0xdfe6ff});
  scene.add(new THREE.HemisphereLight(0x7f9bff, 0x120a44, 0.8));

  const anims = [];
  const peds = [];
  const place = (i) => new THREE.Vector3((i - 2.5) * 3.0, 0, -Math.abs(i - 2.5) * 0.55);

  const base = (i) => {
    const g = new THREE.Group(); g.position.copy(place(i)); scene.add(g);
    cyl(0.95, 1.1, 0.9, metal(0x26307a, 0.3), g, {pos: [0, 0.45, 0]});
    const ring = mesh(new THREE.TorusGeometry(0.95, 0.045, 10, 64), emis(TYPES[i].color, 1.2), g, {pos: [0, 0.91, 0], rot: [Math.PI / 2, 0, 0], cast: false});
    const light = new THREE.PointLight(TYPES[i].color, 4, 7, 2); light.position.set(0, 2.2, 1.5); g.add(light);
    const m = new THREE.Group(); m.position.y = 0.95; g.add(m);
    g.userData.idx = i;
    peds.push({g, ring, light, m, t: TYPES[i]});
    return m;
  };

  // 0 Eléctrica: bola de plasma
  {
    const m = base(0);
    mesh(new THREE.SphereGeometry(0.62, 48, 32), glass(0xc9b8ff, 0.18), m, {pos: [0, 0.8, 0], cast: false});
    sph(0.12, emis(0xffffff, 3), m, {pos: [0, 0.8, 0], cast: false}, 16);
    const gl = glowSprite(0xb48cff, 2.2, 0.8); gl.position.set(0, 0.8, 0); m.add(gl);
    const N = 9, P = 7;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * (P - 1) * 6);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color: 0xe2d4ff, toneMapped: false, transparent: true, opacity: 0.95}));
    lines.position.set(0, 0.8, 0); lines.frustumCulled = false; m.add(lines);
    const r = rng(4); let acc = 0; const dirs = Array.from({length: N}, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize());
    cyl(0.28, 0.4, 0.2, metal(0x20203a), m, {pos: [0, 0.1, 0]});
    anims.push((dt, t) => {
      acc += dt; if (acc < 0.07) return; acc = 0;
      let o = 0;
      for (let a = 0; a < N; a++) {
        if (Math.random() < 0.08) dirs[a].set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
        let prev = new THREE.Vector3();
        for (let p = 1; p < P; p++) {
          const f = p / (P - 1);
          const q = dirs[a].clone().multiplyScalar(0.56 * f).add(new THREE.Vector3((r() - 0.5) * 0.14, (r() - 0.5) * 0.14, (r() - 0.5) * 0.14).multiplyScalar(Math.sin(f * Math.PI)));
          pos.set([prev.x, prev.y, prev.z, q.x, q.y, q.z], o); o += 6; prev = q;
        }
      }
      geo.attributes.position.needsUpdate = true;
      gl.material.opacity = 0.65 + Math.random() * 0.3;
    });
  }
  // 1 Térmica: fogata
  {
    const m = base(1);
    for (let k = 0; k < 5; k++) { const a = k * 1.26; cyl(0.07, 0.07, 0.8, std(0x5a3a1c, {roughness: 0.9}), m, {pos: [Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3], rot: [Math.PI / 2 - 0.2, 0, a + 1.57]}); }
    for (let k = 0; k < 8; k++) { const a = k * 0.78; sph(0.13, std(0x6b6b76, {roughness: 0.9}), m, {pos: [Math.cos(a) * 0.58, 0.07, Math.sin(a) * 0.58], scale: [1, 0.7, 1]}, 10); }
    const prof = [[0.001, 0], [0.2, 0.08], [0.26, 0.28], [0.18, 0.6], [0.08, 0.9], [0.001, 1.15]];
    const fl = [[0xff3a10, 1], [0xff9a1a, 0.74], [0xffe27a, 0.46]].map(([c, s]) => {
      const f = lathe(prof, emis(c, 2.0, {transparent: true, opacity: 0.8, depthWrite: false}), m, {cast: false, pos: [0, 0.25, 0]}, 24); f.scale.setScalar(s); f.userData.s = s; return f;
    });
    const em = new Swarm(40, new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({color: 0xffc060, toneMapped: false}), m);
    const r = rng(6); const ps = Array.from({length: 40}, () => ({x: r() - 0.5, z: r() - 0.5, y: r() * 2, sp: 0.5 + r()}));
    const gl = glowSprite(0xff7a20, 3, 0.55); gl.position.y = 0.7; m.add(gl);
    anims.push((dt, t) => {
      fl.forEach((f, i) => { const k = 1 + Math.sin(t * (9 + i * 3) + i) * 0.09 + Math.sin(t * 17 + i * 2) * 0.05; f.scale.set(f.userData.s * (1 + (k - 1) * 0.5), f.userData.s * k, f.userData.s * (1 + (k - 1) * 0.5)); f.rotation.y = t * (1 + i); });
      ps.forEach((p, i) => { p.y += dt * p.sp; if (p.y > 2.2) p.y = 0.3; em.set(i, p.x * 0.5 + Math.sin(t * 2 + i) * 0.1, p.y, p.z * 0.5, 0.7 + Math.sin(t * 8 + i) * 0.3); });
      em.commit(); gl.material.opacity = 0.5 + Math.sin(t * 11) * 0.08;
    });
  }
  // 2 Lumínica: lámpara con rayos
  {
    const m = base(2);
    cyl(0.18, 0.26, 0.28, metal(0x9aa4d8), m, {pos: [0, 0.15, 0]});
    lathe([[0.001, 0], [0.1, 0.02], [0.14, 0.12], [0.4, 0.5], [0.46, 0.85], [0.3, 1.18], [0.001, 1.26]], glass(0xfff6d0, 0.25), m, {pos: [0, 0.28, 0], cast: false});
    const fil = sph(0.12, emis(0xfff0a0, 4), m, {pos: [0, 0.82, 0], cast: false}, 20);
    const gl = glowSprite(0xfff0a0, 3.8, 0.8); gl.position.set(0, 0.82, 0); m.add(gl);
    const rays = new THREE.Group(); rays.position.set(0, 0.82, 0); m.add(rays);
    const rm = new THREE.MeshBasicMaterial({color: 0xfff3a0, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending});
    for (let k = 0; k < 14; k++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.9, 6), rm);
      const a = (k / 14) * Math.PI * 2; c.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0); c.rotation.z = a - Math.PI / 2; rays.add(c);
    }
    anims.push((dt, t) => { rays.rotation.z += dt * 0.35; rm.opacity = 0.35 + Math.sin(t * 3) * 0.12; gl.material.opacity = 0.7 + Math.sin(t * 2.4) * 0.1; });
  }
  // 3 Sonora: parlante con ondas
  {
    const m = base(3);
    rbox(1.0, 1.5, 0.8, 0.08, std(0x1a1d33, {roughness: 0.5}), m, {pos: [0, 0.78, 0]});
    const cone = lathe([[0.1, 0], [0.34, 0.12], [0.36, 0.14]], metal(0xb8c0e8, 0.4), m, {pos: [0, 0.55, 0.4], rot: [Math.PI / 2, 0, 0]}, 40);
    mesh(new THREE.TorusGeometry(0.37, 0.04, 10, 40), std(0x0b0d1c), m, {pos: [0, 0.55, 0.42]});
    const tw = sph(0.14, metal(0xd0d6ff, 0.3), m, {pos: [0, 1.18, 0.4], scale: [1, 1, 0.5]}, 20);
    const waves = [0, 1, 2, 3].map(() => { const w = mesh(new THREE.TorusGeometry(0.4, 0.018, 8, 48), new THREE.MeshBasicMaterial({color: 0x6fd0ff, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false}), m, {pos: [0, 0.8, 0.6], cast: false}); return w; });
    anims.push((dt, t) => {
      cone.position.z = 0.4 + Math.sin(t * 28) * 0.012; tw.scale.set(1, 1, 0.5 + Math.sin(t * 40) * 0.05);
      waves.forEach((w, i) => { const k = ((t * 0.55 + i / 4) % 1); w.position.z = 0.55 + k * 2.2; w.scale.setScalar(0.5 + k * 2.2); w.material.opacity = (1 - k) * 0.8; });
    });
  }
  // 4 Mecánica: péndulo de Newton
  {
    const m = base(4);
    const fm = metal(0x9aa6d8, 0.3);
    for (const z of [-0.28, 0.28]) { cyl(0.04, 0.04, 1.6, fm, m, {pos: [-0.95, 0.8, z]}); cyl(0.04, 0.04, 1.6, fm, m, {pos: [0.95, 0.8, z]}); }
    for (const z of [-0.28, 0.28]) cyl(0.035, 0.035, 1.95, fm, m, {pos: [0, 1.6, z], rot: [0, 0, Math.PI / 2]});
    cyl(0.04, 0.04, 0.6, fm, m, {pos: [-0.95, 0.04, 0], rot: [Math.PI / 2, 0, 0]}); cyl(0.04, 0.04, 0.6, fm, m, {pos: [0.95, 0.04, 0], rot: [Math.PI / 2, 0, 0]});
    const L = 1.0, rad = 0.17, balls = [];
    for (let k = 0; k < 5; k++) balls.push(sph(rad, metal(0xdfe6ff, 0.12, {envMapIntensity: 1.4}), m, {}, 32));
    const sg = new THREE.BufferGeometry(); const sp = new Float32Array(5 * 4 * 3); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const strings = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({color: 0xdfe6ff})); strings.frustumCulled = false; m.add(strings);
    anims.push((dt, t) => {
      const phi = 0.62 * Math.sin(t * 2.6);
      let o = 0;
      balls.forEach((b, k) => {
        const x0 = (k - 2) * rad * 2.02;
        const th = k === 0 && phi < 0 ? phi : k === 4 && phi > 0 ? phi : 0;
        const bx = x0 + L * Math.sin(th), by = 1.6 - L * Math.cos(th);
        b.position.set(bx, by, 0);
        for (const z of [-0.28, 0.28]) { sp.set([x0, 1.6, z, bx, by, 0], o); o += 6; }
      });
      sg.attributes.position.needsUpdate = true;
    });
  }
  // 5 Química: pila y frasco burbujeante
  {
    const m = base(5);
    cyl(0.2, 0.2, 0.75, metal(0xd7dbe8, 0.3), m, {pos: [-0.55, 0.4, 0]});
    cyl(0.205, 0.205, 0.45, std(0x2c8a46, {roughness: 0.4}), m, {pos: [-0.55, 0.35, 0]});
    cyl(0.09, 0.09, 0.1, metal(0xe8c46a, 0.3), m, {pos: [-0.55, 0.82, 0]});
    cyl(0.205, 0.205, 0.06, metal(0xe8c46a, 0.3), m, {pos: [-0.55, 0.05, 0]});
    lathe([[0.001, 0], [0.34, 0], [0.4, 0.06], [0.1, 0.62], [0.1, 0.9], [0.13, 0.92], [0.1, 0.95], [0.001, 0.95]], glass(0xcfeaff, 0.28), m, {pos: [0.4, 0.04, 0], cast: false});
    lathe([[0.001, 0.02], [0.33, 0.02], [0.37, 0.07], [0.22, 0.3], [0.001, 0.3]], emis(0x8dff4a, 1.1, {transparent: true, opacity: 0.85}), m, {pos: [0.4, 0.04, 0], cast: false});
    const bub = new Swarm(26, new THREE.SphereGeometry(0.04, 10, 8), glass(0xe8ffd0, 0.55), m);
    const r = rng(8); const bs = Array.from({length: 26}, () => ({x: (r() - 0.5) * 0.4, z: (r() - 0.5) * 0.4, y: r(), sp: 0.3 + r() * 0.5, s: 0.5 + r()}));
    const gl = glowSprite(0x8dff4a, 1.8, 0.4); gl.position.set(0.4, 0.35, 0); m.add(gl);
    anims.push((dt, t) => { bs.forEach((b, i) => { b.y = (b.y + dt * b.sp) % 1; bub.set(i, 0.4 + b.x * (1 - b.y * 0.6), 0.22 + b.y * 0.9, b.z * (1 - b.y * 0.6), b.s * (0.6 + b.y * 0.6)); }); bub.commit(); gl.material.opacity = 0.35 + Math.sin(t * 3) * 0.06; });
  }
  // nombres
  const labels = peds.map((p) => addLabel(() => p.g.position.clone().setY(3.15), p.t.name, 'tag'));

  /* ---------- estado ---------- */
  let sel = -1; const visited = new Set(); let chain = false;
  const focus = (i) => {
    sel = i; sfx.pop();
    peds.forEach((p, k) => { p.ring.material.emissiveIntensity = k === i ? 4.5 : 1.2; p.light.intensity = k === i ? 40 : 4; });
    if (i < 0) { fly(mod.cam.pos, mod.cam.target, 1.2); hideFoto(); nova.say('LA ENERGÍA ES LO QUE HACE QUE ALGO SE MUEVA O CAMBIE. NO SE CREA NI SE PIERDE: SE TRANSFORMA.', {id: 'que'}); return; }
    const p = peds[i], pos = p.g.position;
    fly([pos.x * 0.9, 2.5, pos.z + 5.2], [pos.x, 1.8, pos.z], 1.1);
    nova.say(p.t.say, {id: p.t.id});
    showFoto('energia-' + p.t.id, 'ENERGÍA ' + p.t.name);
    visited.add(i);
    UI.set('tipo', String(i));
    if (visited.size === 6) UI.reto('todos', '¡CONOCISTE LOS 6 TIPOS DE ENERGÍA!');
  };
  const transformar = async () => {
    if (chain) return; chain = true;
    nova.say('MIRÁ: LA PILA GUARDA ENERGÍA QUÍMICA. LA PASA A ELÉCTRICA, Y LA LÁMPARA LA CONVIERTE EN LUZ Y CALOR.', {id: 'cadena'});
    fly([0, 3.6, 12.5], [0, 1.6, -0.6], 1.0);
    const order = [5, 0, 2, 1];
    const lab = addLabel(() => new THREE.Vector3(0, 4.3, -1), '', 'tag');
    const txt = ['QUÍMICA', 'ELÉCTRICA', 'LUMÍNICA', 'TÉRMICA'];
    const spark = glowSprite(0xffffff, 1.4, 1); scene.add(spark);
    let prev = peds[order[0]].g.position.clone().setY(2.1);
    for (let s = 0; s < order.length; s++) {
      const p = peds[order[s]];
      peds.forEach((q) => { q.ring.material.emissiveIntensity = 1.2; q.light.intensity = 4; });
      p.ring.material.emissiveIntensity = 5; p.light.intensity = 45; lab.set((s === 0 ? 'EMPIEZA: ' : '→ ') + txt[s]);
      const to = p.g.position.clone().setY(2.1);
      spark.material.color.setHex(p.t.color);
      const a = prev.clone();
      await tween(s === 0 ? 0.2 : 1.1, (k) => { spark.position.lerpVectors(a, to, k).add(new THREE.Vector3(0, Math.sin(k * Math.PI) * 0.8, 0)); }, ease.io);
      sfx.zap(); await wait(450); prev = to;
    }
    scene.remove(spark); lab.remove();
    UI.reto('trans', '¡DESCUBRISTE UNA TRANSFORMACIÓN DE ENERGÍA!');
    chain = false;
    focus(-1);
  };
  const tour = async () => {
    for (let i = 0; i < 6; i++) { focus(i); await wait(5200); }
    focus(-1);
  };

  const mod = {
    title: '¿QUÉ ES LA ENERGÍA?', scene, nova: 'LA ENERGÍA ES LO QUE HACE QUE ALGO SE MUEVA O CAMBIE. ELEGÍ UN TIPO PARA VERLO DE CERCA.',
    consigna: 'TOCÁ CADA TIPO DE ENERGÍA PARA VERLO DE CERCA.',
    cam: {pos: [0, 3.6, 12], from: [0, 5, 20], target: [0, 1.6, -0.8], minD: 3, maxD: 20, minPolar: 0.7, maxPolar: 1.6, orbit: true},
    retos: [{id: 'todos', text: 'CONOCÉ LOS 6 TIPOS DE ENERGÍA'}, {id: 'trans', text: 'MIRÁ UNA TRANSFORMACIÓN'}],
    hints: ['TOCÁ UNA DE LAS COLUMNAS DE COLORES, O ELEGÍ UN TIPO EN LOS BOTONES.', 'FALTAN TIPOS POR VISITAR. FIJATE EN LOS NOMBRES FLOTANTES.', 'APRETÁ "VER TRANSFORMACIÓN" PARA SEGUIR EL CAMINO DE LA ENERGÍA.'],
    controls: () => [
      {k: 'seg', id: 'tipo', label: 'TIPO DE ENERGÍA', value: String(sel), options: TYPES.map((t, i) => ({v: String(i), label: t.name})), onChange: (v) => focus(+v)},
      {k: 'text', label: 'QUÉ ES', get: () => (sel < 0 ? 'ES LO QUE HACE QUE ALGO SE MUEVA, SE CALIENTE, SE ILUMINE O SUENE.' : TYPES[sel].txt)},
      {k: 'text', label: 'DÓNDE LA VES', get: () => (sel < 0 ? 'EN TODOS LADOS.' : TYPES[sel].ej)},
      {k: 'text', label: 'SE TRANSFORMA', get: () => (sel < 0 ? 'LA ENERGÍA NO SE CREA NI SE PIERDE: SE TRANSFORMA.' : TYPES[sel].tr)},
      {k: 'node', el: h('div', {class: 'ctl'}, h('span', {class: 'badge rec'}, 'MODELOS 3D: RECREACIONES DIDÁCTICAS'))},
      {k: 'btn', label: 'VER TRANSFORMACIÓN', primary: true, onClick: transformar},
      {k: 'row', items: [{label: 'RECORRIDO', onClick: tour}, {label: 'VISTA GENERAL', onClick: () => focus(-1)}]},
    ],
    onClick(ray) {
      const hit = pick(peds.map((p) => p.g), true, ray);
      if (!hit) return;
      let o = hit.object; while (o && o.userData.idx === undefined) o = o.parent;
      if (o) focus(o.userData.idx);
    },
    onHover(ray) { return !!pick(peds.map((p) => p.g), true, ray); },
    update(dt, t) { anims.forEach((f) => f(dt, t)); },
    describe: () => (sel < 0 ? 'Elegí un tipo de energía.' : `ENERGÍA ${TYPES[sel].name}\n${TYPES[sel].txt}\nDónde la ves: ${TYPES[sel].ej}.\n${TYPES[sel].tr}`) + `\nVisitaste ${visited.size} de 6.`,
    svg2d: () => `<svg class="diag" viewBox="0 0 600 150" role="img" aria-label="Seis tipos de energía">${TYPES.map((t, i) => `<g><circle cx="${50 + i * 100}" cy="60" r="${sel === i ? 38 : 30}" fill="#${t.color.toString(16).padStart(6, '0')}" stroke="${sel === i ? '#fff' : '#0006'}" stroke-width="5"/><text x="${50 + i * 100}" y="125" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">${t.name}</text></g>`).join('')}</svg>`,
    exit() { hideFoto(); },
  };
  mod.enter = () => { setTimeout(() => {}, 0); };
  return mod;
}
