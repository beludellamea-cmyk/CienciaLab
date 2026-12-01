// Utilidades de geometría, materiales y texturas procedurales (sin imágenes externas).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {rng} from '../core/util.js';

export {THREE};
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- materiales ---------- */
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, metalness: 0.05, ...o});
export const metal = (color, rough = 0.35, o = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0.9, envMapIntensity: 0.9, ...o});
export const emis = (color, k = 1.2, o = {}) => new THREE.MeshStandardMaterial({color: 0x000000, emissive: color, emissiveIntensity: k, roughness: 0.6, ...o});
export const glass = (color = 0xbfe8ff, opacity = 0.25, o = {}) =>
  new THREE.MeshPhysicalMaterial({color, transparent: true, opacity, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2, ...o});
export const jelly = (color, opacity = 0.55, o = {}) =>
  new THREE.MeshPhysicalMaterial({color, transparent: true, opacity, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.6, sheenColor: new THREE.Color(color).offsetHSL(0, 0, 0.2), side: THREE.DoubleSide, ...o});
export const bio = (color, o = {}) => new THREE.MeshPhysicalMaterial({color, roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(color).offsetHSL(0, 0, 0.25), ...o});

/* ---------- texturas procedurales ---------- */
const canvasTex = (w, h, draw, repeat = true) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
};
const noiseCache = {};
/** Ruido de valor suave en escala de grises (para bump / rugosidad de materiales orgánicos). */
export const noiseTex = (seed = 1, size = 256, cells = 8, contrast = 1) => {
  const key = `${seed}-${size}-${cells}-${contrast}`;
  if (noiseCache[key]) return noiseCache[key];
  const r = rng(seed);
  const g = new Float32Array((cells + 1) * (cells + 1));
  for (let i = 0; i < g.length; i++) g[i] = r();
  const t = canvasTex(size, size, (ctx, w, hh) => {
    const img = ctx.createImageData(w, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      let v = 0, amp = 0.55, f = 1, tot = 0;
      for (let o = 0; o < 3; o++) {
        const cx = ((x / w) * cells * f) % cells, cy = ((y / hh) * cells * f) % cells;
        const x0 = Math.floor(cx), y0 = Math.floor(cy), fx = cx - x0, fy = cy - y0;
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const a = g[(y0 % cells) * (cells + 1) + (x0 % cells)], b = g[(y0 % cells) * (cells + 1) + ((x0 + 1) % cells)];
        const c = g[((y0 + 1) % cells) * (cells + 1) + (x0 % cells)], d = g[((y0 + 1) % cells) * (cells + 1) + ((x0 + 1) % cells)];
        v += amp * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy);
        tot += amp; amp *= 0.5; f *= 2;
      }
      v = Math.min(1, Math.max(0, (v / tot - 0.5) * contrast + 0.5));
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v * 255; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace;
  noiseCache[key] = t;
  return t;
};
export const gridTex = (base = '#16102f', line = '#3a2c86', cells = 8) =>
  canvasTex(512, 512, (c, w, hh) => {
    c.fillStyle = base; c.fillRect(0, 0, w, hh);
    c.strokeStyle = line; c.lineWidth = 3;
    const s = w / cells;
    for (let i = 0; i <= cells; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, hh); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
  });
export const woodTex = (a = '#b07a45', b = '#8a5a2e') =>
  canvasTex(512, 512, (c, w, hh) => {
    c.fillStyle = a; c.fillRect(0, 0, w, hh);
    const r = rng(7);
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(${r() > 0.5 ? '70,40,15' : '210,160,100'},${0.08 + r() * 0.16})`;
      c.lineWidth = 1 + r() * 3;
      c.beginPath(); const y = r() * hh; c.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + r() * 3);
      c.stroke();
    }
    c.fillStyle = b + '33'; c.fillRect(0, 0, w, hh);
  });
let glowTexCache = null;
export const glowTex = () => {
  if (glowTexCache) return glowTexCache;
  glowTexCache = canvasTex(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  }, false);
  return glowTexCache;
};
export const glowSprite = (color = 0xffffff, size = 1, opacity = 1) => {
  const m = new THREE.SpriteMaterial({map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending});
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.renderOrder = 10;
  return s;
};
export const textSprite = (text, {color = '#fff', bg = null, size = 0.5, font = '800 54px MPlus, sans-serif', pad = 18} = {}) => {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2, hh = 92;
  c.width = w; c.height = hh;
  ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, w, hh, 26); ctx.fill(); }
  ctx.fillStyle = color; ctx.fillText(text, w / 2, hh / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false}));
  s.scale.set((size * w) / hh, size, 1);
  s.renderOrder = 20;
  return s;
};

/* ---------- geometría ---------- */
export const mesh = (geo, mat, parent, {pos, rot, scale, cast = true, receive = true, name} = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (name) m.name = name;
  parent && parent.add(m);
  return m;
};
export const box = (w, hh, d, mat, parent, o = {}) => mesh(new THREE.BoxGeometry(w, hh, d), mat, parent, o);
export const rbox = (w, hh, d, r, mat, parent, o = {}) => mesh(new RoundedBoxGeometry(w, hh, d, 4, r), mat, parent, o);
export const cyl = (rt, rb, hh, mat, parent, o = {}, seg = 40) => mesh(new THREE.CylinderGeometry(rt, rb, hh, seg), mat, parent, o);
export const sph = (r, mat, parent, o = {}, seg = 40) => mesh(new THREE.SphereGeometry(r, seg, Math.max(12, seg / 2 | 0)), mat, parent, o);
export const lathe = (pts, mat, parent, o = {}, seg = 64) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat, parent, o);
export const tube = (points, r, mat, parent, o = {}, seg = 64, rad = 10, closed = false) => {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'catmullrom', 0.5);
  return mesh(new THREE.TubeGeometry(curve, seg, r, rad, closed), mat, parent, o);
};
/** Cilindro entre dos puntos. */
export const between = (a, b, r, mat, parent, o = {}) => {
  const A = a.isVector3 ? a : new THREE.Vector3(...a), B = b.isVector3 ? b : new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 14), mat, parent, o);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
};
export const shadows = (obj, cast = true, receive = true) => obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });

/** Desplaza vértices con ruido para que una esfera/superficie se vea orgánica. */
export const wobble = (geo, amp = 0.05, freq = 2, seed = 1) => {
  const p = geo.attributes.position, n = new THREE.Vector3(), r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i);
    const d = Math.sin(n.x * freq + ph[0]) * Math.cos(n.y * freq + ph[1]) + Math.sin(n.z * freq * 1.3 + ph[2]);
    n.multiplyScalar(1 + amp * d * 0.5);
    p.setXYZ(i, n.x, n.y, n.z);
  }
  geo.computeVertexNormals();
  return geo;
};

/* ---------- luces ---------- */
export const lights = {registry: new Set(), shadowSize: 2048};
export const keyLight = (scene, {pos = [4, 8, 5], color = 0xffffff, intensity = 2.4, area = 8, far = 40, shadow = true, bias = -0.0004} = {}) => {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos);
  l.castShadow = shadow;
  l.shadow.mapSize.set(lights.shadowSize, lights.shadowSize);
  const c = l.shadow.camera;
  c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.near = 0.5; c.far = far;
  l.shadow.bias = bias; l.shadow.normalBias = 0.03;
  scene.add(l);
  lights.registry.add(l);
  return l;
};
export const ambient = (scene, sky = 0xb8c8ff, ground = 0x201840, k = 0.6) => {
  const l = new THREE.HemisphereLight(sky, ground, k);
  scene.add(l);
  return l;
};
export const pointLight = (scene, color, intensity, dist, pos) => {
  const l = new THREE.PointLight(color, intensity, dist, 2);
  l.position.set(...pos);
  scene.add(l);
  return l;
};

/* ---------- enjambres instanciados (partículas, ribosomas, átomos...) ---------- */
export class Swarm {
  constructor(count, geo, mat, parent) {
    this.count = count;
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(1, 1, 1); this.p = new THREE.Vector3();
    parent && parent.add(this.mesh);
  }
  set(i, x, y, z, s = 1) { this.p.set(x, y, z); this.s.setScalar(s); this.m.compose(this.p, this.q, this.s); this.mesh.setMatrixAt(i, this.m); }
  color(i, c) { this.mesh.setColorAt(i, c.isColor ? c : new THREE.Color(c)); }
  commit() { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}

/** Recorre un grupo cambiando la opacidad (clona materiales una vez para no pisar otros usos). */
export const setOpacity = (obj, a) => {
  obj.traverse((o) => {
    if (!o.isMesh && !o.isSprite && !o.isLine) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach((m) => {
      if (m.userData.baseOp === undefined) { m.userData.baseOp = m.opacity; m.userData.baseTr = m.transparent; m.userData.baseDw = m.depthWrite; }
      m.transparent = a < 0.999 || m.userData.baseTr;
      m.opacity = m.userData.baseOp * a;
      m.depthWrite = a > 0.98 ? m.userData.baseDw : false;
    });
  });
};
export const dispose = (obj) => {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => m.dispose && m.dispose());
  });
};
