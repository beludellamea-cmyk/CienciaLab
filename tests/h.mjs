// Ayudante de pruebas: navegador sin cabeza con WebGL por software, servidor estático y captura de errores.
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public');
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json'};
export function serve(port = 0) {
  return new Promise((res) => {
    const s = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { rsp.writeHead(404); return rsp.end('no'); }
      rsp.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'});
      fs.createReadStream(f).pipe(rsp);
    }).listen(port, () => res({server: s, url: `http://localhost:${s.address().port}/`}));
  });
}

export async function launch({w = 1280, h = 720, touch = false, url = null, query = ''} = {}) {
  const {server, url: base} = await serve();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--enable-webgl'],
  });
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.goto(url || base + (query ? '?' + query : ''));
  await page.waitForFunction(() => window.__CL, null, {timeout: 20000});
  const api = {
    page, errors, base,
    shot: async (name) => { fs.mkdirSync('tests/out', {recursive: true}); await page.screenshot({path: `tests/out/${name}.png`}); return `tests/out/${name}.png`; },
    ev: (fn, arg) => page.evaluate(fn, arg),
    sleep: (ms) => page.waitForTimeout(ms),
    close: async () => { await browser.close(); server.close(); },
    // entra a una actividad directamente (saltando portada)
    enter: async (id) => { await page.evaluate(async (i) => { await window.__CL.startIntro(true); }, id); await page.evaluate((i) => window.__CL.open(i), id); },
  };
  return api;
}
