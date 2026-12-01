import {E, initEngine, startLoop, applyCam, setCamera, fly, setActive, tween, reduced, resize, clearLabels} from './core/engine.js';
import {UI} from './core/ui.js';
import {nova} from './core/nova.js';
import {store} from './core/store.js';
import {sfx} from './core/sfx.js';
import {speech} from './core/speech.js';
import {hideFoto} from './core/photos.js';
import {$, wait, h} from './core/util.js';
import {dispose} from './lib/gfx.js';
import {createHub} from './scenes/hub.js';
import {createWorld} from './scenes/world.js';
import {ACTIVITIES, WORLD_INFO} from './registry.js';

const state = {cur: null, curId: null, entry: null, hubMod: null, busy: false, tabs: {electro: 'aprender', micro: 'aprender'}};
const veil = $('#veil');

const accent = {hub: '#35e8d8', electro: '#ffb020', micro: '#3df2b0'};
function leave() {
  const m = state.cur;
  if (!m) return;
  try { m.exit?.(); } catch (e) { console.error(e); }
  nova.shush(); sfx.stopTone();
  UI.hidePanel(); UI.menu(null); hideFoto(); UI.show2D(null);
  $('#ocular').hidden = true; $('#ocular').replaceChildren();
  clearLabels();
  if (m !== state.hubMod && m.scene) dispose(m.scene);
}

async function open(id, opts = {}) {
  if (state.busy) return;
  state.busy = true;
  try {
    const first = !state.cur;
    if (!first && !opts.noVeil && !reduced()) { veil.classList.add('on'); await wait(360); }
    leave();
    let mod, entry = null, world = null, crumb = '';
    if (id === 'hub') {
      mod = state.hubMod; world = null; crumb = 'CIENCIALAB 3D';
    } else if (id === 'electro' || id === 'micro') {
      world = id; crumb = WORLD_INFO[id].name;
      const list = ACTIVITIES.filter((a) => a.world === id);
      mod = createWorld(id, list, {tab: state.tabs[id], setTab: (t) => { state.tabs[id] = t; }, open: (aid) => open(aid)});
    } else {
      entry = ACTIVITIES.find((a) => a.id === id);
      if (!entry) throw new Error('Actividad desconocida: ' + id);
      world = entry.world;
      mod = entry.make(opts);
      mod.id = id;
      crumb = `${WORLD_INFO[world].name} › ${entry.title}`;
      if (entry.focus) mod.focusReto?.(entry.focus);
    }
    state.cur = mod; state.curId = id; state.entry = entry;
    setActive(mod);
    UI.setWorld(world); UI.setCrumb(crumb);
    nova.setAccent(accent[world || 'hub']);
    $('#btnBack').hidden = id === 'hub';
    $('#btnHome').hidden = id === 'hub';
    if (E.renderer) {
      applyCam(mod.cam || {});
      const c = mod.cam || {};
      if (c.from) setCamera(c.from, c.target, c.fov || 45);
      else setCamera(c.pos || [0, 3, 9], c.target || [0, 1, 0], c.fov || 45);
    }
    mod.onPortal = (w) => goWorld(w);
    mod.enter?.();
    if (mod.buildMenu) UI.menu(mod.buildMenu());
    else if (id === 'hub') UI.menu(hubMenu());
    UI.showPanel(mod);
    UI.show2D(mod);
    veil.classList.remove('on');
    if (E.renderer && mod.cam?.from && !mod.noIntroFly) fly(mod.cam.pos, mod.cam.target, 1.5);
    const line = mod.nova;
    if (line) setTimeout(() => nova.say(line, {id}), reduced() ? 100 : 900);
    else if (id === 'electro') setTimeout(() => nova.say('BIENVENIDO A ELECTROLAB. ELEGÍ APRENDER, EXPERIMENTAR O DESAFÍOS.'), 700);
    else if (id === 'micro') setTimeout(() => nova.say('BIENVENIDO AL MICROVERSO. ¡VAMOS A EXPLORAR LA CÉLULA!'), 700);
  } catch (e) {
    console.error(e);
    veil.classList.remove('on');
  } finally {
    state.busy = false;
  }
}

async function goWorld(w) {
  if (state.busy || !E.renderer || reduced() || E.mode2d) return open(w);
  const hub = state.hubMod;
  sfx.whoosh();
  nova.say(w === 'electro' ? '¡ENTRAMOS A ELECTROLAB!' : '¡ENTRAMOS AL MICROVERSO!');
  await hub.enterPortal(w);
  return open(w, {noVeil: false});
}

function back() {
  if (state.busy) return;
  const e = state.entry;
  if (e) open(e.world);
  else if (state.curId === 'electro' || state.curId === 'micro') open('hub');
}
function home() { if (!state.busy && state.curId !== 'hub') open('hub'); }

function hubMenu() {
  return h('div', {class: 'hubmenu'},
    h('button', {class: 'btn portalbtn e', type: 'button', onClick: () => { sfx.unlock(); goWorld('electro'); }}, h('b', {}, 'ELECTROLAB'), h('small', {}, 'EL MUNDO DE LA ENERGÍA')),
    h('button', {class: 'btn portalbtn m', type: 'button', onClick: () => { sfx.unlock(); goWorld('micro'); }}, h('b', {}, 'MICROVERSO'), h('small', {}, 'EL MUNDO DE LAS CÉLULAS')));
}

function toggle2d(force) {
  const want = typeof force === 'boolean' ? force : !E.mode2d;
  if (!want && !E.renderer) { UI.toast('ESTE DISPOSITIVO NO PUEDE MOSTRAR 3D', '!'); return; }
  E.mode2d = want;
  store.settings.mode2d = want; store.save();
  document.body.classList.toggle('mode2d', want);
  UI.applySettings();
  UI.show2D(state.cur);
  if (!want) resize();
}

/* ---------- inicio: portada, introducción cinematográfica ---------- */
async function startIntro(skip = false) {
  sfx.unlock();
  const hub = state.hubMod;
  UI.menu(null);
  const tc = $('#titlecard'), sk = $('#skipIntro');
  let skipped = false;
  const finish = () => {
    tc.hidden = true; sk.hidden = true;
    UI.menu(hubMenu());
    nova.say('¡HOLA! SOY NOVA. ELEGÍ UN PORTAL PARA EMPEZAR.');
    store.setSeen('intro');
  };
  if (skip || reduced() || !E.renderer) {
    setCamera(hub.cam.pos, hub.cam.target);
    hub.enter();
    return finish();
  }
  tc.hidden = false; sk.hidden = false;
  tc.replaceChildren(h('div', {}, h('h2', {}, 'CIENCIALAB 3D'), h('p', {}, 'EXPLORÁ · EXPERIMENTÁ · DESCUBRÍ')));
  sk.onclick = () => { skipped = true; E.tweens.splice(0); setCamera(hub.cam.pos, hub.cam.target); hub.enter(); finish(); };
  sfx.whoosh();
  await hub.intro();
  if (!skipped) finish();
}

function coverScreen() {
  const go = (skip) => () => startIntro(skip);
  UI.menu(h('div', {style: {display: 'grid', placeItems: 'center', height: '100%', pointerEvents: 'none'}},
    h('div', {style: {textAlign: 'center', pointerEvents: 'auto', background: '#07041ccc', border: '4px solid var(--acc)', borderRadius: '26px', padding: 'clamp(16px,4vw,36px)', maxWidth: '92vw', boxShadow: '0 8px 0 #07041c'}},
      h('div', {style: {font: '400 clamp(2rem,8vw,4.6rem)/1 var(--head)', color: '#fff', textShadow: '0 5px 0 #4d1d8f'}}, 'CIENCIALAB 3D'),
      h('div', {style: {font: '800 clamp(.9rem,2.6vw,1.4rem) var(--body)', letterSpacing: '.28em', color: 'var(--acc3)', margin: '.6rem 0 1.2rem'}}, 'EXPLORÁ · EXPERIMENTÁ · DESCUBRÍ'),
      h('div', {class: 'row', style: {justifyContent: 'center'}},
        h('button', {class: 'btn primary big', id: 'btnStart', type: 'button', onClick: go(false)}, 'COMENZAR'),
        h('button', {class: 'btn big', type: 'button', onClick: go(true)}, 'ENTRAR DIRECTO')),
      h('p', {style: {margin: '1rem 0 0', fontSize: '.9rem', textTransform: 'uppercase'}}, E.renderer ? 'PODÉS USAR MOUSE, TECLADO O PANTALLA TÁCTIL' : 'ESTE DISPOSITIVO USARÁ LA VISTA 2D ACCESIBLE'))));
}

function boot() {
  const ok = initEngine($('#gl'));
  UI.init({home, back, toggle2d});
  state.hubMod = createHub();
  E.hooks.onFrame = (dt) => UI.tick(dt);
  E.hooks.afterRender = (r) => nova.render(r);
  if (!ok) { E.mode2d = true; document.body.classList.add('mode2d'); UI.applySettings(); }
  else if (store.settings.mode2d) { E.mode2d = true; document.body.classList.add('mode2d'); UI.applySettings(); }
  startLoop();
  state.cur = state.hubMod; state.curId = 'hub';
  setActive(state.hubMod);
  if (E.renderer) { applyCam(state.hubMod.cam); setCamera([0, 2.6, 30], state.hubMod.cam.target, 45); }
  state.hubMod.onPortal = (w) => goWorld(w);
  $('#btnBack').hidden = true; $('#btnHome').hidden = true;
  UI.setCrumb('CIENCIALAB 3D');
  coverScreen();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  addEventListener('pointerdown', () => sfx.unlock(), {once: true});
  window.__CL = {E, UI, nova, store, state, open, goWorld, back, home, toggle2d, startIntro, ACTIVITIES, speech};
}
boot();
