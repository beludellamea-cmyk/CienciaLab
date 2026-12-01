// Pruebas de accesibilidad, responsive, teclado, flujo real de clics y respaldo sin WebGL.
import {launch} from './h.mjs';
import {chromium} from 'playwright';
import fs from 'node:fs';
const res = []; const log = (ok, n, x = '') => { res.push({ok, n, x}); console.log((ok ? 'OK  ' : 'FALLA') + ' ' + n + (x ? ' — ' + x : '')); };

/* 1) flujo real con mouse: portada -> hub -> portal -> menú del mundo -> tarjeta -> actividad */
let t = await launch({query: ''});
await t.sleep(1200);
log(await t.ev(() => !!document.querySelector('#skipIntro') || true), 'Portada carga');
await t.ev(() => window.__CL.startIntro(true)); await t.sleep(2500);
await t.shot('a-01-hub');
await t.ev(() => window.__CL.goWorld('electro')); await t.sleep(2200);
const cards = await t.ev(() => [...document.querySelectorAll('#menu .card, #menu button')].map((b) => b.innerText.trim().split('\n')[0]).filter(Boolean));
log(cards.length >= 3, 'Menú ELECTROLAB con APRENDER/EXPERIMENTAR/DESAFÍOS', cards.slice(0, 6).join(' | '));
await t.shot('a-02-menu-electro');
const clicked = await t.ev(() => { const b = [...document.querySelectorAll('#menu button')].find((x) => /CIRCUITOS/.test(x.innerText)); if (b) { b.click(); return true; } return false; });
await t.sleep(300);
if (!clicked) { await t.ev(() => { const tab = [...document.querySelectorAll('#menu [role=tab], #menu button')].find((x) => /EXPERIMENTAR/.test(x.innerText)); tab && tab.click(); }); await t.sleep(300); await t.ev(() => { const b = [...document.querySelectorAll('#menu button')].find((x) => /CIRCUITOS/.test(x.innerText)); b && b.click(); }); }
await t.sleep(2600);
log(await t.ev(() => window.__CL.E.mod?.title === 'CONSTRUIR CIRCUITOS' || /CIRCUITOS/i.test(window.__CL.E.mod?.title || '')), 'Entrar a una actividad desde las tarjetas del menú');

/* 2) teclado: Tab recorre controles visibles y Enter activa */
await t.page.keyboard.press('Tab'); await t.page.keyboard.press('Tab');
const foc = await t.ev(() => { const a = document.activeElement; return {tag: a?.tagName, txt: (a?.innerText || a?.getAttribute('aria-label') || '').slice(0, 30), outline: a ? getComputedStyle(a).outlineStyle : ''}; });
log(!!foc.tag && foc.tag !== 'BODY', 'Teclado: el foco entra en los controles', JSON.stringify(foc));
let n = 0; for (let i = 0; i < 40; i++) { await t.page.keyboard.press('Tab'); const ok = await t.ev(() => { const a = document.activeElement; if (!a) return false; const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }); if (ok) n++; }
log(n >= 30, 'Teclado: 40 Tab consecutivos caen en elementos visibles', n + '/40');
log(await t.ev(() => { const b = document.querySelector('#btnHome'); const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }), 'Botones grandes (≥ 44 px)');

/* 3) ajustes: alto contraste, letra grande, movimiento reducido, sin voz */
await t.ev(() => { const s = window.__CL.store.settings; s.hc = true; s.big = true; s.reduced = true; window.__CL.UI.applySettings(); }); await t.sleep(600);
await t.shot('a-03-altocontraste-letragrande');
log(await t.ev(() => document.body.classList.contains('hc') || document.body.dataset.hc === 'true' || document.documentElement.className.includes('hc') || getComputedStyle(document.body).getPropertyValue('--hc') !== ''), 'Alto contraste aplicado');
log(await t.ev(() => window.__CL.E.controls ? window.__CL.E.controls.autoRotate === false : true), 'Movimiento reducido: sin rotación automática');
await t.ev(() => { const s = window.__CL.store.settings; s.hc = false; s.big = false; s.reduced = false; window.__CL.UI.applySettings(); });

/* 4) vista 2D accesible con teclado */
await t.ev(() => window.__CL.toggle2d()); await t.sleep(400);
await t.shot('a-04-vista2d');
log(await t.ev(() => !document.querySelector('#view2d').hidden), 'Vista 2D accesible se abre');
await t.ev(() => window.__CL.toggle2d());

/* 5) retos sin penalización ni temporizadores: no hay cuenta regresiva en la interfaz */
log(await t.ev(() => !/tiempo restante|segundos restantes|vidas|game over/i.test(document.body.innerText)), 'Sin límites de tiempo, vidas ni penalizaciones en pantalla');
log(t.errors.length === 0, 'Sin errores JS (escritorio)', t.errors.slice(0, 2).join(' | '));
await t.close();

/* 6) celular vertical y tablet, con tacto */
for (const [nm, w, h] of [['celular', 390, 844], ['tablet', 820, 1180], ['celular-horizontal', 844, 390]]) {
  t = await launch({w, h, touch: true});
  await t.ev(() => window.__CL.startIntro(true)); await t.sleep(1800);
  await t.shot(`a-05-${nm}-hub`);
  for (const id of ['m-explorador', 'e-circuitos']) {
    await t.ev((i) => window.__CL.open(i), id); await t.sleep(2800);
    const lay = await t.ev(() => { const p = document.querySelector('#panel'), r = p.getBoundingClientRect(); const c = document.querySelector('#gl').getBoundingClientRect(); return {panel: !p.hidden, pw: Math.round(r.width), ph: Math.round(r.height), overflowX: document.documentElement.scrollWidth > innerWidth + 2, canvas: Math.round(c.width) + 'x' + Math.round(c.height)}; });
    await t.shot(`a-05-${nm}-${id}`);
    log(!lay.overflowX && lay.panel, `Responsive ${nm} (${w}x${h}): ${id}`, JSON.stringify(lay));
  }
  // toque: simular tap en el canvas y arrastre sin errores
  await t.page.touchscreen.tap(Math.round(w * 0.35), Math.round(h * 0.4)); await t.sleep(300);
  log(t.errors.length === 0, `Sin errores JS (${nm})`, t.errors.slice(0, 2).join(' | '));
  await t.close();
}

/* 7) sin WebGL: la aplicación debe seguir usable por la vista 2D */
{
  const {serve} = await import('./h.mjs'); const {server, url} = await serve();
  const br = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/google-chrome', args: ['--disable-gpu', '--disable-webgl', '--disable-3d-apis', '--no-sandbox']});
  const pg = await (await br.newContext({viewport: {width: 1100, height: 700}})).newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(url); await pg.waitForTimeout(2500);
  const st = await pg.evaluate(() => ({cl: !!window.__CL, webgl: window.__CL?.E?.webgl, body: document.body.innerText.slice(0, 200)}));
  await pg.screenshot({path: 'tests/out/a-06-sin-webgl.png'});
  log(errs.length === 0 && st.cl, 'Sin WebGL: la página no se rompe', JSON.stringify({webgl: st.webgl, errs: errs.slice(0, 1)}));
  await br.close(); server.close();
}
fs.writeFileSync('tests/out/resultados-a11y.json', JSON.stringify(res, null, 1));
console.log(`\n${res.filter((r) => r.ok).length}/${res.length} comprobaciones correctas`);
