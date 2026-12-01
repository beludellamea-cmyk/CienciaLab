// MICROVERSO · kit de modelos 3D de células (animal y vegetal) con orgánulos separables.
// Todos los modelos son geometría 3D con volumen, materiales físicos y luz. Son modelos simplificados (no a escala).
import * as THREE from 'three';
import {std, metal, emis, glass, jelly, bio, mesh, sph, cyl, tube, between, wobble, glowSprite, Swarm} from '../lib/gfx.js';

export const INFO = {
  membrana: {name: 'MEMBRANA CELULAR', fn: 'ES LA PIEL DE LA CÉLULA. DEJA ENTRAR LO QUE NECESITA Y SACA LO QUE SOBRA.', color: 0xff8fb0},
  citoplasma: {name: 'CITOPLASMA', fn: 'ES UN GEL QUE LLENA LA CÉLULA. ADENTRO FLOTAN LOS ORGÁNULOS.', color: 0xffe9a8},
  nucleo: {name: 'NÚCLEO', fn: 'ES EL CENTRO DE CONTROL. GUARDA EL ADN, LAS INSTRUCCIONES DE LA CÉLULA.', color: 0x8d6bff},
  mitocondria: {name: 'MITOCONDRIA', fn: 'ES LA CENTRAL DE ENERGÍA. TRANSFORMA LA GLUCOSA EN ATP, LA ENERGÍA QUE USA LA CÉLULA.', color: 0xff6a3a},
  ribosoma: {name: 'RIBOSOMAS', fn: 'FABRICAN PROTEÍNAS SIGUIENDO LAS INSTRUCCIONES DEL ADN.', color: 0x4dd6c8},
  re: {name: 'RETÍCULO ENDOPLASMÁTICO', fn: 'ES UNA RED DE TUBOS Y LÁMINAS. TRANSPORTA Y AYUDA A FABRICAR PROTEÍNAS.', color: 0x4d8bff},
  golgi: {name: 'APARATO DE GOLGI', fn: 'EMPAQUETA Y ENVÍA LAS PROTEÍNAS, COMO UN CORREO DENTRO DE LA CÉLULA.', color: 0xffc23a},
  lisosoma: {name: 'LISOSOMAS', fn: 'DIGIEREN LO QUE SOBRA O ESTÁ GASTADO. SON LA LIMPIEZA DE LA CÉLULA.', color: 0xb4ff6a},
  centriolo: {name: 'CENTRIOLOS', fn: 'AYUDAN A ORGANIZAR LA CÉLULA CUANDO SE DIVIDE.', color: 0xff5ad0},
  pared: {name: 'PARED CELULAR', fn: 'ES UNA CAPA DURA QUE PROTEGE Y DA FORMA A LA CÉLULA VEGETAL.', color: 0x6fcf5a},
  vacuola: {name: 'VACUOLA CENTRAL', fn: 'GUARDA AGUA Y SUSTANCIAS. LA CÉLULA VEGETAL LA USA PARA MANTENERSE FIRME.', color: 0x6fd0ff},
  cloroplasto: {name: 'CLOROPLASTOS', fn: 'HACEN LA FOTOSÍNTESIS: CON LUZ, AGUA Y DIÓXIDO DE CARBONO FABRICAN ALIMENTO Y OXÍGENO.', color: 0x3fbf4a},
};
export const ORDER_ANIMAL = ['membrana', 'citoplasma', 'nucleo', 'mitocondria', 'ribosoma', 're', 'golgi', 'lisosoma', 'centriolo'];
export const ORDER_PLANT = ['pared', 'membrana', 'citoplasma', 'nucleo', 'vacuola', 'cloroplasto', 'mitocondria', 'ribosoma', 're', 'golgi'];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mk = (id, extra = {}) => { const g = new THREE.Group(); g.name = id; return {id, group: g, ...INFO[id], ...extra}; };
const tag = (obj, id) => obj.traverse((o) => { o.userData.part = id; });

function nucleus(S) {
  const p = mk('nucleo'); const g = p.group;
  const env = sph(1.0, jelly(0x9a7bff, 0.5), g, {cast: false}, 40); S.clip.push(env.material);
  sph(0.82, bio(0x6a4cd8), g, {}, 32);
  sph(0.3, bio(0xffd24a), g, {pos: [0.18, 0.12, 0.45]}, 20);
  for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 1 - (i / 18) * 2, r = Math.sqrt(1 - y * y) * 1.0; sph(0.07, metal(0xdcd6ff, 0.3), g, {pos: [Math.cos(a) * r, y, Math.sin(a) * r], cast: false}, 8); }
  const pts = []; for (let i = 0; i < 40; i++) { const t = i / 39 * 14; pts.push(V(Math.sin(t * 1.3) * 0.5, Math.cos(t * 0.9) * 0.45, Math.sin(t * 0.7 + 1) * 0.5)); }
  tube(pts, 0.04, std(0xffffff, {emissive: 0xaa99ff, emissiveIntensity: 0.6}), g, {cast: false}, 200, 6);
  tag(g, 'nucleo'); return p;
}
function mitochondrion() {
  const p = mk('mitocondria'); const g = p.group;
  const outer = new THREE.CapsuleGeometry(0.28, 0.7, 12, 24); outer.rotateZ(Math.PI / 2);
  mesh(outer, jelly(0xff7a45, 0.65), g, {cast: false});
  const pts = []; for (let i = 0; i < 28; i++) { const t = i / 27; pts.push(V(-0.55 + t * 1.1, Math.sin(t * 22) * 0.13, Math.cos(t * 14) * 0.1)); }
  tube(pts, 0.05, bio(0xd23c1a), g, {cast: false}, 120, 6);
  const pts2 = pts.map((q, i) => V(q.x, -q.y * 0.8, -q.z + (i % 2 ? 0.05 : -0.05))); tube(pts2, 0.045, bio(0xd23c1a), g, {cast: false}, 120, 6);
  tag(g, 'mitocondria'); return p;
}
function golgi() {
  const p = mk('golgi'); const g = p.group;
  for (let i = 0; i < 5; i++) { const geo = new THREE.TorusGeometry(0.6 - Math.abs(i - 2) * 0.06, 0.07 + 0.01 * (2 - Math.abs(i - 2)), 10, 32, Math.PI * 1.2); const m = mesh(geo, bio(0xffc23a), g, {pos: [0, (i - 2) * 0.2, 0], rot: [Math.PI / 2, 0, 0.3 * i]}); }
  for (let i = 0; i < 4; i++) sph(0.1, jelly(0xffe08a, 0.8), g, {pos: [0.7 + i * 0.1, (i - 1.5) * 0.28, 0.1], cast: false}, 12);
  tag(g, 'golgi'); return p;
}
function reticulum(S) {
  const p = mk('re'); const g = p.group;
  for (let i = 0; i < 5; i++) { const r = 0.5 + i * 0.1; const pts = []; for (let k = 0; k <= 36; k++) { const t = k / 36 * Math.PI * 1.7; pts.push(V(Math.cos(t) * r + Math.sin(k * 0.9) * 0.05, (i - 2) * 0.12 + Math.sin(k * 0.7) * 0.05, Math.sin(t) * r)); } tube(pts, 0.065, bio(0x4d8bff), g, {cast: false}, 90, 8); for (let k = 0; k < 10; k++) { const q = pts[(k * 3 + i) % pts.length]; sph(0.04, std(0x4dd6c8), g, {pos: [q.x, q.y + 0.07, q.z], cast: false}, 8); } }
  tag(g, 're'); return p;
}
function chloroplast() {
  const p = mk('cloroplasto'); const g = p.group;
  const sh = sph(0.5, jelly(0x3fbf4a, 0.5), g, {scale: [1.5, 0.85, 0.85], cast: false}, 28);
  for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04 + 0.0 * k, 14), bio(0x1f8f34), g, {pos: [(s - 1) * 0.36, -0.12 + k * 0.07, ((s % 2) - 0.5) * 0.14], cast: false});
  tag(g, 'cloroplasto'); return p;
}
function lysosome() { const p = mk('lisosoma'); sph(0.2, jelly(0xb4ff6a, 0.85), p.group, {cast: false}, 16); sph(0.07, std(0x4a8a1a), p.group, {pos: [0.04, 0.02, 0.05], cast: false}, 8); tag(p.group, 'lisosoma'); return p; }
function centrioles() { const p = mk('centriolo'); const g = p.group; for (let c = 0; c < 2; c++) { const gg = new THREE.Group(); gg.rotation.x = c ? Math.PI / 2 : 0; gg.position.set(0, c ? 0.2 : 0, c ? 0.2 : 0); g.add(gg); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cyl(0.045, 0.045, 0.5, bio(0xff5ad0), gg, {pos: [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], cast: false}, 8); } } tag(g, 'centriolo'); return p; }
function ribosomes(S, positions) {
  const p = mk('ribosoma'); const g = p.group;
  positions.forEach(([x, y, z]) => { sph(0.065, std(0x4dd6c8, {roughness: 0.35}), g, {pos: [x, y, z], cast: false}, 8); });
  tag(g, 'ribosoma'); return p;
}

/** Devuelve {root, parts, order, clip, update(t), kind}. parts[id] = {id,name,fn,color,group,home,ex,count} */
export function buildCell(kind = 'animal') {
  const S = {clip: []};
  const root = new THREE.Group();
  const parts = {};
  const add = (p, home, ex, opts = {}) => { p.group.position.copy(home); p.home = home.clone(); p.ex = ex.clone(); Object.assign(p, opts); root.add(p.group); parts[p.id] = p; return p; };
  const R = 3.2;
  // contorno: membrana
  const planeX = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.0); S.plane = planeX;
  if (kind === 'animal') {
    const geo = new THREE.SphereGeometry(R, 64, 40); wobble(geo, 0.05, 1.5, 4);
    const mem = mk('membrana'); const sh = mesh(geo, jelly(0xff8fb0, 0.28), mem.group, {cast: false}); S.clip.push(sh.material); tag(mem.group, 'membrana'); add(mem, V(0, 0, 0), V(0, 0, 0), {shell: true});
    const cyt = mk('citoplasma'); const cs = mesh(new THREE.SphereGeometry(R * 0.96, 48, 32), jelly(0xffe9a8, 0.12), cyt.group, {cast: false}); S.clip.push(cs.material); tag(cyt.group, 'citoplasma'); add(cyt, V(0, 0, 0), V(0, 0, 0), {shell: true});
    add(nucleus(S), V(-0.3, 0.2, 0), V(-1.8, 1.4, 0));
    const mits = [[1.5, -0.6, 0.8, 0.3], [-1.6, -1.0, 1.0, -0.6], [0.9, 1.4, -0.9, 0.8], [-1.2, 1.3, -1.4, -0.2], [1.8, 0.4, -0.6, 0.5], [0.2, -1.6, -0.8, 0]];
    const mg = mk('mitocondria'); mits.forEach(([x, y, z, r]) => { const m = mitochondrion(); m.group.position.set(x, y, z); m.group.rotation.set(r, r * 2, r); mg.group.add(m.group); }); tag(mg.group, 'mitocondria'); add(mg, V(0, 0, 0), V(2.2, -1.8, 1.6), {count: mits.length, multi: true});
    add(reticulum(S), V(-1.3, -0.2, 1.4), V(-2.8, -0.6, 2.2));
    const gg = golgi(); gg.group.rotation.set(0.3, 0.6, 0); add(gg, V(1.4, 0.2, 1.6), V(2.6, 0.4, 2.8));
    const ly = mk('lisosoma'); [[1.0, 1.9, 0.6], [-2.0, 0.6, -1.1], [-0.6, -2.0, -1.2], [2.0, -1.1, -0.2]].forEach((q) => { const l = lysosome(); l.group.position.set(...q); ly.group.add(l.group); }); tag(ly.group, 'lisosoma'); add(ly, V(0, 0, 0), V(0, 2.8, 0), {multi: true});
    add(centrioles(), V(0.7, 0.3, -0.5).add(V(0.8, 0.1, 0.9)), V(2.8, 1.8, 0.4));
    const rp = []; for (let i = 0; i < 56; i++) { const a = i * 2.39996, y = 1 - (i / 55) * 2, r = Math.sqrt(1 - y * y), rad = 1.5 + ((i * 37) % 10) / 10; rp.push([Math.cos(a) * r * rad, y * rad, Math.sin(a) * r * rad]); }
    add(ribosomes(S, rp), V(0, 0, 0), V(-2.4, -2.2, -1.0), {multi: true});
  } else {
    const W = {x: 3.6, y: 2.4, z: 3.0};
    const wall = mk('pared'); const wallMesh = mesh(roundedBox(W.x * 2, W.y * 2, W.z * 2, 0.5), jelly(0x6fcf5a, 0.3), wall.group, {cast: false}); S.clip.push(wallMesh.material); tag(wall.group, 'pared'); add(wall, V(0, 0, 0), V(0, 0, 0), {shell: true});
    const mem = mk('membrana'); const ms = mesh(roundedBox(W.x * 2 - 0.3, W.y * 2 - 0.3, W.z * 2 - 0.3, 0.45), jelly(0xff8fb0, 0.28), mem.group, {cast: false}); S.clip.push(ms.material); tag(mem.group, 'membrana'); add(mem, V(0, 0, 0), V(0, 0, 0), {shell: true});
    const cyt = mk('citoplasma'); const cs = mesh(roundedBox(W.x * 2 - 0.6, W.y * 2 - 0.6, W.z * 2 - 0.6, 0.4), jelly(0xffe9a8, 0.12), cyt.group, {cast: false}); S.clip.push(cs.material); tag(cyt.group, 'citoplasma'); add(cyt, V(0, 0, 0), V(0, 0, 0), {shell: true});
    const vac = mk('vacuola'); const vm = mesh(roundedBox(3.4, 2.7, 3.2, 0.8), jelly(0x6fd0ff, 0.5), vac.group, {cast: false}); S.clip.push(vm.material); tag(vac.group, 'vacuola'); add(vac, V(0.9, 0, 0), V(2.2, 3.4, 0));
    const n = nucleus(S); n.group.scale.setScalar(0.85); add(n, V(-2.5, 0.8, 0.9), V(-4.6, 2.0, 1.0));
    const cg = mk('cloroplasto'); [[-1.9, -1.4, 1.8, 0.1], [-0.2, -1.6, -1.6, 0.4], [1.6, -1.5, 1.5, -0.2], [2.9, 0.6, -1.8, 0.3], [-3.0, -0.5, -1.0, 0.7], [0.4, 1.7, 2.2, 0], [2.6, 1.4, 1.2, 0.6]].forEach(([x, y, z, r]) => { const c = chloroplast(); c.group.position.set(x, y, z); c.group.rotation.set(r, r * 2, r); cg.group.add(c.group); }); tag(cg.group, 'cloroplasto'); add(cg, V(0, 0, 0), V(0, -3.8, 2.0), {multi: true});
    const mits = [[-1.0, 1.5, -1.5, 0.3], [2.2, -0.7, 2.2, 0.1], [-3.0, -1.2, 0.2, 0.6]]; const mg = mk('mitocondria'); mits.forEach(([x, y, z, r]) => { const m = mitochondrion(); m.group.scale.setScalar(0.8); m.group.position.set(x, y, z); m.group.rotation.set(r, r * 2, r); mg.group.add(m.group); }); tag(mg.group, 'mitocondria'); add(mg, V(0, 0, 0), V(3.6, -3.4, -1.0), {multi: true, count: mits.length});
    const re = reticulum(S); re.group.scale.setScalar(0.8); add(re, V(-2.5, -0.6, -1.7), V(-4.6, -1.8, -2.4));
    const gg = golgi(); gg.group.scale.setScalar(0.85); gg.group.rotation.set(0.4, 0.5, 0); add(gg, V(-0.3, 1.5, -2.2), V(-1.0, 3.2, -3.4));
    const rp = []; for (let i = 0; i < 48; i++) { const a = i * 2.39996; rp.push([Math.cos(a) * (2.8 + (i % 3) * 0.1), -2.0 + (i % 5) * 0.5, Math.sin(a) * (2.2 + (i % 4) * 0.1)]); }
    add(ribosomes(S, rp), V(0, 0, 0), V(-3.4, -3.2, 0.8), {multi: true});
  }
  const order = kind === 'animal' ? ORDER_ANIMAL : ORDER_PLANT;
  const setCut = (on, x = 0) => { S.plane.constant = x; S.clip.forEach((m) => { m.clippingPlanes = on ? [S.plane] : null; m.needsUpdate = true; }); };
  const update = (t) => {
    if (parts.nucleo) parts.nucleo.group.rotation.y = t * 0.15;
    if (parts.mitocondria?.multi) parts.mitocondria.group.children.forEach((c, i) => { c.position.y += Math.sin(t * 0.8 + i) * 0.0008; });
    if (parts.cloroplasto?.multi) parts.cloroplasto.group.children.forEach((c, i) => { c.rotation.y += 0.002; });
  };
  return {root, parts, order, setCut, update, kind, clip: S.clip, plane: S.plane, R, ids: order};
}

function roundedBox(w, h, d, r) {
  const x = w / 2 - r, y = h / 2 - r, z = d / 2 - r;
  const geo = new THREE.SphereGeometry(1, 48, 32); const p = geo.attributes.position, n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); const sx = Math.sign(n.x) * x, sy = Math.sign(n.y) * y, sz = Math.sign(n.z) * z; p.setXYZ(i, sx + n.x * r, sy + n.y * r, sz + n.z * r); }
  geo.computeVertexNormals(); return geo;
}

/** Brillo de selección (emisivo) en las mallas de una parte. */
export function highlight(part, on, k = 0.7) {
  if (!part) return;
  part.group.traverse((o) => { if (o.isMesh && o.material && 'emissiveIntensity' in o.material) { if (o.userData._e === undefined) { o.userData._e = o.material.emissiveIntensity; o.userData._c = o.material.emissive.getHex(); } if (on) { o.material.emissive.setHex(INFO[part.id]?.color ?? 0xffffff); o.material.emissiveIntensity = k; } else { o.material.emissive.setHex(o.userData._c); o.material.emissiveIntensity = o.userData._e; } } });
}
