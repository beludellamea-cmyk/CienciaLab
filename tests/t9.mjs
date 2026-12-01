import {launch} from './h.mjs';
const t = await launch();
await t.ev(() => window.__CL.startIntro(true));
await t.ev(() => window.__CL.open('m-dentro'));
await t.sleep(3000);
for (const i of [2, 5]) { await t.ev((i) => window.__CL.E.mod.test.go(i), i); await t.sleep(2800); console.log(await t.shot('80-dentro-' + i)); }
console.log('errors', t.errors.filter(e=>!e.includes('404')));
await t.close();
