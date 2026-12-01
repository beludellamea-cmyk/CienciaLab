// Interfaz HTML: panel de controles, retos, pistas, avisos, ajustes y vista 2D accesible.
import {h, $, fmt} from './util.js';
import {store} from './store.js';
import {sfx} from './sfx.js';
import {nova} from './nova.js';
import {speech} from './speech.js';
import {E, setQuality, setInset} from './engine.js';

const insts = []; // instancias activas de controles (panel + vista 2D)

/* ---------- constructor de controles ---------- */
export function buildControls(container, specs) {
  const map = new Map();
  const live = [];
  const addCtl = (s, parent) => {
    let el;
    switch (s.k) {
      case 'group': el = h('div', {class: 'grp'}, s.label); break;
      case 'slider': {
        const id = 'c_' + Math.random().toString(36).slice(2, 8);
        const val = h('span', {class: 'val'});
        const input = h('input', {type: 'range', id, min: s.min, max: s.max, step: s.step ?? 'any', value: s.value, 'aria-label': s.label});
        const show = (v) => { val.textContent = s.fmt ? s.fmt(+v) : fmt(+v, s.dec ?? 0) + (s.unit ? ' ' + s.unit : ''); };
        show(s.value);
        input.addEventListener('input', () => { show(input.value); s.onInput && s.onInput(+input.value); });
        input.addEventListener('change', () => { s.onChange && s.onChange(+input.value); });
        el = h('div', {class: 'ctl'}, h('label', {for: id}, h('span', {}, s.label), val), input);
        map.set(s.id, {set: (v) => { input.value = v; show(v); }, get: () => +input.value, el: input});
        break;
      }
      case 'seg': {
        const btns = [];
        const sel = (v) => btns.forEach((b) => { const on = b.dataset.v === String(v); b.setAttribute('aria-pressed', on); b.classList.toggle('sel', on); });
        s.options.forEach((o) => {
          const b = h('button', {class: 'btn', type: 'button', 'data-v': o.v, 'aria-pressed': 'false', onClick: () => { sel(o.v); sfx.click(); s.onChange && s.onChange(o.v); }}, o.label);
          btns.push(b);
        });
        sel(s.value);
        el = h('div', {class: 'ctl'}, s.label && h('div', {class: 'lab'}, s.label), h('div', {class: 'seg', role: 'group', 'aria-label': s.label || ''}, btns));
        map.set(s.id, {set: sel, el});
        break;
      }
      case 'toggle': {
        const b = h('button', {class: 'btn', type: 'button', 'aria-pressed': String(!!s.value), style: {width: '100%'}, onClick: () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); sfx.click(); s.onChange && s.onChange(v); }}, s.label);
        el = h('div', {class: 'ctl'}, b);
        map.set(s.id, {set: (v) => b.setAttribute('aria-pressed', !!v), el: b});
        break;
      }
      case 'btn': {
        const b = h('button', {class: 'btn' + (s.primary ? ' primary' : ''), type: 'button', style: {width: '100%'}, onClick: () => { sfx.click(); s.onClick && s.onClick(); }}, s.label);
        if (s.disabled) b.disabled = true;
        el = h('div', {class: 'ctl'}, b);
        map.set(s.id || s.label, {set: (v) => { b.textContent = v; }, el: b, btn: b});
        break;
      }
      case 'row': {
        el = h('div', {class: 'ctl row'});
        s.items.forEach((it) => {
          const b = h('button', {class: 'btn' + (it.primary ? ' primary' : ''), type: 'button', onClick: () => { sfx.click(); it.onClick && it.onClick(); }}, it.label);
          el.append(b);
          if (it.id) map.set(it.id, {set: (v) => { b.textContent = v; }, el: b, btn: b});
        });
        break;
      }
      case 'select': {
        const id = 'c_' + Math.random().toString(36).slice(2, 8);
        const sl = h('select', {id}, s.options.map((o) => h('option', {value: o.v}, o.label)));
        sl.value = s.value ?? s.options[0]?.v;
        sl.addEventListener('change', () => s.onChange && s.onChange(sl.value));
        el = h('div', {class: 'ctl'}, h('label', {for: id}, h('span', {}, s.label)), sl);
        map.set(s.id, {set: (v) => { sl.value = v; }, el: sl, replace: (opts) => { sl.replaceChildren(...opts.map((o) => h('option', {value: o.v}, o.label))); }});
        break;
      }
      case 'meter': {
        const bar = h('i'); const tx = h('div', {class: 'mtxt'});
        el = h('div', {class: 'ctl'}, h('div', {class: 'lab'}, h('span', {}, s.label)), h('div', {class: 'meter', role: 'meter', 'aria-label': s.label, 'aria-valuemin': 0, 'aria-valuemax': 100}, bar), tx);
        live.push(() => { const r = s.get(); const v = Math.max(0, Math.min(1, r.v)); bar.style.width = (v * 100).toFixed(0) + '%'; if (r.color) bar.style.setProperty('--c', r.color); tx.textContent = r.text || ''; el.querySelector('.meter').setAttribute('aria-valuenow', Math.round(v * 100)); });
        break;
      }
      case 'text': {
        const tx = h('div', {class: 'tx'});
        el = h('div', {class: 'ctl text'}, s.label && h('div', {class: 'lab'}, s.label), tx);
        live.push(() => { const t = s.get(); if (tx.textContent !== t) tx.textContent = t; });
        break;
      }
      case 'node': el = s.el; break;
      default: return;
    }
    parent.append(el);
  };
  const render = () => { container.replaceChildren(); map.clear(); live.length = 0; specs.forEach((s) => addCtl(s, container)); live.forEach((f) => f()); };
  render();
  const inst = {
    update() { live.forEach((f) => f()); },
    set(id, v) { map.get(id)?.set(v); },
    get(id) { return map.get(id)?.get?.(); },
    el(id) { return map.get(id)?.el; },
    destroy() { const i = insts.indexOf(inst); if (i >= 0) insts.splice(i, 1); },
  };
  insts.push(inst);
  return inst;
}

/* ---------- UI global ---------- */
let panelInst = null, view2dInst = null, curMod = null, hintLevel = 0, handlers = {};
let tickT = 0, svgLast = '';

export const UI = {
  init(hs) {
    handlers = hs;
    $('#btnHome').onclick = () => { sfx.click(); hs.home(); };
    $('#btnBack').onclick = () => { sfx.click(); hs.back(); };
    $('#btn2d').onclick = () => { sfx.click(); hs.toggle2d(); };
    $('#btnVoice').onclick = () => { sfx.click(); store.settings.voice = !store.settings.voice; store.save(); if (!store.settings.voice) speech.stop(); UI.applySettings(); };
    $('#btnSettings').onclick = () => { sfx.click(); UI.openSettings(); };
    $('#novaBtn').onclick = () => { sfx.unlock(); nova.repeat(); };
    $('#panelToggle').onclick = () => { const p = $('#panel'); p.classList.toggle('closed'); $('#panelToggle').setAttribute('aria-expanded', !p.classList.contains('closed')); UI.fitInset(); };
    addEventListener('resize', () => setTimeout(() => UI.fitInset(), 60));
    document.addEventListener('keydown', (e) => {
      if (e.target.matches?.('input[type=text],textarea,select')) return;
      if (e.key === 'Escape' && !$('#settings').open) { hs.back(); }
      if ((e.key === 'h' || e.key === 'H') && curMod) UI.hint();
      if ((e.key === 'v' || e.key === 'V')) nova.repeat();
    });
    UI.applySettings();
    UI.buildSettings();
  },
  applySettings() {
    const s = store.settings, b = document.body;
    b.classList.toggle('hc', s.hc); b.classList.toggle('big', s.big);
    b.classList.toggle('reduced', s.reduced); b.classList.toggle('nosubs', !s.subs);
    b.classList.toggle('motion-ok', !s.reduced);
    $('#btnVoice').setAttribute('aria-pressed', s.voice);
    $('#btn2d').setAttribute('aria-pressed', E.mode2d);
    if (E.renderer && E.controls) E.controls.autoRotate = E.controls.autoRotate && !s.reduced;
  },
  setCrumb(t) { $('#crumb').textContent = t; document.title = t + ' | CIENCIALAB 3D'; },
  setWorld(w) { if (w) document.body.dataset.world = w; else delete document.body.dataset.world; },
  menu(el) { const m = $('#menu'); m.replaceChildren(); if (el) m.append(el); document.body.classList.toggle('has-menu', !!el); },
  toast(text, icon = '★') {
    const t = h('div', {class: 'toast'}, h('b', {}, icon), text);
    $('#toast').append(t);
    setTimeout(() => t.remove(), 4200);
  },
  /* panel de actividad */
  showPanel(mod) {
    curMod = mod; hintLevel = 0;
    const panel = $('#panel'); panel.hidden = !mod.controls && !mod.retos; panel.classList.remove('closed');
    $('#sub').classList.toggle('nopanel', panel.hidden);
    if (panel.hidden) { setInset(0, 0); return; }
    UI.renderPanel();
    UI.fitInset();
  },
  /** Calcula cuánto tapa el panel para correr la cámara. */
  fitInset() {
    const p = $('#panel');
    if (p.hidden || E.mode2d) { setInset(0, 0); return; }
    const r = $('#panelBody').getBoundingClientRect();
    if (p.classList.contains('closed')) { setInset(0, 0); return; }
    if (r.left > innerWidth * 0.45 && r.width < innerWidth * 0.6) setInset(innerWidth - r.left + 8, 0);
    else setInset(0, Math.min(innerHeight * 0.5, innerHeight - r.top));
  },
  renderPanel() {
    const mod = curMod; if (!mod) return;
    const body = $('#panelBody');
    body.replaceChildren(h('h2', {}, mod.title), mod.consigna ? h('p', {class: 'consigna'}, mod.consigna) : null);
    if (mod.retos?.length) body.append(UI.retosEl(mod));
    const box = h('div'); body.append(box);
    panelInst?.destroy();
    panelInst = mod.controls ? buildControls(box, mod.controls()) : null;
    if (mod.hints) body.append(h('div', {class: 'hintrow'}, h('button', {class: 'btn primary', type: 'button', onClick: () => UI.hint()}, 'PISTA'), h('button', {class: 'btn', type: 'button', onClick: () => nova.repeat()}, 'ESCUCHAR')));
  },
  hidePanel() { setInset(0, 0); $('#panel').hidden = true; $('#sub').classList.add('nopanel'); panelInst?.destroy(); panelInst = null; curMod = null; },
  set(id, v) { insts.forEach((i) => i.set(id, v)); },
  el(id) { return insts.map((i) => i.el(id)).filter(Boolean); },
  retosEl(mod) {
    const ul = h('ul', {class: 'retos', 'aria-label': 'Retos'});
    mod.retos.forEach((r) => {
      const done = store.isDone(`${mod.id}:${r.id}`);
      ul.append(h('li', {'data-r': r.id, class: done ? 'done' : ''}, h('span', {class: 'ck', 'aria-hidden': 'true'}), h('span', {}, r.text + (done ? ' (LOGRADO)' : ''))));
    });
    return ul;
  },
  /** Marca un reto como logrado (una sola vez) con festejo. */
  reto(id, msg) {
    const mod = curMod; if (!mod) return false;
    const key = `${mod.id}:${id}`;
    const first = store.setDone(key);
    document.querySelectorAll(`.retos li[data-r="${id}"]`).forEach((li) => { li.classList.add('done'); if (!li.textContent.includes('LOGRADO')) li.lastChild.textContent += ' (LOGRADO)'; });
    if (first) {
      sfx.star(); nova.cheer();
      UI.toast(msg || 'RETO LOGRADO', '★');
      hintLevel = 0;
    }
    return first;
  },
  hint() {
    const mod = curMod; if (!mod?.hints) return;
    const list = typeof mod.hints === 'function' ? mod.hints() : mod.hints;
    if (!list.length) return;
    const it = list[Math.min(hintLevel, list.length - 1)];
    hintLevel++;
    const text = typeof it === 'string' ? it : it.text;
    nova.say(text, {id: 'hint'});
    if (typeof it === 'object' && it.fx) it.fx();
    sfx.soft();
  },
  resetHints() { hintLevel = 0; },
  /* ajustes */
  buildSettings() {
    const dlg = $('#settings');
    const s = store.settings;
    const sw = (key, label, small, after) => {
      const inp = h('input', {type: 'checkbox', id: 'st_' + key, role: 'switch'});
      inp.checked = !!s[key];
      inp.addEventListener('change', () => { s[key] = inp.checked; store.save(); UI.applySettings(); if (key === 'voice' && !inp.checked) speech.stop(); after && after(inp.checked); });
      return h('label', {class: 'opt', for: 'st_' + key}, h('span', {}, label, small ? h('small', {}, small) : null), h('span', {class: 'sw'}, inp, h('i')));
    };
    const q = h('select', {id: 'st_q', style: {minHeight: '48px', font: '800 1rem MPlus', padding: '.4rem', borderRadius: '10px', background: '#07041c', color: '#fff', border: '3px solid var(--line)'}},
      [['auto', 'AUTOMÁTICA'], ['alta', 'ALTA'], ['media', 'MEDIA'], ['baja', 'BAJA']].map(([v, t]) => h('option', {value: v}, t)));
    q.value = s.quality;
    q.addEventListener('change', () => { s.quality = q.value; store.save(); setQuality(q.value); });
    dlg.replaceChildren(h('form', {method: 'dialog'},
      h('h2', {id: 'settingsTitle'}, 'AJUSTES'),
      sw('voice', 'LECTURA EN VOZ ALTA', 'Nova lee las consignas.'),
      sw('subs', 'SUBTÍTULOS', 'Texto de lo que dice Nova.'),
      sw('hc', 'ALTO CONTRASTE'),
      sw('big', 'LETRA GRANDE'),
      sw('reduced', 'MOVIMIENTO REDUCIDO', 'Menos animaciones y cámara más tranquila.', () => { if (E.controls) E.controls.autoRotate = false; }),
      sw('sound', 'SONIDOS'),
      h('label', {class: 'opt', for: 'st_q'}, h('span', {}, 'CALIDAD GRÁFICA', h('small', {}, 'Bajala si tu equipo va lento.')), q),
      h('div', {class: 'row'},
        h('button', {class: 'btn', type: 'button', onClick: () => { if (confirm('¿Borrar los retos logrados?')) { store.reset(); UI.toast('PROGRESO BORRADO', '✓'); } }}, 'BORRAR PROGRESO'),
        h('button', {class: 'btn primary', value: 'ok'}, 'LISTO'))));
  },
  openSettings() { const d = $('#settings'); if (!d.open) d.showModal(); },
  /* vista 2D */
  show2D(mod) {
    const v = $('#view2d');
    view2dInst?.destroy(); view2dInst = null;
    if (!E.mode2d || !mod || (!mod.controls && !mod.describe)) { v.hidden = true; return; }
    v.hidden = false;
    const box = h('div');
    const est = h('div', {class: 'estado', 'aria-live': 'polite'});
    const svg = h('div', {id: 'svg2d'});
    v.replaceChildren(h('div', {class: 'wrap2'},
      h('div', {class: 'box'}, h('h2', {}, mod.title), mod.consigna ? h('p', {class: 'consigna'}, mod.consigna) : null, mod.retos?.length ? UI.retosEl(mod) : null),
      mod.svg2d ? h('div', {class: 'box'}, h('h2', {}, 'ESQUEMA'), svg) : null,
      mod.describe ? h('div', {class: 'box'}, h('h2', {}, 'QUÉ ESTÁ PASANDO'), est) : null,
      mod.controls ? h('div', {class: 'box'}, h('h2', {}, 'CONTROLES'), box, mod.hints ? h('div', {class: 'hintrow'}, h('button', {class: 'btn primary', type: 'button', onClick: () => UI.hint()}, 'PISTA'), h('button', {class: 'btn', type: 'button', onClick: () => nova.repeat()}, 'ESCUCHAR')) : null) : null));
    if (mod.controls) view2dInst = buildControls(box, mod.controls());
    view2dInst && (view2dInst.refresh2d = () => {
      if (mod.describe) { const d = mod.describe(); if (est.textContent !== d) est.textContent = d; }
      if (mod.svg2d) { const sv = mod.svg2d(); if (sv !== svgLast) { svgLast = sv; svg.innerHTML = sv; } }
    });
    if (!view2dInst) { const f = () => { if (mod.describe) est.textContent = mod.describe(); }; f(); }
    else view2dInst.refresh2d();
    view2dInst && (UI._r2d = view2dInst.refresh2d);
  },
  tick(dt) {
    tickT += dt;
    if (tickT < 0.1) return;
    tickT = 0;
    insts.forEach((i) => i.update());
    if (E.mode2d && UI._r2d) UI._r2d();
  },
};
