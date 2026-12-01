import {launch} from './h.mjs';
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
for (const [id, fn, name] of [['m-viaje', (M)=>{M.go(1); }, '100-viaje1'], ['m-viaje', (M)=>{M.go(3);}, '101-viaje3'], ['m-construi', (M)=>{M.snap('nucleo'); M.miss('golgi');}, '102-construi'], ['m-rescate', (M)=>{M.choose('nucleo'); M.choose('mitocondria');}, '103-rescate']]) {
  await t.ev((i) => window.__CL.open(i), id); await t.sleep(2500);
  await t.ev((f) => { (new Function('M', 'return (' + f + ')(M)'))(window.__CL.E.mod.test); }, fn.toString());
  await t.sleep(2600);
  console.log(await t.shot(name));
}
console.log('errors', t.errors.filter(e=>!e.includes('404')));
await t.close();
