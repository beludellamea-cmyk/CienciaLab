// Motor 3D: render, cámara con transiciones, entrada (mouse/táctil/teclado), etiquetas y calidad automática.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {store} from './store.js';
import {ease, clamp} from './util.js';
import {lights} from '../lib/gfx.js';

export const E = {
  THREE,
  renderer: null, camera: null, controls: null, canvas: null, env: null,
  mod: null, webgl: true, mode2d: false,
  w: 1, h: 1, dpr: 1, time: 0, dt: 0.016,
  tweens: [], labels: [], hooks: {afterRender: null, onFrame: null},
  fps: 60, quality: 'alta', flying: false,
  ray: new THREE.Raycaster(), ndc: new THREE.Vector2(),
};

const QUALITY = {
  alta: {dpr: 2, shadow: 2048},
  media: {dpr: 1.5, shadow: 1024},
  baja: {dpr: 1, shadow: 512},
};
const orderQ = ['alta', 'media', 'baja'];

export function initEngine(canvas) {
  E.canvas = canvas;
  try {
    const r = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false});
    if (!r.getContext()) throw new Error('sin contexto');
    E.renderer = r;
  } catch (err) {
    E.webgl = false;
    console.warn('WebGL no disponible:', err);
    return false;
  }
  const r = E.renderer;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.localClippingEnabled = true;
  r.setClearColor(0x07041c, 1);

  const pm = new THREE.PMREMGenerator(r);
  E.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();

  E.camera = new THREE.PerspectiveCamera(45, 1, 0.05, 300);
  E.camera.position.set(0, 3, 9);
  E.controls = new OrbitControls(E.camera, canvas);
  const c = E.controls;
  c.enableDamping = true; c.dampingFactor = 0.09; c.rotateSpeed = 0.7; c.zoomSpeed = 0.8;
  c.screenSpacePanning = true; c.enablePan = false;
  c.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
  c.listenToKeyEvents(window);
  c.keyPanSpeed = 14;

  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 120));
  resize();
  setQuality(store.settings.quality);
  bindInput();
  return true;
}

/* ---------- escena nueva con entorno ---------- */
export const newScene = (bg = 0x0a0620, fog = null) => {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  if (E.env) { s.environment = E.env; s.environmentIntensity = 0.55; }
  if (fog) s.fog = new THREE.Fog(bg, fog[0], fog[1]);
  return s;
};

/* ---------- tamaño y calidad ---------- */
export function resize() {
  const w = innerWidth, h = innerHeight;
  E.w = w; E.h = h;
  if (!E.renderer) return;
  E.dpr = Math.min(devicePixelRatio || 1, QUALITY[E.quality]?.dpr || 1.5);
  E.renderer.setPixelRatio(E.dpr);
  E.renderer.setSize(w, h, false);
  E.camera.aspect = w / h;
  E.camera.updateProjectionMatrix();
  applyInset();
}
/** Corre el centro de la imagen para que lo importante quede en la zona libre (no tapada por el panel). */
export function setInset(right = 0, bottom = 0) { E.inset = {right, bottom}; applyInset(); }
function applyInset() {
  const c = E.camera; if (!c) return;
  const {right = 0, bottom = 0} = E.inset || {};
  if (right > 1 || bottom > 1) c.setViewOffset(E.w, E.h, right / 2, bottom / 2, E.w, E.h);
  else c.clearViewOffset();
  c.updateProjectionMatrix();
}
export function setQuality(q) {
  const auto = q === 'auto';
  if (auto) q = E.autoQ || (/Mobi|Android|iPad|iPhone/.test(navigator.userAgent) ? 'media' : 'alta');
  E.quality = q; E.autoQ = auto ? q : null; E.isAuto = auto;
  lights.shadowSize = QUALITY[q].shadow;
  for (const l of lights.registry) {
    l.shadow.mapSize.set(lights.shadowSize, lights.shadowSize);
    if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
  }
  resize();
}
let lowT = 0;
const monitor = (dt) => {
  E.fps += (1 / Math.max(dt, 0.001) - E.fps) * 0.05;
  if (!E.isAuto || document.hidden) return;
  if (E.fps < 24) lowT += dt; else lowT = Math.max(0, lowT - dt);
  if (lowT > 3.5) {
    lowT = 0;
    const i = orderQ.indexOf(E.quality);
    if (i < orderQ.length - 1) { E.autoQ = orderQ[i + 1]; setQuality('auto'); }
  }
};

/* ---------- animación ---------- */
export const reduced = () => store.settings.reduced;
/** Interpola k de 0 a 1 en `dur` segundos. Devuelve una promesa con .stop(). */
export function tween(dur, fn, easing = ease.io, {force = false} = {}) {
  let t = {dur: reduced() && !force ? 0.001 : dur, e: 0, fn, easing, res: null, dead: false};
  const p = new Promise((res) => { t.res = res; });
  E.tweens.push(t);
  p.stop = () => { t.dead = true; t.res(false); };
  return p;
}
const stepTweens = (dt) => {
  for (let i = E.tweens.length - 1; i >= 0; i--) {
    const t = E.tweens[i];
    if (t.dead) { E.tweens.splice(i, 1); continue; }
    t.e += dt;
    const k = clamp(t.e / t.dur);
    t.fn(t.easing(k));
    if (k >= 1) { E.tweens.splice(i, 1); t.res(true); }
  }
};

/** Vuelo de cámara (transición cinematográfica). */
let flyTween = null;
export function fly(pos, target, dur = 1.4, {fov, easing = ease.io} = {}) {
  if (!E.camera) return Promise.resolve();
  if (flyTween) flyTween.stop();
  const p0 = E.camera.position.clone(), t0 = E.controls.target.clone(), f0 = E.camera.fov;
  const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target);
  const orb = E.controls.enabled;
  E.flying = true; E.controls.enabled = false;
  const tmp = new THREE.Vector3();
  flyTween = tween(dur, (k) => {
    E.camera.position.lerpVectors(p0, p1, k);
    // pequeño arco para que el movimiento no sea una recta fría
    tmp.lerpVectors(t0, t1, k);
    E.controls.target.copy(tmp);
    if (fov) { E.camera.fov = f0 + (fov - f0) * k; E.camera.updateProjectionMatrix(); }
    E.camera.lookAt(E.controls.target);
  }, easing);
  const mine = flyTween;
  return mine.then((ok) => { if (flyTween === mine) { flyTween = null; E.flying = false; E.controls.enabled = orb || E.mod?.cam?.orbit !== false; E.controls.update(); } return ok; });
}
export function setCamera(pos, target, fov = 45) {
  if (!E.camera) return;
  if (flyTween) { flyTween.stop(); flyTween = null; E.flying = false; }
  E.camera.position.set(...pos);
  E.controls.target.set(...target);
  E.camera.fov = fov; E.camera.updateProjectionMatrix();
  E.camera.lookAt(E.controls.target);
  E.controls.update();
}
export function applyCam(c = {}) {
  const k = E.controls;
  k.enabled = c.orbit !== false;
  k.enableRotate = c.rotate !== false; k.enableZoom = c.zoom !== false; k.enablePan = !!c.pan;
  k.minDistance = c.minD ?? 1; k.maxDistance = c.maxD ?? 60;
  k.minPolarAngle = c.minPolar ?? 0.05; k.maxPolarAngle = c.maxPolar ?? Math.PI - 0.05;
  k.minAzimuthAngle = c.minAz ?? -Infinity; k.maxAzimuthAngle = c.maxAz ?? Infinity;
  k.autoRotate = !!c.autoRotate && !reduced(); k.autoRotateSpeed = c.autoRotateSpeed ?? 0.8;
  E.camera.near = c.near ?? 0.05; E.camera.updateProjectionMatrix();
}

/* ---------- etiquetas HTML sobre objetos 3D ---------- */
const labelsEl = () => document.getElementById('labels');
export function addLabel(where, text, cls = '') {
  const el = document.createElement('div');
  el.className = 'lab3d ' + cls;
  el.textContent = text;
  labelsEl().append(el);
  const l = {el, where, vis: true, remove() { el.remove(); E.labels = E.labels.filter((x) => x !== l); }, set(t) { el.textContent = t; }};
  E.labels.push(l);
  return l;
}
export function clearLabels() { E.labels.forEach((l) => l.el.remove()); E.labels = []; }
const v3 = new THREE.Vector3();
const updateLabels = () => {
  for (const l of E.labels) {
    const w = typeof l.where === 'function' ? l.where() : l.where;
    if (!w || !l.vis) { l.el.style.display = 'none'; continue; }
    v3.copy(w.isObject3D ? w.getWorldPosition(v3) : w).project(E.camera);
    if (v3.z > 1 || v3.z < -1) { l.el.style.display = 'none'; continue; }
    l.el.style.display = '';
    l.el.style.left = ((v3.x * 0.5 + 0.5) * E.w).toFixed(1) + 'px';
    l.el.style.top = ((-v3.y * 0.5 + 0.5) * E.h).toFixed(1) + 'px';
  }
};
export const project = (p) => { v3.copy(p).project(E.camera); return {x: (v3.x * 0.5 + 0.5) * E.w, y: (-v3.y * 0.5 + 0.5) * E.h, z: v3.z}; };

/* ---------- entrada ---------- */
let down = null, captured = false;
const setRay = (ev) => {
  const r = E.canvas.getBoundingClientRect();
  E.ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  E.ray.setFromCamera(E.ndc, E.camera);
  return E.ray;
};
export const pick = (objs, recursive = true, ray = E.ray) => {
  const hits = ray.intersectObjects(Array.isArray(objs) ? objs : [objs], recursive);
  return hits.find((h) => h.object.visible !== false && h.object.layers.test(E.camera.layers)) || null;
};
/** Punto donde el rayo corta un plano horizontal y = h. */
export const rayPlaneY = (h, ray = E.ray) => {
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -h);
  const out = new THREE.Vector3();
  return ray.ray.intersectPlane(pl, out) ? out : null;
};
export const rayPlane = (normal, point, ray = E.ray) => {
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point);
  const out = new THREE.Vector3();
  return ray.ray.intersectPlane(pl, out) ? out : null;
};
function bindInput() {
  const cv = E.canvas;
  cv.addEventListener('pointerdown', (ev) => {
    if (E.mode2d || E.flying) return;
    const ray = setRay(ev);
    down = {x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId};
    captured = false;
    if (E.mod?.onDown && E.mod.onDown(ray, ev)) {
      captured = true;
      E.controls.enabled = false;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* nada */ }
    }
  }, {capture: true});
  cv.addEventListener('pointermove', (ev) => {
    if (E.mode2d) return;
    const ray = setRay(ev);
    if (captured) E.mod.onMove?.(ray, ev);
    else if (!ev.buttons || ev.pointerType === 'mouse') {
      const c = E.mod?.onHover ? E.mod.onHover(ray, ev) : false;
      cv.style.cursor = c ? 'pointer' : (E.controls.enabled && ev.buttons ? 'grabbing' : 'default');
    }
  });
  const up = (ev) => {
    if (!down || E.mode2d) { down = null; return; }
    const ray = setRay(ev);
    const wasCap = captured;
    if (captured) {
      E.mod.onUp?.(ray, ev);
      captured = false;
      E.controls.enabled = E.mod?.cam?.orbit !== false && !E.flying;
    }
    const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
    if (!wasCap && moved < 8 && performance.now() - down.t < 700) E.mod?.onClick?.(ray, ev);
    if (wasCap && moved < 8) E.mod?.onTap?.(ray, ev);
    down = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
}

/* ---------- módulo activo ---------- */
export function setActive(mod) {
  E.mod = mod;
}

/* ---------- bucle ---------- */
let last = performance.now();
export function startLoop() {
  const loop = (now) => {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000;
    last = now;
    dt = Math.min(dt, 0.05);
    if (document.hidden) return;
    E.dt = dt; E.time += dt;
    monitor(dt);
    stepTweens(dt);
    E.hooks.onFrame && E.hooks.onFrame(dt);
    const m = E.mod;
    if (E.renderer && !E.mode2d) E.controls.update();
    if (m) m.update?.(dt, E.time);
    if (!E.renderer || E.mode2d || !m || !m.scene) return;
    E.renderer.setScissorTest(false);
    E.renderer.setViewport(0, 0, E.w, E.h);
    E.renderer.render(m.scene, E.camera);
    updateLabels();
    E.hooks.afterRender && E.hooks.afterRender(E.renderer);
  };
  requestAnimationFrame(loop);
}
