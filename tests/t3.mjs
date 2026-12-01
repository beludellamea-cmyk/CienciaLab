import {launch} from './h.mjs';
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
for (const id of ['e-termico','e-sonido']) {
  await t.ev((i) => window.__CL.open(i), id);
  await t.sleep(2500);
  if (id==='e-termico') {
    await t.ev(() => { const T = window.__CL.E.mod.test; T.setI(1); T.setSpeed(60); });
    await t.sleep(5000);
  } else {
    await t.ev(() => { const T = window.__CL.E.mod.test; T.trigger(); });
    await t.sleep(400);
  }
  console.log(await t.shot('20-'+id));
  if (id==='e-termico') console.log(await t.ev(() => { const m = window.__CL.E.mod.test; return {T: m.th().T, fv: m.th().fv, I: m.S().I}; }));
}
await t.ev(() => { const T = window.__CL.E.mod.test; T.showInst('tambor'); T.trigger(); });
await t.sleep(300); console.log(await t.shot('21-tambor'));
await t.ev(() => { const T = window.__CL.E.mod.test; T.showInst('parlante'); T.setSpeaker(true); });
await t.sleep(600); console.log(await t.shot('22-parlante'));
console.log('errors', t.errors.filter(e=>!e.includes('404')));
await t.close();
