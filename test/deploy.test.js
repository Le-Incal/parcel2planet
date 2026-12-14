/* Deploy readiness. Run with: npm run check:deploy
   Kept out of `npm test` so the main suite stays about the page itself. */

const { read, exists, reporter } = require('./lib');

const html = read('index.html');
const t = reporter('Deploy readiness');

t.group('Wiring');

t.check('domain is parcel2planet.com everywhere', function () {
  const stale = (html.match(/REPLACE_WITH_DOMAIN|example\.com/g) || []).length;
  const canon = /<link rel="canonical" href="https:\/\/parcel2planet\.com\/">/.test(html);
  return (stale === 0 && canon) || 'placeholder or missing canonical';
});

t.check('no link points at a placeholder', function () {
  const bad = (html.match(/<a\b[^>]*href="(#|TODO[^"]*|)"/g) || []);
  return bad.length === 0 || bad.length + ' empty link(s)';
});

t.check('Atlas, essays, and practice links are wired', function () {
  const want = ['https://urbanintelligence.app', 'https://kylemertensmeyer.substack.com', 'https://mertensmeyer.com'];
  const missing = want.filter(function (u) { return html.indexOf(u) === -1; });
  return missing.length === 0 || 'missing: ' + missing.join(', ');
});

t.check('every local asset the page references exists', function () {
  const refs = [];
  const re = /(?:href|src|content)="(?:https:\/\/parcel2planet\.com\/|\.?\/)?(assets\/[^"#?]+)"/g;
  let m;
  while ((m = re.exec(html))) { refs.push(m[1]); }
  const missing = refs.filter(function (r) { return !exists(r); });
  return missing.length === 0 || 'missing: ' + missing.join(', ');
});

t.check('robots.txt and sitemap.xml name the domain', function () {
  return (/parcel2planet\.com/.test(read('robots.txt')) && /parcel2planet\.com/.test(read('sitemap.xml'))) ||
    'domain missing';
});

/* Hosted on GitHub Pages from this repository. Pages takes the custom domain from a CNAME file at the root. */
t.check('GitHub Pages is told the domain: a CNAME file naming parcel2planet.com', function () {
  return (exists('CNAME') && read('CNAME').trim() === 'parcel2planet.com') || 'no CNAME file naming parcel2planet.com';
});

/* GitHub Pages serves every file in a repository unless it is told otherwise. The site is the page and what the
   page needs, and nothing else: _config.yml keeps the sources out of the built site. */
t.group('What is public');

t.check('the site serves the page and what it needs, not the repository', function () {
  if (!exists('_config.yml')) { return 'no _config.yml: Pages serves every file in the repository'; }
  const cfg = read('_config.yml');
  const out = (cfg.match(/^exclude:\s*\n((?:\s+-\s+.+\n?)+)/m) || ['', ''])[1].split('\n').map(function (l) { return l.replace(/^\s+-\s+/, '').trim(); }).filter(Boolean);
  const must = ['content', 'src', 'test', 'scripts', '"assets/fonts/*.woff2"', 'README.md', 'package.json'];
  const served = must.filter(function (x) { return out.indexOf(x) === -1; });
  return served.length === 0 || 'still served: ' + served.join(', ');
});

/* The README is the repository's public face: it states the rights and spells the author's name as he does. */
t.check('the README states the rights', function () {
  const md = read('README.md');
  const bad = [];
  if (!/All rights reserved/.test(md) || !/not licensed for reuse/.test(md)) { bad.push('it does not state the rights'); }
  if (/—/.test(md)) { bad.push('an em dash'); }
  if (!/Kyle MertensMeyer/.test(md)) { bad.push('the author is not named'); }
  return bad.length === 0 || bad.join('; ');
});

/* The typefaces are other people's work, under the SIL Open Font License. Their copyright notices and the license
   travel with them: beside the font files, and in the page that embeds them. Everything else here is the author's,
   and the LICENSE file says on what terms it is published. */
t.group('Rights');

t.check('a LICENSE file reserves the rights and sets the typefaces apart', function () {
  if (!exists('LICENSE')) { return 'no LICENSE file'; }
  const l = read('LICENSE');
  const bad = [];
  if (!/Copyright \(c\) 2026 Kyle MertensMeyer/.test(l) || !/All rights reserved/.test(l)) { bad.push('it does not reserve the rights'); }
  if (!/SIL Open Font License/.test(l) || !/assets\/fonts/.test(l)) { bad.push('it does not set the typefaces apart'); }
  return bad.length === 0 || bad.join('; ');
});

t.check('each typeface keeps its copyright notice and license, in the repository and in the page', function () {
  const faces = [
    ['EB-Garamond-OFL.txt', 'Copyright 2017 The EB Garamond Project Authors'],
    ['Sora-OFL.txt', 'Copyright 2019 The Sora Project Authors'],
    ['JetBrains-Mono-OFL.txt', 'Copyright 2020 The JetBrains Mono Project Authors']
  ];
  const bad = [];
  faces.forEach(function (f) {
    const p = 'assets/fonts/' + f[0];
    if (!exists(p)) { bad.push(f[0] + ' is missing'); return; }
    const txt = read(p);
    if (txt.indexOf(f[1]) === -1 || !/SIL OPEN FONT LICENSE Version 1\.1/.test(txt)) { bad.push(f[0] + ' is not the license as its authors publish it'); }
    if (html.indexOf(f[1]) === -1) { bad.push('the page does not carry: ' + f[1]); }
  });
  if (!/SIL Open Font License, Version 1\.1/.test(html)) { bad.push('the page does not name the license'); }
  return bad.length === 0 || bad.join('; ');
});

/* The image a link preview shows is drawn from scripts/social-card.html, which sets the title as the page does: the
   same line height, and Parcel's line pulled up so the gap above "to" matches the gap below it. */
t.check('the social card sets the title as the page does', function () {
  if (!exists('scripts/social-card.html')) { return 'no scripts/social-card.html'; }
  const card = read('scripts/social-card.html');
  const styles = read('src/styles.css');
  const pull = (styles.match(/\.title span:first-child\s*\{\s*margin-bottom:\s*(-[\d.]+em)/) || [])[1];
  const lh = (styles.match(/\.title\s*\{[^}]*line-height:\s*([\d.]+)/) || [])[1];
  const bad = [];
  if (!pull || card.indexOf('margin-bottom: ' + pull) === -1) { bad.push('Parcel is not pulled up as on the page (' + pull + ')'); }
  if (!lh || !new RegExp('line-height:\\s*' + lh.replace('.', '\\.')).test(card)) { bad.push('the line height is not the page\'s (' + lh + ')'); }
  if (!/<path class="hg-parcel"/.test(card)) { bad.push('it does not carry the title page\'s drawing'); }
  return bad.length === 0 || bad.join('; ');
});

/* Cloudflare Pages serves only what `npm run build` writes to dist/: the page and what it needs, with the typefaces'
   licenses. The sources stay in the repository and are never in the build. */
const SERVED = ['index.html', '404.html', 'robots.txt', 'sitemap.xml', 'assets/favicon.svg', 'assets/og-image.png', 'assets/translationship.png',
  'assets/fonts/EB-Garamond-OFL.txt', 'assets/fonts/Sora-OFL.txt', 'assets/fonts/JetBrains-Mono-OFL.txt'];

t.check('the build holds the page and what it needs, and nothing else', function () {
  if (!exists('scripts/site.js')) { return 'no scripts/site.js'; }
  const pkg = JSON.parse(read('package.json'));
  if (!pkg.scripts || pkg.scripts.build !== 'node scripts/site.js') { return 'package.json has no build script'; }
  const cp = require('child_process'), fsx = require('fs'), px = require('path');
  const root = px.join(__dirname, '..'), out = px.join(root, 'dist');
  try { cp.execSync('node scripts/site.js', { cwd: root, stdio: 'pipe' }); } catch (e) { return 'the build fails: ' + String(e.stderr || e).slice(0, 120); }
  const files = [];
  (function walk(d, rel) { fsx.readdirSync(d).forEach(function (f) { const p = px.join(d, f), r = rel ? rel + '/' + f : f; if (fsx.statSync(p).isDirectory()) { walk(p, r); } else { files.push(r); } }); })(out, '');
  const missing = SERVED.filter(function (f) { return files.indexOf(f) === -1; });
  const extra = files.filter(function (f) { return SERVED.indexOf(f) === -1; });
  const bad = [];
  if (missing.length) { bad.push('missing: ' + missing.join(', ')); }
  if (extra.length) { bad.push('should not be served: ' + extra.join(', ')); }
  if (fsx.existsSync(px.join(out, 'index.html')) && fsx.readFileSync(px.join(out, 'index.html'), 'utf8') !== html) { bad.push('dist/index.html is not index.html'); }
  if (!/^dist\/$/m.test(read('.gitignore'))) { bad.push('.gitignore does not ignore dist/'); }
  /* A missing address answers 404 with a short page that leads home, not the page itself. */
  const nf = fsx.existsSync(px.join(out, '404.html')) ? fsx.readFileSync(px.join(out, '404.html'), 'utf8') : '';
  if (nf && (!/<a href="\/">/.test(nf) || nf.length > 3000 || !/data-theme="dark"/.test(nf))) { bad.push('404.html should be short, dark like the page, and lead home'); }
  return bad.length === 0 || bad.join('; ');
});

t.done('Ready to deploy.');
