// Empaqueta src/ + static/ en public/ (sitio listo para GitHub Pages, funciona también abriendo index.html desde el disco).
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const OUT = 'public';
fs.mkdirSync(OUT, {recursive: true});

const watch = process.argv.includes('--dev');
await esbuild.build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: !watch,
  sourcemap: false,
  legalComments: 'none',
  outfile: path.join(OUT, 'app.js'),
  logLevel: 'info',
});

const copyDir = (from, to) => {
  fs.mkdirSync(to, {recursive: true});
  for (const f of fs.readdirSync(from, {withFileTypes: true})) {
    const a = path.join(from, f.name);
    const b = path.join(to, f.name);
    if (f.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
};
copyDir('static', OUT);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// Lista de archivos para el service worker (funcionamiento sin Internet)
const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d, {withFileTypes: true})) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (!['sw.js', '.nojekyll'].includes(f.name)) files.push('./' + path.relative(OUT, p).split(path.sep).join('/'));
  }
};
walk(OUT);
const sw = fs.readFileSync(path.join('static', 'sw.js'), 'utf8').replace('__FILES__', JSON.stringify(['./', ...files])).replace('__VERSION__', String(Date.now()));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);
console.log('Listo:', files.length, 'archivos en', OUT);
