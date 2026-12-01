// Prueba integral: abre TODAS las actividades, verifica errores, panel, vista 2D accesible y captura pantallas.
import {launch} from './h.mjs';
import fs from 'node:fs';
const results = [];
const log = (ok, name, extra = '') => { results.push({ok, name, extra}); console.log((ok ? 'OK  ' : 'FALLA') + ' ' + name + (extra ? ' — ' + extra : '')); };
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
const acts = await t.ev(() => window.__CL.ACTIVITIES.map((a) => ({id: a.id, title: a.title, world: a.world, mode: a.mode})));
log(acts.length >= 15, 'Registro de actividades', acts.length + ' actividades');
const shots = {};
for (const a of acts) {
  const before = t.errors.length;
  await t.ev((i) => window.__CL.open(i), a.id); await t.sleep(2600);
  const info = await t.ev(() => ({mod: !!window.__CL.E.mod, title: window.__CL.E.mod?.title, panel: !document.querySelector('#panel').hidden, ctl: document.querySelectorAll('#panelBody button, #panelBody input, #panelBody select').length, retos: document.querySelectorAll('#panelBody .reto, #panelBody [data-reto]').length || (window.__CL.E.mod?.retos?.length || 0), desc: (window.__CL.E.mod?.describe?.() || '').length}));
  const f = await t.shot('all-' + a.id); shots[a.id] = f; const size = fs.statSync(f).size;
  log(info.mod && size > 30000 && t.errors.length === before, 'Abre y dibuja: ' + a.title, `controles=${info.ctl}, retos=${info.retos}, captura=${Math.round(size / 1024)} KB`);
  // vista 2D accesible equivalente
  await t.ev(() => window.__CL.toggle2d()); await t.sleep(400);
  const v2 = await t.ev(() => ({vis: !document.querySelector('#view2d').hidden, len: document.querySelector('#view2d').innerText.length, svg: !!document.querySelector('#view2d svg'), ctl: document.querySelectorAll('#view2d button, #view2d input, #view2d select').length}));
  log(v2.vis && v2.len > 40 && v2.ctl > 0, '   Vista 2D equivalente: ' + a.title, `texto=${v2.len}, controles=${v2.ctl}, diagrama=${v2.svg}`);
  if (a.id === 'e-circuitos' || a.id === 'm-explorador') await t.shot('all-2d-' + a.id);
  await t.ev(() => window.__CL.toggle2d()); await t.sleep(200);
}
log(t.errors.length === 0, 'Sin errores de JavaScript en consola', t.errors.length ? t.errors.slice(0, 3).join(' | ') : '');
fs.writeFileSync('tests/out/resultados.json', JSON.stringify(results, null, 1));
await t.close();
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} comprobaciones correctas`);
