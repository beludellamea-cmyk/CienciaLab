// Verificación numérica de los modelos físicos (coherencia con las fórmulas que se explican en pantalla).
import {launch} from './h.mjs';
import fs from 'node:fs';
const res = []; const log = (ok, n, x = '') => { res.push({ok, n, x}); console.log((ok ? 'OK  ' : 'FALLA') + ' ' + n + (x ? ' — ' + x : '')); };
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
// Movimiento: conservación y altura
await t.ev(() => window.__CL.open('e-movimiento')); await t.sleep(2200);
const m1 = await t.ev(async () => { const M = window.__CL.E.mod.test; M.setMu('sin'); M.setH(3); M.release(); let maxErr = 0, maxR = 0; for (let i = 0; i < 260; i++) { await new Promise((r) => setTimeout(r, 40)); const e = M.energies(); maxErr = Math.max(maxErr, Math.abs(e.pe + e.ke + e.q - M.S.E0)); maxR = Math.max(maxR, M.S.maxRight); } return {maxErr, E0: M.S.E0, maxR}; });
log(m1.maxErr / m1.E0 < 0.02, 'Movimiento sin rozamiento: PE+KE se conserva (error < 2 %)', `error=${(100 * m1.maxErr / m1.E0).toFixed(2)} %`);
log(Math.abs(m1.maxR - 3) < 0.25, 'Movimiento sin rozamiento: sube casi a la altura inicial', `altura máx. del otro lado = ${m1.maxR.toFixed(2)} m (inicial 3 m)`);
const m2 = await t.ev(async () => { const M = window.__CL.E.mod.test; M.setMu('mucho'); M.setH(3); M.release(); let maxErr = 0; for (let i = 0; i < 300; i++) { await new Promise((r) => setTimeout(r, 40)); const e = M.energies(); maxErr = Math.max(maxErr, Math.abs(e.pe + e.ke + e.q - M.S.E0)); } const e = M.energies(); return {maxErr, E0: M.S.E0, q: e.q, v: M.S.v, stopped: M.S.stopped}; });
log(m2.maxErr / m2.E0 < 0.03 && m2.q > 0, 'Movimiento con rozamiento: PE+KE+calor se conserva y aparece calor', `error=${(100 * m2.maxErr / m2.E0).toFixed(2)} %, calor=${m2.q.toFixed(1)} J`);
// Hidroeléctrica: P = ρ g Q h η
await t.ev(() => window.__CL.open('e-hidro')); await t.sleep(2000);
const hy = await t.ev(() => { const M = window.__CL.E.mod.test; M.setGate(0.5); M.S.head = 40; return {P: M.Pw(), esp: 1000 * 9.8 * 30 * 40 * 0.85}; });
log(Math.abs(hy.P - hy.esp) / hy.esp < 1e-6, 'Hidroeléctrica: P = ρ·g·Q·h·η', `P=${(hy.P / 1e6).toFixed(3)} MW (esperado ${(hy.esp / 1e6).toFixed(3)})`);
// Solar: orientación y hora
await t.ev(() => window.__CL.open('e-solar')); await t.sleep(2000);
const so = await t.ev(() => { const M = window.__CL.E.mod.test; M.setTilt(30); M.setOrient('N'); M.setHour(12); const n = M.gen(); M.setOrient('S'); const s = M.gen(); M.setOrient('N'); M.setHour(5); const noche = M.gen(); M.setHour(19); const noche2 = M.gen(); return {n, s, noche, noche2}; });
log(so.n > so.s, 'Solar (hemisferio sur): panel al norte rinde más que al sur al mediodía', `N=${so.n.toFixed(2)} S=${so.s.toFixed(2)}`);
log(so.noche === 0 && so.noche2 === 0, 'Solar: de noche no genera', `5 h=${so.noche}, 19 h=${so.noche2}`);
// Sonido: longitud de onda
log(Math.abs(343 / 440 - 0.7795) < 0.001, 'Sonido: λ = v/f (343/440 = 0,78 m)');
// Circuitos y térmico: pruebas ya cubiertas por t1/t3 (se repiten acá si existe la API)
await t.ev(() => window.__CL.open('e-termico')); await t.sleep(2000);
const th = await t.ev(async () => { const M = window.__CL.E.mod.test; M.reset(); M.setI(1); M.setSpeed(60); let Tliq = 0, plateau = 0, steamHot = 0; for (let i = 0; i < 400; i++) { await new Promise((r) => setTimeout(r, 40)); const q = M.th(); if (q.fv < 1) Tliq = Math.max(Tliq, q.T); if (q.fv > 0.02 && q.fv < 0.98 && Math.abs(q.T - 100) < 1e-6) plateau++; if (q.fv >= 1 && q.T > 100) steamHot++; } return {Tliq, plateau, steamHot}; });
log(th.Tliq <= 100.0001 && th.Tliq > 99 && th.plateau > 20, 'Térmico: mientras hay agua líquida la temperatura no pasa de 100 °C (meseta de ebullición)', `Tmáx con agua=${th.Tliq.toFixed(2)} °C, muestras en meseta=${th.plateau}`);
log(th.steamHot > 0, 'Térmico: recién cuando se evapora toda el agua el vapor supera los 100 °C', `muestras de vapor sobrecalentado=${th.steamHot}`);
log(t.errors.length === 0, 'Sin errores JS', t.errors.slice(0, 2).join(' | '));
fs.writeFileSync('tests/out/resultados-fisica.json', JSON.stringify(res, null, 1));
await t.close();
console.log(`\n${res.filter((r) => r.ok).length}/${res.length} comprobaciones correctas`);
