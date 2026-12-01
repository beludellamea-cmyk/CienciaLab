// NOVA: personaje guía 3D. Vive en un recuadro de la pantalla, habla (voz + subtítulos) y reacciona.
import * as THREE from 'three';
import {E} from './engine.js';
import {speech} from './speech.js';
import {store} from './store.js';
import {glowSprite, lathe, sph, mesh, std, emis, cyl} from '../lib/gfx.js';

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
cam.position.set(0, -0.15, 7.4);
cam.lookAt(0, -0.15, 0);
scene.add(new THREE.HemisphereLight(0xdde8ff, 0x2a1a60, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(2.5, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x6fdcff, 2.2); rim.position.set(-4, 2, -3); scene.add(rim);
const fill = new THREE.PointLight(0xff9ad5, 12, 12, 2); fill.position.set(-3, -1, 3); scene.add(fill);

const root = new THREE.Group();
scene.add(root);
const accent = new THREE.Color('#35e8d8');
const accentMat = emis(accent, 2.2);
const white = new THREE.MeshPhysicalMaterial({color: 0xf4f6ff, roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12});
const dark = new THREE.MeshPhysicalMaterial({color: 0x0b0724, roughness: 0.08, metalness: 0.6, clearcoat: 1});
const eyeMat = emis(0x7ff8ff, 2.8);
const gray = std(0x8a93c8, {roughness: 0.35, metalness: 0.5});

// cuerpo en forma de huevo
const body = lathe([[0.001, -0.85], [0.28, -0.8], [0.52, -0.55], [0.62, -0.15], [0.55, 0.3], [0.32, 0.62], [0.001, 0.7]], white, root, {pos: [0, -0.95, 0], cast: false}, 48);
// cabeza
const head = new THREE.Group(); head.position.set(0, 0.35, 0); root.add(head);
const skull = sph(0.78, white, head, {cast: false}, 48);
skull.scale.set(1, 0.9, 0.95);
const visor = sph(0.7, dark, head, {pos: [0, 0.02, 0.2], cast: false}, 48);
visor.scale.set(0.97, 0.66, 0.62);
const eyes = [];
for (const x of [-0.25, 0.25]) {
  const e = mesh(new THREE.CapsuleGeometry(0.07, 0.12, 6, 12), eyeMat, head, {pos: [x, 0.1, 0.72], cast: false});
  e.scale.z = 0.4; eyes.push(e);
}
// boca: ecualizador
const bars = [];
for (let i = 0; i < 5; i++) {
  const b = mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), eyeMat, head, {pos: [(i - 2) * 0.12, -0.16, 0.7 - Math.abs(i - 2) * 0.03], cast: false});
  bars.push(b);
}
// orejas y antena
for (const x of [-0.8, 0.8]) { const o = cyl(0.17, 0.17, 0.12, accentMat, head, {pos: [x, 0, 0], rot: [0, 0, Math.PI / 2], cast: false}, 32); }
cyl(0.025, 0.025, 0.4, gray, head, {pos: [0, 0.9, 0], cast: false}, 12);
const bulb = sph(0.1, accentMat, head, {pos: [0, 1.12, 0], cast: false}, 20);
const bulbGlow = glowSprite(0x35e8d8, 0.9, 0.9); bulbGlow.position.copy(bulb.position); head.add(bulbGlow);
// brazos flotantes
const arms = [];
for (const s of [-1, 1]) {
  const a = new THREE.Group(); a.position.set(0.82 * s, -0.55, 0.05); root.add(a);
  mesh(new THREE.CapsuleGeometry(0.1, 0.34, 8, 16), white, a, {pos: [0.1 * s, -0.12, 0], rot: [0, 0, 0.45 * s], cast: false});
  sph(0.12, accentMat, a, {pos: [0.2 * s, -0.3, 0], cast: false}, 16);
  arms.push(a);
}
// anillo de levitación
const ring = mesh(new THREE.TorusGeometry(0.62, 0.045, 12, 48), accentMat, root, {pos: [0, -1.55, 0], rot: [Math.PI / 2, 0, 0], cast: false});
const ringGlow = glowSprite(0x35e8d8, 2.2, 0.55); ringGlow.position.set(0, -1.55, 0); root.add(ringGlow);

let talk = 0, talking = false, blinkT = 2, wave = 0, mood = 0;
const look = new THREE.Vector2();
addEventListener('pointermove', (e) => { look.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)); });

const sub = () => document.getElementById('sub');
const subText = () => document.getElementById('subText');
let subTimer = 0;
let last = {text: '', id: null};

export const nova = {
  setAccent(hex) {
    accent.set(hex);
    accentMat.emissive.set(hex);
    bulbGlow.material.color.set(hex); ringGlow.material.color.set(hex);
  },
  /** Dice una frase breve. Muestra subtítulos y (si está activada) lee en voz alta. */
  say(text, {id = null, hold = 0} = {}) {
    last = {text, id};
    clearTimeout(subTimer);
    const s = sub(), st = subText();
    if (store.settings.subs) { st.textContent = text; s.classList.add('on'); }
    talking = true;
    const est = speech.say(text, () => { talking = false; });
    if (!hold) subTimer = setTimeout(() => s.classList.remove('on'), Math.max(6000, est * 1000 + 3500));
    wave = 1.2;
    return est;
  },
  repeat() { if (last.text) this.say(last.text, {id: last.id}); },
  shush() { speech.stop(); talking = false; sub().classList.remove('on'); },
  cheer() { mood = 1.5; wave = 2; },
  get last() { return last; },
  render(renderer) {
    const slot = document.getElementById('novaSlot');
    if (!slot || E.mode2d) return;
    const r = slot.getBoundingClientRect();
    if (r.width < 10) return;
    const dt = E.dt, t = E.time;
    // animación
    root.position.y = Math.sin(t * 1.9) * 0.07;
    ring.rotation.z += dt * 1.5;
    head.rotation.y += ((look.x * 0.5) - head.rotation.y) * 0.08;
    head.rotation.x += ((-look.y * 0.25) - head.rotation.x) * 0.08;
    root.rotation.y = Math.sin(t * 0.6) * 0.12;
    blinkT -= dt;
    const bl = blinkT < 0.12 && blinkT > 0 ? 0.1 : 1;
    if (blinkT < 0) blinkT = 2.5 + Math.random() * 3;
    mood = Math.max(0, mood - dt);
    eyes.forEach((e) => { e.scale.y += (bl * (1 + mood * 0.25) - e.scale.y) * 0.5; });
    talk += ((talking ? 1 : 0) - talk) * 0.2;
    bars.forEach((b, i) => { b.scale.y = 1 + talk * (2 + Math.sin(t * 17 + i * 1.9) * 2 + Math.sin(t * 9 + i) * 1.2); });
    wave = Math.max(0, wave - dt);
    arms[1].rotation.z = -Math.sin(t * 2.2) * 0.1 - (wave > 0 ? 1.1 + Math.sin(t * 12) * 0.35 : 0);
    arms[0].rotation.z = Math.sin(t * 2.0) * 0.1;
    bulbGlow.material.opacity = 0.7 + Math.sin(t * 4) * 0.2 + (talking ? 0.2 : 0);
    // dibujo en el recuadro
    const dpr = E.dpr;
    const x = r.left, y = E.h - r.bottom, w = r.width, hh = r.height;
    renderer.setScissorTest(true);
    renderer.setViewport(x, y, w, hh);
    renderer.setScissor(x, y, w, hh);
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    cam.aspect = w / hh; cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    renderer.autoClear = ac;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, E.w, E.h);
  },
};
