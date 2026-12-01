// Laboratorio central: dos portales (ELECTROLAB y MICROVERSO). También es la escena de la introducción cinematográfica.
import * as THREE from 'three';
import {E, newScene, tween, fly, setCamera, pick} from '../core/engine.js';
import {box, cyl, sph, lathe, mesh, std, metal, emis, glass, gridTex, glowSprite, textSprite, keyLight, rbox, tube, V3, Swarm} from '../lib/gfx.js';
import {ease, rng} from '../core/util.js';

const PORTAL_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const PORTAL_FRAG = `uniform float t; uniform vec3 c1; uniform vec3 c2; uniform float hot; varying vec2 vUv;
void main(){
  vec2 p=vUv*2.0-1.0; float r=length(p); if(r>1.0) discard;
  float a=atan(p.y,p.x);
  float sw=sin(a*3.0+r*9.0-t*2.2)*0.5+0.5;
  float n=sin(r*16.0-t*3.2+sin(a*5.0+t)*1.5)*0.5+0.5;
  vec3 col=mix(c1,c2,clamp(sw*0.6+n*0.4,0.0,1.0));
  float edge=smoothstep(1.0,0.78,r);
  float core=0.35+smoothstep(0.0,1.0,r)*0.9+hot*0.5;
  gl_FragColor=vec4(col*core,edge*0.95);
}`;

function portal(kind, c1, c2) {
  const g = new THREE.Group();
  const frameMat = metal(0x2a2f55, 0.25);
  const ring = mesh(new THREE.TorusGeometry(2.2, 0.2, 24, 96), frameMat, g, {pos: [0, 2.4, 0]});
  const inner = mesh(new THREE.TorusGeometry(2.04, 0.06, 16, 96), emis(c1, 2.4), g, {pos: [0, 2.4, 0.02], cast: false});
  const mat = new THREE.ShaderMaterial({vertexShader: PORTAL_VERT, fragmentShader: PORTAL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: {t: {value: 0}, c1: {value: new THREE.Color(c1)}, c2: {value: new THREE.Color(c2)}, hot: {value: 0}}});
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 4.1), mat); disk.position.set(0, 2.4, 0); g.add(disk);
  // pedestal y soportes
  cyl(2.7, 3.0, 0.35, metal(0x20244a, 0.35), g, {pos: [0, 0.18, 0]});
  cyl(2.45, 2.45, 0.06, emis(c1, 1.6), g, {pos: [0, 0.38, 0], cast: false});
  for (const s of [-1, 1]) box(0.5, 2.0, 0.5, metal(0x2a2f55, 0.3), g, {pos: [s * 2.55, 1.35, -0.1]});
  const glow = glowSprite(c1, 8.5, 0.5); glow.position.set(0, 2.4, 0.2); g.add(glow);
  const light = new THREE.PointLight(c1, 60, 14, 2); light.position.set(0, 2.4, 1.5); g.add(light);
  // partículas girando
  const sw = new Swarm(90, new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({color: c2, toneMapped: false}), g);
  const r = rng(kind === 'e' ? 3 : 9);
  const seeds = Array.from({length: 90}, () => ({a: r() * 6.28, rad: 1.2 + r() * 1.2, sp: 0.3 + r() * 0.9, z: (r() - 0.5) * 0.6, y: r()}));
  const label = textSprite(kind === 'e' ? 'ELECTROLAB' : 'MICROVERSO', {color: '#fff', bg: kind === 'e' ? '#b36d00dd' : '#0b8f66dd', size: 0.62});
  label.position.set(0, 5.35, 0.2); g.add(label);
  return {
    group: g, disk, mat, light, glow, ring, inner, hit: [disk, ring],
    update(t, hov) {
      mat.uniforms.t.value = t;
      mat.uniforms.hot.value += ((hov ? 1 : 0) - mat.uniforms.hot.value) * 0.12;
      glow.material.opacity = 0.4 + mat.uniforms.hot.value * 0.35 + Math.sin(t * 2) * 0.05;
      light.intensity = 45 + mat.uniforms.hot.value * 55;
      seeds.forEach((s, i) => { const a = s.a + t * s.sp; sw.set(i, Math.cos(a) * s.rad * 1.05, 2.4 + Math.sin(a) * s.rad * 1.05, s.z + Math.sin(t * 2 + i) * 0.1, 0.6 + s.y); });
      sw.commit();
    },
  };
}

export function createHub() {
  const scene = newScene(0x090620, [18, 60]);
  scene.environmentIntensity = 0.35;
  const mod = {
    title: 'CIENCIALAB 3D', scene, cam: {pos: [0, 2.7, 10.5], target: [0, 2.4, -2], orbit: true, minD: 7, maxD: 14, minPolar: 1.15, maxPolar: 1.65, minAz: -0.7, maxAz: 0.7, pan: false},
    consigna: '',
  };
  // piso brillante con rejilla
  const gt = gridTex('#120d33', '#3b2f94', 10); gt.repeat.set(5, 5);
  const floor = mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, {map: gt, roughness: 0.28, metalness: 0.55, envMapIntensity: 1.2}), scene, {rot: [-Math.PI / 2, 0, 0], cast: false});
  // paredes y techo
  const wallMat = std(0x161040, {roughness: 0.6, metalness: 0.3});
  box(40, 14, 0.6, wallMat, scene, {pos: [0, 7, -9]});
  box(0.6, 14, 30, wallMat, scene, {pos: [-17, 7, 0]});
  box(0.6, 14, 30, wallMat, scene, {pos: [17, 7, 0]});
  box(40, 0.6, 30, std(0x0d0a28, {roughness: 0.8}), scene, {pos: [0, 10, 0], cast: false});
  // paneles luminosos en la pared del fondo
  for (let i = -5; i <= 5; i++) {
    box(2.6, 4.2, 0.1, emis(i % 2 ? 0x1c2f7a : 0x3a1b6e, 0.9), scene, {pos: [i * 3.2, 6, -8.6], cast: false});
  }
  for (const x of [-12, 12]) box(0.15, 0.15, 24, emis(0x7fd8ff, 1.5), scene, {pos: [x, 9.6, 0], cast: false});
  // portales
  const pe = portal('e', 0xffb020, 0x35c8ff);
  pe.group.position.set(-5.2, 0, -4.2); pe.group.rotation.y = 0.32; scene.add(pe.group);
  const pm = portal('m', 0x3df2b0, 0xff5cc8);
  pm.group.position.set(5.2, 0, -4.2); pm.group.rotation.y = -0.32; scene.add(pm.group);
  // mesa holográfica central
  const table = new THREE.Group(); table.position.set(0, 0, 1.2); scene.add(table);
  cyl(1.1, 1.4, 0.9, metal(0x252a58, 0.3), table, {pos: [0, 0.45, 0]});
  cyl(1.25, 1.25, 0.08, emis(0x7f6bff, 1.8), table, {pos: [0, 0.93, 0], cast: false});
  const holo = new THREE.Group(); holo.position.set(0, 1.9, 0); table.add(holo);
  const hm = new THREE.MeshBasicMaterial({color: 0x9fe8ff, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false});
  const core = mesh(new THREE.IcosahedronGeometry(0.5, 1), hm, holo, {cast: false});
  const ringsH = [0, 1, 2].map((i) => { const r = mesh(new THREE.TorusGeometry(0.8 + i * 0.12, 0.012, 8, 80), new THREE.MeshBasicMaterial({color: [0xffb020, 0x3df2b0, 0xff5cc8][i], toneMapped: false}), holo, {cast: false}); r.rotation.set(i * 1.1, i * 0.7, 0); return r; });
  const beam = glowSprite(0x9fe8ff, 3.2, 0.5); beam.position.y = 1.1; table.add(beam);
  // mesas laterales con vidriería
  const flask = (parent, x, z, col) => {
    const g = new THREE.Group(); g.position.set(x, 0.95, z); parent.add(g);
    lathe([[0.001, 0], [0.16, 0], [0.2, 0.05], [0.07, 0.3], [0.07, 0.45], [0.09, 0.47], [0.07, 0.49], [0.001, 0.49]], glass(0xcfeaff, 0.28), g, {cast: false});
    lathe([[0.001, 0.01], [0.15, 0.01], [0.18, 0.05], [0.12, 0.15], [0.001, 0.15]], emis(col, 0.9, {transparent: true, opacity: 0.85}), g, {cast: false});
  };
  for (const s of [-1, 1]) {
    const t = new THREE.Group(); t.position.set(s * 11, 0, -1); scene.add(t);
    box(4.2, 0.12, 1.6, std(0x2b2f63, {roughness: 0.4, metalness: 0.4}), t, {pos: [0, 0.9, 0]});
    for (const dx of [-1.9, 1.9]) for (const dz of [-0.65, 0.65]) cyl(0.07, 0.07, 0.9, metal(0x8890c8), t, {pos: [dx, 0.45, dz]});
    [[-1.4, 0xffb020], [-0.6, 0x3df2b0], [0.2, 0xff5cc8], [1.1, 0x35c8ff]].forEach(([x, c]) => flask(t, x, 0.1, c));
  }
  // luz
  const key = keyLight(scene, {pos: [3, 9, 6], intensity: 1.8, area: 14, far: 40, color: 0xcfd6ff});
  const fill = new THREE.HemisphereLight(0x6f78ff, 0x180a40, 0.7); scene.add(fill);
  let hover = null;

  mod.onHover = (ray) => { hover = pick([pe.group, pm.group], true, ray) ? (pick([pe.group], true, ray) ? 'e' : 'm') : null; return !!hover; };
  mod.onClick = (ray) => {
    const e = pick([pe.group], true, ray), m = pick([pm.group], true, ray);
    if (e && (!m || e.distance < m.distance)) mod.onPortal?.('electro');
    else if (m) mod.onPortal?.('micro');
  };
  mod.update = (dt, t) => {
    pe.update(t, hover === 'e'); pm.update(t, hover === 'm');
    holo.rotation.y += dt * 0.5; core.rotation.x += dt * 0.7;
    ringsH.forEach((r, i) => { r.rotation.z += dt * (0.5 + i * 0.3); });
    beam.material.opacity = 0.35 + Math.sin(t * 2) * 0.08;
  };
  /** Vuelo de entrada a un portal. */
  mod.enterPortal = (which) => {
    const p = which === 'electro' ? pe : pm;
    const wp = new THREE.Vector3(); p.group.localToWorld(wp.set(0, 2.4, 0));
    return fly([wp.x * 0.5, wp.y, wp.z + 3.2], [wp.x, wp.y, wp.z], 1.25, {fov: 70, easing: ease.tIn});
  };
  /** Introducción cinematográfica: cámara viene de lejos, atraviesa un pasillo oscuro y llega al laboratorio. */
  mod.intro = async () => {
    key.intensity = 0; fill.intensity = 0; scene.environmentIntensity = 0;
    setCamera([0, 2.2, 38], [0, 2.4, -2], 40);
    const a = tween(2.2, (k) => { key.intensity = 1.8 * k; fill.intensity = 0.7 * k; scene.environmentIntensity = 0.35 * k; }, ease.io);
    await fly([0, 3.4, 20], [0, 2.4, -2], 2.6, {fov: 45, easing: ease.tIn});
    await Promise.all([a, fly([-2.2, 3.0, 13.5], [0, 2.4, -2], 2.4, {easing: ease.io})]);
    await fly(mod.cam.pos, mod.cam.target, 2.0, {easing: ease.io});
  };
  mod.enter = () => { key.intensity = 1.8; fill.intensity = 0.7; scene.environmentIntensity = 0.35; };
  return mod;
}
