// Prueba sin Internet: service worker precachea todo; luego se corta la red y se recarga. También se abre por file://.
import {chromium} from 'playwright';
import {serve} from './h.mjs';
import path from 'node:path';
const {server, url} = await serve();
const br = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']});
const ctx = await br.newContext({viewport: {width: 1200, height: 700}}); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(url); await pg.waitForFunction(() => window.__CL); await pg.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, null, {timeout: 15000});
await pg.waitForTimeout(4000);
const n = await pg.evaluate(async () => { const ks = await caches.keys(); let c = 0; for (const k of ks) c += (await (await caches.open(k)).keys()).length; return {caches: ks.length, files: c}; });
console.log('SW cache', JSON.stringify(n));
await ctx.setOffline(true); await pg.reload(); await pg.waitForFunction(() => window.__CL, null, {timeout: 15000});
await pg.evaluate(async () => { await window.__CL.startIntro(true); window.__CL.open('m-explorador'); }); await pg.waitForTimeout(2500);
const ok = await pg.evaluate(() => window.__CL.E.mod?.title);
await pg.screenshot({path: 'tests/out/b-offline.png'});
console.log(ok === 'EXPLORADOR CELULAR 3D' ? 'OK   Funciona sin Internet (service worker): ' + ok : 'FALLA offline ' + ok, 'errores:', errs.length);
await br.close(); server.close();
// file://
const br2 = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']});
const pg2 = await (await br2.newContext({viewport: {width: 1200, height: 700}})).newPage(); const e2 = []; pg2.on('pageerror', (e) => e2.push(e.message));
await pg2.goto('file://' + path.resolve('public/index.html')); await pg2.waitForFunction(() => window.__CL, null, {timeout: 20000});
await pg2.evaluate(async () => { await window.__CL.startIntro(true); window.__CL.open('e-circuitos'); }); await pg2.waitForTimeout(2500);
const t2 = await pg2.evaluate(() => window.__CL.E.mod?.title);
console.log(t2 ? 'OK   Abre con doble clic (file://): ' + t2 : 'FALLA file://', 'errores:', e2.length);
await br2.close();
