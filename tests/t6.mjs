import {launch} from './h.mjs';
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
await t.ev(() => window.__CL.open('e-solar'));
await t.sleep(3000);
const r = await t.ev(() => { const M = window.__CL.E.mod.test; const o = {}; 
  for (const hr of [6.5, 9, 12, 15, 17.5, 19]) { M.setHour(hr); o['N'+hr] = +M.gen().toFixed(2); }
  M.setHour(12); M.setOrient('S'); o.S12 = +M.gen().toFixed(2); M.setOrient('N'); M.setTilt(0); o.flat12 = +M.gen().toFixed(2); M.setTilt(30); return o; });
console.log(JSON.stringify(r));
await t.sleep(1500);
console.log(await t.shot('50-solar'));
console.log('errors', t.errors.filter(e=>!e.includes('404')));
await t.close();
