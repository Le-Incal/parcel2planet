#!/usr/bin/env node
/* Write the site to dist/: the page and what it needs, with the typefaces'
   licenses, and nothing else. Cloudflare Pages runs `npm run build` and serves
   dist/. The sources stay in the repository. Zero dependencies.

   index.html is built by `npm run sync`; this only copies it out. */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

const SERVED = [
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'assets/favicon.svg',
  'assets/og-image.png',
  'assets/translationship.png',
  'assets/fonts/EB-Garamond-OFL.txt',
  'assets/fonts/Sora-OFL.txt',
  'assets/fonts/JetBrains-Mono-OFL.txt'
];

fs.rmSync(OUT, { recursive: true, force: true });
SERVED.forEach(function (f) {
  const to = path.join(OUT, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), to);
});
// A missing address answers 404 with a short page that leads home.
fs.copyFileSync(path.join(ROOT, 'src/404.html'), path.join(OUT, '404.html'));
console.log('dist/ holds ' + (SERVED.length + 1) + ' files.');
