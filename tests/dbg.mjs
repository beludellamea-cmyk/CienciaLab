import {launch} from './h.mjs';
const t = await launch();
t.page.on('response', (r) => { if (r.status() >= 400) console.log(r.status(), r.url()); });
await t.page.reload(); await t.sleep(2500);
await t.close();
