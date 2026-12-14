/* Structure, style, and access checks for index.html. Run with: npm test
   No dependencies. Several of these exist because a specific failure
   happened once: a dropped CSS block, an at-rule that lost its braces,
   a page that leaned on template chrome. */

const { read, exists, reporter, norm, stripTags, normSource } = require('./lib');

const html = read('index.html');
const css = (html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/gi) || []).join('\n')
  .replace(/url\(data:[^)]*\)/g, 'url(data:)');           // keep font payloads out of the checks
const js = (html.match(/<script\b(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi) || []).join('\n');
const body = (html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i) || [, ''])[1];

const t = reporter('Structure');

const cssBlock = function (selector) {
  const at = css.indexOf(selector + ' {');
  return at === -1 ? '' : css.slice(at, css.indexOf('}', at));
};
const hexToken = function (blk, name) { return (blk.match(new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6})\\b')) || [])[1]; };

function balance(tag) {
  const open = (html.match(new RegExp('<' + tag + '(\\s[^>]*)?>', 'g')) || [])
    .filter(function (s) { return !/\/>$/.test(s); }).length;
  const close = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
  return open === close ? true : open + ' open, ' + close + ' close';
}

/* ── document ──────────────────────────────────────────────── */
t.group('Document');

['html', 'head', 'body', 'header', 'main', 'footer', 'section', 'figure', 'figcaption',
  'div', 'svg', 'g', 'button', 'a', 'p', 'dl', 'dt', 'dd', 'ol', 'li', 'dialog', 'style', 'script']
  .forEach(function (tag) { t.check('<' + tag + '> balanced', function () { return balance(tag); }); });

t.check('exactly one <h1>', function () {
  const n = (html.match(/<h1\b/g) || []).length;
  return n === 1 || 'found ' + n;
});

t.check('the five parts of the one page are present', function () {
  const ids = ['book', 'translationship', 'terms', 'contents', 'author'];
  const missing = ids.filter(function (id) { return !new RegExp('<section\\b[^>]*\\bid="' + id + '"').test(html); });
  return missing.length === 0 || 'missing: ' + missing.join(', ');
});

/* Dark is the default theme. A reader who has chosen light keeps it. */
t.check('dark is the default theme, light is available', function () {
  const tc = (html.match(/<meta name="theme-color" content="(#[0-9a-f]{6})"/i) || ['', ''])[1].toLowerCase();
  return (/<html\b[^>]*data-theme="dark"/.test(html) && /\[data-theme="dark"\]/.test(css) && /\[data-theme="light"\]|data-theme', next|t === 'light'/.test(html) && tc !== '#ffffff' && tc !== '') ||
    'expected data-theme="dark" on <html>, a way back to light, and a dark theme-color (now ' + tc + ')';
});

/* ── no third parties ──────────────────────────────────────── */
t.group('Self-contained');

t.check('no stylesheet, script, font, or image is loaded from another host', function () {
  const hits = []
    .concat(html.match(/<link\b[^>]*rel="(?:stylesheet|preconnect|preload)"[^>]*href="https?:[^"]*"/g) || [])
    .concat(html.match(/<(?:script|img|iframe|source)\b[^>]*src="https?:[^"]*"/g) || [])
    .concat(css.match(/url\(\s*['"]?https?:[^)]*\)/g) || [])
    .concat(css.match(/@import[^;]*;/g) || []);
  return hits.length === 0 || hits.length + ' external load(s), first: ' + hits[0].slice(0, 80);
});

t.check('typefaces are embedded', function () {
  const n = (css.match(/@font-face/g) || []).length;
  return n >= 5 || 'found ' + n + ' @font-face rule(s)';
});

/* ── css ───────────────────────────────────────────────────── */
t.group('CSS');

t.check('braces balanced', function () {
  const o = (css.match(/{/g) || []).length, c = (css.match(/}/g) || []).length;
  return o === c || o + ' open, ' + c + ' close';
});

t.check('reduced motion is respected', function () {
  return /prefers-reduced-motion/.test(css) && /prefers-reduced-motion/.test(js) ||
    'expected a CSS media query and a JS check';
});

t.check('keyboard focus is visible', function () { return /:focus-visible/.test(css); });

t.check('no tracked-out capitals (labels are set in sentence case or true small caps)', function () {
  const n = (css.match(/text-transform:\s*uppercase/g) || []).length;
  return n === 0 || n + ' uppercase rule(s)';
});

t.check('no scroll-reveal on every section', function () {
  const reveal = /\.reveal\b/.test(css);
  const observers = (js.match(/new IntersectionObserver/g) || []).length;
  return (!reveal && observers <= 1) || 'found .reveal or ' + observers + ' observers (one orchestrated reveal only)';
});

t.check('no numbered eyebrows above headings', function () {
  const m = body.replace(/<svg[\s\S]*?<\/svg>/g, '').match(/>\s*0\d\s*\/\s*[A-Za-z]/);
  return !m || 'found: ' + m[0].slice(0, 40);
});

/* ── what the page does not carry ───────────────────────────── */
const sectionOf = function (id) {
  return (html.match(new RegExp('<section\\b[^>]*\\bid="' + id + '"[^>]*>[\\s\\S]*?<\\/section>')) || [''])[0];
};
const header = (html.match(/<header\b[\s\S]*?<\/header>/) || [''])[0];

t.check('the header is navigation: it does not repeat the title', function () {
  return (header !== '' && !/Parcel to Planet/.test(stripTags(header))) || 'the header still carries the title';
});

/* The header holds Read the sample and the theme, at the right, and no navigation. The top left of the page is
   the title's. */
t.check('the header is Read the sample and the theme, at the right: no navigation links', function () {
  const read = (css.match(/\n\s*\.top-read\s*\{([^}]*)\}/) || ['', ''])[1];
  const bad = [];
  if (/<nav\b/.test(header) || /href="#(contents|translationship|terms|author)"/.test(header)) { bad.push('the header still carries navigation'); }
  if (!/data-open-reader/.test(header) || !/id="theme"/.test(header)) { bad.push('the header has lost Read the sample or the theme'); }
  if (!/margin-left:\s*auto/.test(read)) { bad.push('Read the sample is not held at the right'); }
  return bad.length === 0 || bad.join('; ');
});

/* The title keeps some air above it, in proportion to its own size: enough that a large word does not crowd
   the top of the page, far less than a full band. */
t.check('the title rises to the top of the page beside the navigation, with air above it in proportion to its size', function () {
  const book = (css.match(/\n\s*\.book\s*\{([^}]*)\}/) || ['', ''])[1], top = (css.match(/\n\s*\.top\s*\{([^}]*)\}/) || ['', ''])[1];
  const pad = (book.match(/padding:\s*([^;]+);/) || ['', ''])[1].trim();
  const air = (pad.match(/^calc\(\s*([\d.]+)\s*\*\s*var\(--title\)\s*\)/) || [])[1];
  const bad = [];
  if (air === undefined) { bad.push('the space above the title is not set by the title\'s size: ' + (pad || 'no padding found')); }
  else if (!(parseFloat(air) >= 0.12 && parseFloat(air) <= 0.35)) { bad.push('the air above the title is ' + air + ' of its size'); }
  if (!/@media \(min-width:\s*\d+px\)\s*\{[^@]*\.book\s*\{[^}]*margin-top:\s*(calc\(\s*)?-/.test(css)) { bad.push('on a wide window the title does not rise beside the navigation'); }
  if (!/position:\s*relative/.test(top) || !/z-index:\s*\d/.test(top)) { bad.push('the header does not stay above the title'); }
  return bad.length === 0 || bad.join('; ');
});

/* On a wide window the title page is exactly the first screen, and its text sits in the middle of it, so the
   space above the title and below the introduction match. The title's own air stays as the least space there
   can be, for a window too short to hold it all. */
t.check('on a wide window the title page fills the first screen with its text in the middle: equal space above and below', function () {
  const wide = (css.match(/@media \(min-width:\s*1100px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const book = (wide.match(/\.book\s*\{([^}]*)\}/) || ['', ''])[1], text = (wide.match(/\.book-text\s*\{([^}]*)\}/) || ['', ''])[1];
  const bad = [];
  if (!/min-height:\s*100svh/.test(book)) { bad.push('the title page is not one screen tall'); }
  if (!/padding-bottom:\s*calc\(\s*0?\.2\s*\*\s*var\(--title\)\s*\)/.test(book)) { bad.push('the space below is not the same least space as above'); }
  if (!/align-self:\s*center/.test(text)) { bad.push('the text is not in the middle of the screen'); }
  return bad.length === 0 || bad.join('; ');
});

/* The title's size answers to the height of the window as well: on a short laptop the whole title page, title
   to the last line of the introduction, still fits the first screen with space above and below. */
t.check('the title shrinks with a short window, so the whole title page fits the first screen', function () {
  const tok = (css.match(/--title:\s*([^;]+);/) || ['', ''])[1];
  return /calc\(\s*\(\s*100svh\s*-\s*\d+px\s*\)\s*\/\s*[\d.]+\s*\)/.test(tok) || 'the title\'s size does not answer to the window\'s height: ' + tok.trim();
});

/* "to" has no ascender and Parcel no descender, so at an even line height the gap above "to" reads about a
   quarter of the title's size wider than the gap below it. Parcel's line closes it. */
t.check('Parcel sits as close above "to" as Planet sits below it', function () {
  const rule = (css.match(/\.title span:first-child\s*\{([^}]*)\}/) || ['', ''])[1];
  const m = rule.match(/margin-bottom:\s*-0?\.(\d+)em/);
  const v = m ? parseFloat('0.' + m[1]) : 0;
  return (v >= 0.22 && v <= 0.27) || 'Parcel still stands further from "to" than Planet does' + (rule ? ': ' + rule.trim() : '');
});

t.check('the title page is the title, the subtitle, the byline, the introduction and the drawing: no struck statement, no buttons, no links', function () {
  const book = sectionOf('book'), left = [];
  if (/class="statement"/.test(book)) { left.push('the statement'); }
  if (/class="actions"/.test(book) || /<a\b/.test(book) || /<button\b/.test(book)) { left.push('links or buttons'); }
  return (book !== '' && left.length === 0) || 'still on the title page: ' + left.join(', ');
});

/* The book sits close under the title page. */
t.check('the book sits a little closer under the title page than a full section space', function () {
  const rule = (css.match(/\n\s*\.contents\s*\{([^}]*)\}/) || ['', ''])[1];
  const m = rule.match(/padding-top:\s*calc\(\s*var\(--space\)\s*\*\s*0?\.(\d+)\s*\)/);
  const k = m ? parseFloat('0.' + m[1]) : 1;
  return (k >= 0.3 && k <= 0.5) || 'the book has too much space above it: ' + rule.trim();
});

/* The book has the same space above and below it. The space above depends on how much room the title page
   leaves at its foot, which changes with the window, so the page measures it and gives the book the same space
   below, before the instrument. Without a script the CSS fallback is close. */
t.check('the book has the same space above and below it', function () {
  const rule = (css.match(/\n\s*\.contents\s*\{([^}]*)\}/) || ['', ''])[1];
  const bad = [];
  if (!/padding-bottom:\s*var\(--book-below,/.test(rule)) { bad.push('the space below the book is not set from the space above it'); }
  if (!/--book-below/.test(js) || !/function evenBook\(/.test(js)) { bad.push('nothing measures the space above the book'); }
  return bad.length === 0 || bad.join('; ');
});

/* The author's and the Atlas's text start on the same column as the key terms' definitions, and run no wider. */
t.check('the author and the Atlas read on the same column as the key terms', function () {
  const gloss = (css.match(/\.js \.glossary dd\s*\{([^}]*)\}/) || ['', ''])[1], who = (css.match(/\n\s*\.who-body\s*\{([^}]*)\}/) || ['', ''])[1];
  const col = function (r) { return (r.match(/grid-column:\s*([^;]+);/) || ['', ''])[1].trim(); };
  return (col(who) === col(gloss) && /max-width:\s*calc\(\s*27\s*\*\s*1\.4375rem\s*\)/.test(who)) || 'key terms: ' + col(gloss) + '; author: ' + col(who) + ' ' + who.trim();
});

/* The panel and the key let the drawing show through, softened enough that their text stays readable, in both
   themes. */
t.check('the instrument\'s panel and key let the drawing show through', function () {
  const alphas = (css.match(/--panel:\s*rgba\([^)]*?,\s*([\d.]+)\)/g) || []).map(function (m) { return parseFloat(m.match(/,\s*([\d.]+)\)$/)[1]); });
  const rule = (css.match(/\.inst-side, \.inst-key, \.inst-view\s*\{([^}]*)\}/) || ['', ''])[1];
  const bad = [];
  if (alphas.length !== 2 || alphas.some(function (a) { return a < 0.6 || a > 0.85; })) { bad.push('panel opacity ' + alphas.join(' / ')); }
  if (!/backdrop-filter:\s*blur\(/.test(rule)) { bad.push('nothing softens the drawing behind the text'); }
  return bad.length === 0 || bad.join('; ');
});

/* On a phone the title page's drawing sits beside the stacked title, as tall as it. */
t.check('on a phone the title page drawing is small and sits beside the title', function () {
  const phone = (css.match(/@media \(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const rule = (phone.match(/\.book-drawing\s*\{([^}]*)\}/) || ['', ''])[1];
  const bad = [];
  if (!/position:\s*absolute/.test(rule) || !/right:\s*0/.test(rule)) { bad.push('the drawing does not sit at the right of the title'); }
  if (!/width:\s*min\(\s*calc\(\s*2\.37\s*\*\s*var\(--title\)\s*\)/.test(rule)) { bad.push('the drawing is not sized to the title'); }
  if (!/\.book\s*\{[^}]*position:\s*relative/.test(phone)) { bad.push('the title page does not hold the drawing'); }
  return bad.length === 0 || bad.join('; ') + ': ' + rule.trim();
});

/* On a phone the contents roll up behind one button. The list sits in a <details>: open in the markup, so it
   shows everywhere without a script; on a phone the page closes it and its summary, "Contents", is the button.
   On a wide screen the summary is hidden and the list stays open under the heading. */
t.check('on a phone the contents roll up behind a Contents button', function () {
  const toc = (html.match(/<div class="toc">[\s\S]*?<\/div>/) || [''])[0];
  const phone = (css.match(/@media \(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const bad = [];
  if (!/<details class="toc-fold"[^>]*\bopen\b[^>]*>\s*<summary[^>]*>Contents<\/summary>\s*<ol/.test(toc)) { bad.push('the list is not in an open <details> with a Contents summary'); }
  if (!/\.toc-fold > summary\s*\{[^}]*display:\s*none/.test(css)) { bad.push('the summary shows on a wide screen'); }
  if (!/\.toc h2\s*\{[^}]*display:\s*none/.test(phone) || !/\.toc-fold > summary\s*\{[^}]*display:\s*(flex|block)/.test(phone)) { bad.push('on a phone the heading still shows, or the button does not'); }
  if (!/function foldContents\(/.test(js)) { bad.push('nothing closes the contents on a phone'); }
  return bad.length === 0 || bad.join('; ');
});

/* On a phone the lenses and the links each fold behind a button. Each part of the key has a button that only a
   phone shows, named for its part; the part starts folded on a phone and opens on a tap. Its switch stays beside
   it, so colour and lines can be set while folded. */
t.check('on a phone the lenses and the links each fold behind their own button', function () {
  const key = (html.match(/<div class="inst-key"[\s\S]*?<\/section>/) || [''])[0];
  const phone = (css.match(/@media \(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const bad = [];
  ['Lenses', 'Links'].forEach(function (n) {
    if (!new RegExp('<button type="button" class="inst-fold" aria-expanded="true" aria-controls="[a-z-]+">' + n + '<').test(key)) { bad.push('no fold button for ' + n); }
  });
  if (!/\.inst-fold\s*\{[^}]*display:\s*none/.test(css)) { bad.push('the fold buttons show on a wide screen'); }
  if (!/\.inst-key-part\.is-folded/.test(phone) || !/\.inst-fold\s*\{[^}]*display:\s*flex/.test(phone)) { bad.push('on a phone nothing folds'); }
  if (!/function foldKey\(/.test(js)) { bad.push('nothing folds the key on a phone'); }
  return bad.length === 0 || bad.join('; ');
});

/* On a phone the section opens showing the whole corner across the screen's width, and two fingers zoom it,
   between that and five times closer. No buttons: wider screens still read it at one size. */
t.check('on a phone the section fits the width and pinches to zoom', function () {
  const phone = (css.match(/@media \(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const bad = [];
  if (!/\.inst:not\(\.view-chord\) \.inst-sheet\s*\{[^}]*aspect-ratio:\s*1200\s*\/\s*706\.67/.test(phone)) { bad.push('the section does not fit the phone\'s width'); }
  if (!/function pinch\(/.test(js) || !/ZOOM_MAX = 5\b/.test(js)) { bad.push('no pinch to zoom, up to five times'); }
  if (!/sc\.zoom/.test(js) || !/view-chord/.test(js)) { bad.push('the scale does not carry the zoom, or the page does not know which view shows'); }
  return bad.length === 0 || bad.join('; ');
});

/* On a phone the whole corner shows small dots and no names until two fingers bring it closer (names return
   from twice as close, and dots and lines grow back to full size by three times); the node in hand and its
   neighbours are always named. The chord takes a square sheet. The switch between views is a small control above
   the drawing, wherever the key has dissolved into the flow (narrower than 1180px), not on a phone alone. */
t.check('on a phone the diagram starts quiet and grows as it is zoomed; the view switch is small', function () {
  const phone = (css.match(/@media \(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const bad = [];
  if (!/function ink\(/.test(js) || !/NAMES_AT = 2\b/.test(js)) { bad.push('the dots and names do not answer to the zoom'); }
  if (!/\.inst\.view-chord \.inst-sheet\s*\{[^}]*aspect-ratio:\s*1\b/.test(phone)) { bad.push('the chord does not take a square sheet'); }
  const flow = (css.match(/@media \(max-width:\s*1179px\)\s*\{([\s\S]*?)\n  \}/) || ['', ''])[1];
  const view = (flow.match(/\.inst-view button\s*\{([^}]*)\}/) || ['', ''])[1];
  if (!/height:\s*3[0-6]px/.test(view) || !/\.inst-view\s*\{[^}]*order:\s*0/.test(flow)) { bad.push('the view switch is not a small control above the drawing'); }
  if (!/\.inst-sheet\s*\{[^}]*transition-property:\s*none/.test(css)) { bad.push('the sheet\'s size can transition, so a view fitted on the switch reads it stale'); }
  if (/--ink['"]?\s*,\s*f2\(ink/.test(js) || !/--fine/.test(css)) { bad.push('the stroke factor is not carried by --fine'); }
  if (!/function pickNear\(/.test(js) || !/function pt\(/.test(js)) { bad.push('taps do not take the nearest node, or type shrinks with the dots'); }
  if (!/\.inst-hint\s*\{[^}]*display:\s*none/.test(css) || !/\.inst-hint\s*\{[^}]*display:\s*block/.test(phone)) { bad.push('the word on zooming shows somewhere other than a phone'); }
  return bad.length === 0 || bad.join('; ');
});

t.check('no opening passage from the Introduction on the page', function () {
  return (sectionOf('reading') === '' && html.indexOf('class="passage"') === -1 && html.indexOf('id="reading"') === -1) || 'the opening passage is still on the page';
});

/* The cover, the contents and Read the sample follow the title page, before the instrument. */
t.check('the book follows the title page: cover, contents and the sample come before the instrument', function () {
  const at = function (id) { return html.indexOf('id="' + id + '"'); };
  return (at('book') < at('contents') && at('contents') < at('translationship')) || 'the contents do not sit between the title page and the instrument';
});

t.check('the sample and the Atlas are still one step away, from the header and from the page', function () {
  return (/data-open-reader/.test(header) && /data-open-reader/.test(sectionOf('contents')) && /urbanintelligence\.app/.test(sectionOf('author'))) ||
    'expected a way into the sample in the header and the contents, and the Atlas link in the author section';
});

/* ── the instrument ────────────────────────────────────────── */
/* Translationship: the section through the Phoenix corner and the chord of the whole Atlas, one instrument.
   It replaced Figure 1. The drawing is a gray underlay; lenses colour nodes placed on it; links come from
   the Atlas for Urban Intelligence. */
t.group('Translationship, the drawing');

const inst = (html.match(/<section\b[^>]*\bid="translationship"[^>]*>[\s\S]*?<\/section>/) || [''])[0];
const sheet = (inst.match(/<svg\b[^>]*\bid="inst-section"[\s\S]*?<\/svg>/) || [''])[0];
const LENS_IDS = ['bio-physical', 'observable-reality', 'cyber-physical', 'logic-knowledge',
  'agentic-intelligence', 'socio-economic', 'governance'];
const group = function (cls) {
  // every top-level <g class="cls" ...> ... </g> in the drawing (groups are not nested)
  return sheet.match(new RegExp('<g class="(?:[^"]* )?' + cls + '(?: [^"]*)?"[^>]*>[\\s\\S]*?</g>', 'g')) || [];
};
const segments = function (groups) {
  return groups.reduce(function (n, g) {
    return n + ((g.match(/ d="[^"]*"/g) || []).join('').match(/[MLHVCQAZmlhvcqaz]/g) || []).length;
  }, 0);
};

t.check('the instrument is a section of the one page, named Translationship', function () {
  const title = (inst.match(/<h2\b[^>]*\bid="inst-title"[^>]*>([\s\S]*?)<\/h2>/) || [, ''])[1];
  return (inst.length > 0 && norm(stripTags(title)) === 'Translationship') || 'no <section id="translationship"> with an <h2 id="inst-title">Translationship</h2>';
});

t.check('the drawing is generated by scripts/figure.js, between sync markers', function () {
  return (/<!-- sync:figure -->/.test(sheet) && /<!-- \/sync:figure -->/.test(sheet)) || 'no sync:figure markers inside the section drawing';
});

t.check('the drawing is the underlay alone: lenses are nodes now, not drawn layers', function () {
  const base = group('sc-base').length, old = group('sc-l').length + group('sc-thread').length;
  return (base > 0 && old === 0) || base + ' base group(s), ' + old + ' lens or thread layer(s) left over from Figure 1';
});

t.check('no broken lines: nothing in the drawing or the instrument is dashed or dotted', function () {
  const inMarkup = (inst.match(/stroke-dasharray/g) || []).length;
  const inCss = (css.match(/[^{}]*\.(?:sc-|inst)[^{}]*\{[^}]*stroke-dasharray[^}]*\}/g) || []).length;
  return (inMarkup === 0 && inCss === 0) || inMarkup + ' in the instrument, ' + inCss + ' rule(s) in the stylesheet';
});

t.check('fidelity floor: the drawing holds at least 10,000 line segments, the second pass included', function () {
  const n = segments(group('sc-base'));
  return n >= 10000 || n + ' segments';
});

t.check('objects in the drawing are still tagged by lens, and take its colour when it is the only lens on', function () {
  const want = ['bio-physical', 'observable-reality', 'cyber-physical', 'socio-economic', 'governance'];
  const missing = want.filter(function (id) { return !new RegExp('<g class="sc-base sc-o" data-l="' + id + '"').test(sheet); });
  if (missing.length) { return 'nothing in the drawing is tagged for: ' + missing.join(', '); }
  const solo = /\.inst-svg\[data-solo\] \.sc-o\.is-on path\s*\{[^}]*stroke:\s*var\(--lens\)/.test(css);
  return solo || 'no rule colours a tagged object when its lens is alone';
});

t.check('the drawing carries no words: names are set by the instrument, in ink', function () {
  const stray = (sheet.match(/<text\b/g) || []).length;
  const ink = /\.inst-label\s*\{[^}]*fill:\s*var\(--ink\)/.test(css);
  return (stray === 0 && ink) || stray + ' label(s) in the static drawing; labels in ink: ' + ink;
});

t.check('the underlay is gray: it steps back so nodes and links can be read', function () {
  const token = /--under:\s*#[0-9a-fA-F]{6}/.test(css);
  const used = /\.inst-under \.sc-base path\s*\{[^}]*stroke:\s*var\(--under\)/.test(css);
  return (token && used) || 'expected an --under token and .inst-under .sc-base path to use it';
});

t.check('the drawing stays under 190 KB', function () {
  return sheet.length <= 190000 || Math.round(sheet.length / 1024) + ' KB';
});

t.check('the page stays one file under 700 KB', function () {
  return html.length <= 700000 || Math.round(html.length / 1024) + ' KB';
});

/* ── the instrument: controls ──────────────────────────────── */
t.group('Translationship, the controls');

const controls = function (attr) { return inst.match(new RegExp('<button\\b[^>]*\\b' + attr + '="[^"]+"[^>]*>', 'g')) || []; };
const values = function (attr) { return controls(attr).map(function (c) { return (c.match(new RegExp(attr + '="([^"]+)"')) || [])[1]; }); };

t.check('two views of one instrument: the section and the chord', function () {
  const v = values('data-view');
  const stated = controls('data-view').every(function (c) { return /aria-pressed="(?:true|false)"/.test(c); });
  const chord = /<svg\b[^>]*\bid="inst-chord"/.test(inst);
  return (v.join() === 'section,chord' && stated && chord) || 'views: ' + v.join() + ', stated: ' + stated + ', chord drawing: ' + chord;
});

t.check('lenses and links are two switches, so either can be seen alone or both together', function () {
  const sw = inst.match(/<button\b[^>]*role="switch"[^>]*>/g) || [];
  const ids = sw.map(function (s) { return (s.match(/\bid="([^"]+)"/) || [])[1]; });
  const stated = sw.every(function (s) { return /aria-checked="(?:true|false)"/.test(s); });
  return (ids.join() === 'inst-lenses,inst-links' && stated) || 'switches: ' + ids.join() + ', stated: ' + stated;
});

t.check('eight conducting types, judgment among them, each a filter', function () {
  const v = values('data-type');
  const names = (inst.match(/<button\b[^>]*data-type="[^"]+"[^>]*>[\s\S]*?<\/button>/g) || []).map(function (b) { return norm(stripTags(b)).replace(/\s*\d[\d,]*$/, ''); });
  return (v.join('') === 'EMDCIVRJ' && names.join() === 'Energy,Memory,Data,Constraint,Intent,Validation,Reasoning,Judgment') || 'types: ' + v.join('') + ' named ' + names.join();
});

t.check('the three operations filter the links', function () {
  const v = values('data-op');
  const names = (inst.match(/<button\b[^>]*data-op="[^"]+"[^>]*>[\s\S]*?<\/button>/g) || []).map(function (b) { return norm(stripTags(b)); });
  return (v.join('') === 'ASN' && names.join() === 'Amplify,Suppress,Neutralize') || 'operations: ' + v.join('') + ' named ' + names.join();
});

/* The instrument is the drawing, the key, and the node in hand: no contents list or place line in the panel, no
   find field, no zoom buttons. */
t.check('the panel opens on the title and the definition: no contents list, no place line', function () {
  const left = ['data-chapter', 'inst-toc', 'inst-place', 'inst-step'].filter(function (x) { return html.indexOf(x) !== -1; });
  return left.length === 0 || 'still on the page: ' + left.join(', ');
});

t.check('no find field and no zoom buttons: on a wide screen the drawing is read at one size', function () {
  const left = ['inst-find', 'inst-zoom', 'id="inst-in"', 'id="inst-out"', 'inst-reset'].filter(function (x) { return html.indexOf(x) !== -1; });
  if (/function zoomBy\(/.test(js)) { left.push('zoomBy()'); }
  return left.length === 0 || 'still on the page: ' + left.join(', ');
});

/* With no field to type a name into, the keyboard has to reach the nodes themselves: the drawing is one
   tab stop, and the arrow keys walk from node to node. So each view is a group, not an image. */
t.check('the keyboard walks the nodes: one tab stop in the drawing, then the arrow keys', function () {
  return (/function walk\(/.test(js) && /setAttribute\('tabindex', '0'\)/.test(js) && /ArrowRight/.test(js)) || 'expected walk(), a node with tabindex 0, and arrow keys';
});

/* An SVG <title> names a drawing, and the browser also shows it as a tooltip wherever the pointer rests.
   On an instrument that is read by pointing, that tooltip sits on the drawing. So the views are named
   by attribute, and described by <desc>, which raises no tooltip. */
t.check('resting the pointer on the drawing raises no tooltip: the views carry no <title>', function () {
  return !/<title\b/.test(inst) || 'a <title> inside the instrument will show as a tooltip';
});

/* A fan palm carries a round head: living fronds all the way round, the lowest hanging against the
   trunk. Drawn with fronds over the top only, it reads as a palm cut in half. */
t.check('the fan palm has a whole crown: living fronds all the way round', function () {
  const K = require('../scripts/figure-kit.js');
  const out = K.fanPalm(new K.Layer(), 0, 0, 200, K.rng(7), {});
  const dirs = ((out && out.fronds) || []).map(function (a) { return ((a % 360) + 360) % 360; }).sort(function (x, y) { return x - y; });
  if (dirs.length < 8) { return 'fanPalm() does not report its fronds'; }
  let gap = 360 - dirs[dirs.length - 1] + dirs[0];
  for (let i = 1; i < dirs.length; i++) { gap = Math.max(gap, dirs[i] - dirs[i - 1]); }
  return gap <= 60 || 'the widest gap between fronds is ' + Math.round(gap) + ' degrees';
});

/* The palm on this corner is a Mexican fan palm, drawn from a photograph of one:
   a very tall, slim, ringed trunk; a small, open, shaggy crown; long stems; blades whose tips hang; the lowest
   fronds hanging against the trunk; a short skirt of dead fronds under the crown. A round ball of fans is not it. */
t.check('the palm is a Mexican fan palm: a small shaggy crown on a tall, slim, ringed trunk', function () {
  const K = require('../scripts/figure-kit.js');
  const out = K.fanPalm(new K.Layer(), 0, 0, 208, K.rng(7), { lean: 5 }) || {};
  const n = (out.fronds || []).length, bad = [];
  if (!(out.width >= 0.2 * 208 && out.width <= 0.36 * 208)) { bad.push('the crown is ' + (out.width === undefined ? 'not measured' : Math.round(out.width) + ' wide on a trunk of 208')); }
  if (!(out.hang >= 4)) { bad.push((out.hang || 0) + ' fronds hang below the top of the trunk'); }
  if (!(out.droop >= 0.6 * n)) { bad.push((out.droop || 0) + ' of ' + n + ' blades let their tips hang'); }
  if (!(out.rings >= 12)) { bad.push((out.rings || 0) + ' ring scars drawn where the underlay shows them'); }
  if (!out.skirt) { bad.push('no skirt of dead fronds'); }
  return bad.length === 0 || bad.join('; ');
});

/* One random sequence runs through the whole drawing. The palm has always taken 136 numbers from it,
   and must go on taking 136, or every plant, person and hatch drawn after it moves. */
t.check('the palm takes the same count of numbers from the drawing\'s sequence as it always has', function () {
  const K = require('../scripts/figure-kit.js');
  const base = K.rng(7);
  let n = 0;
  const r = function () { n++; return base(); };
  r.in = function (lo, hi) { n++; return base.in(lo, hi); };
  r.pick = function (arr) { n++; return base.pick(arr); };
  K.fanPalm(new K.Layer(), 0, 0, 208, r, { lean: 5 });
  return n === 136 || 'it took ' + n;
});

t.check('each view is a named group, so the nodes inside it are reachable', function () {
  const bad = ['inst-section', 'inst-chord'].filter(function (id) {
    const tag = (html.match(new RegExp('<svg\\b[^>]*\\bid="' + id + '"[^>]*>')) || [''])[0];
    return !(/role="group"/.test(tag) && /aria-label(ledby)?="/.test(tag));
  });
  return bad.length === 0 || 'not a named group: ' + bad.join(', ');
});

/* The key is a slim column at the side of the drawing, set small, and it holds every control:
   the switch between the two views first, then the lenses, then the links. */
t.check('the key is narrow: no wider than 200px at full size', function () {
  const m = css.match(/\.inst-key\s*\{[^}]*\bwidth:\s*(?:max\(\d+px,\s*)?calc\(var\(--k\) \* (\d+)px\)/);
  return (m && +m[1] <= 200) || 'the key is ' + (m ? m[1] + 'px wide' : 'not sized by --k');
});

t.check('the key is set small: 11px or less at full size', function () {
  const m = css.match(/\.inst-key\s*\{[^}]*font-size:\s*(?:max\([\d.]+px,\s*)?calc\(var\(--k\) \* ([\d.]+)px\)/);
  return (m && +m[1] <= 11) || 'the key\'s text is ' + (m ? m[1] + 'px' : 'not set');
});

t.check('the switch between section and chord sits at the top of the key', function () {
  const at = inst.indexOf('class="inst-key"');
  const key = at === -1 ? '' : inst.slice(at);
  const view = key.indexOf('data-view='), lens = key.indexOf('data-lens=');
  return (at !== -1 && inst.indexOf('data-view=') > at && view !== -1 && view < lens) || 'the view switch is not the first thing in the key';
});

/* The two views are one instrument. What is in hand in one is in hand in the other: the node, the
   lenses, the link types, the operations. Only the Links switch is kept for each view, because the
   two begin differently: the section opens clean, the chord opens with every line on. */
t.check('the chord begins with all its lines on; the section begins without', function () {
  return /links:\s*\{\s*section:\s*false,\s*chord:\s*true\s*\}/.test(js) || 'expected links: { section: false, chord: true } in the instrument\'s state';
});

t.check('a node in hand stays in hand when the view changes, even where the other view cannot draw it', function () {
  const dropped = /if \(state\.sel && !cur\(\)\.of\[state\.sel\]\) \{ state\.sel = null; \}/.test(js);
  return (!dropped && /function elsewhere\(/.test(js)) || (dropped ? 'changing the view still lets go of a node the other view does not have' : 'no elsewhere() panel for a node the view cannot draw');
});

t.check('conduction has a direction: a focused link is drawn wide at its conductor and to a point at its receiver', function () {
  return /function wedge\(/.test(js) || 'no wedge() in the page script';
});

/* The site has a light and a dark version, and the instrument is part of the site. It takes the page's
   paper and ink, and keeps a light and a dark value for everything that is its own. */
t.check('the instrument follows the theme: the page\'s paper and ink, and its own tokens set for light and for dark', function () {
  const light = cssBlock('.inst'), dark = cssBlock('html[data-theme="dark"] .inst');
  const forced = /--(?:paper|ink|text|dim|rule):/.test(light);
  const paper = /background:\s*var\(--paper\)/.test(light);
  const own = ['under', 'link', 'panel'].filter(function (n) {
    const re = new RegExp('--' + n + ':');
    return !(re.test(light) && re.test(dark));
  });
  if (forced) { return '.inst sets its own paper or ink, so it cannot follow the theme'; }
  if (!paper) { return '.inst does not use the page\'s paper'; }
  return own.length === 0 || 'no light and dark value for: ' + own.join(', ');
});

t.check('a wash is a marker on white and a glow on black: nothing multiplies in the dark theme', function () {
  return /html\[data-theme="dark"\] \.inst-wash path\s*\{[^}]*mix-blend-mode:\s*(?:normal|screen)/.test(css) ||
    'expected html[data-theme="dark"] .inst-wash path to set mix-blend-mode to normal or screen';
});

/* ── the instrument: data ──────────────────────────────────── */
t.group('Translationship, the data');

const dataBlock = (html.match(/<!-- sync:atlas -->\s*<script type="application\/json" id="inst-data">([\s\S]*?)<\/script>\s*<!-- \/sync:atlas -->/) || [])[1] || '';
let data = null;
try { data = JSON.parse(dataBlock); } catch (e) { data = null; }
const need = function (fn) { return function () { return data ? fn() : 'no data block between sync:atlas markers, or it does not parse'; }; };
const atlasIds = function () { return data.nodes.map(function (n) { return n[0]; }); };

t.check('a pinned snapshot of the Atlas: 244 nodes, 1,187 links, seven lenses, eight types, three operations', need(function () {
  const ok = data.nodes.length === 244 && data.links.length === 1187 && data.lenses.length === 7 && data.types.length === 8 && data.ops.length === 3;
  const pinned = data.source && /Atlas-for-Urban-Intelligence/.test(data.source.repo || '') && /^[0-9a-f]{7,40}$/.test(data.source.commit || '');
  return (ok && pinned) || data.nodes.length + ' nodes, ' + data.links.length + ' links, ' + data.lenses.length + ' lenses, ' + data.types.length + ' types, ' + data.ops.length + ' operations; pinned: ' + !!pinned;
}));

t.check('every link has a conductor, a receiver, a type and an operation the Atlas knows', need(function () {
  const types = data.types.map(function (x) { return x[0]; }), ops = data.ops.map(function (x) { return x[0]; });
  const bad = data.links.filter(function (l) { return !(data.nodes[l[0]] && data.nodes[l[1]] && types.indexOf(l[2]) !== -1 && ops.indexOf(l[3]) !== -1); });
  return bad.length === 0 || bad.length + ' malformed link(s)';
}));

t.check('sixty Atlas nodes are placed on the corner, inside the sheet', need(function () {
  const ids = atlasIds(), keys = Object.keys(data.place);
  const unknown = keys.filter(function (k) { return ids.indexOf(k) === -1; });
  const off = keys.filter(function (k) { const p = data.place[k]; return !(p[0] >= 0 && p[0] <= 1200 && p[1] >= -146 && p[1] <= 560); });
  return (keys.length === 60 && unknown.length === 0 && off.length === 0) || keys.length + ' placed, ' + unknown.length + ' not in the Atlas, ' + off.length + ' off the sheet';
}));

t.check('links on the corner are taken from the Atlas, never authored: 161 have both ends placed', need(function () {
  const ids = atlasIds();
  const n = data.links.filter(function (l) { return data.place[ids[l[0]]] && data.place[ids[l[1]]]; }).length;
  return n === 161 || n + ' links';
}));

/* No node's name may lie over another node's dot. Checked from content/section.json with the instrument's own
   label geometry, at the label sizes a laptop and a large screen give. */
t.check('no node\'s name covers another node on the corner', function () {
  const S = JSON.parse(read('content/section.json'));
  const SIDE = { right: 'r', left: 'l', above: 't', below: 'b' };
  const all = Object.keys(S.place).map(function (k) { const v = S.place[k]; return { n: k, x: v.x, y: v.y, side: SIDE[v.label] || (v.kind === 'elsewhere' ? 't' : 'r') }; })
    .concat(S.satellites.map(function (v) { return { n: v.label, x: v.x, y: v.y, side: SIDE[v.label_side] || 'r' }; }));
  const hits = {};
  [8, 10].forEach(function (fs) {
    all.forEach(function (a) {
      const r = 4.5, o = r + fs * 0.54, w = a.n.length * fs * 0.6;
      let x, y, x0;
      if (a.side === 'r') { x = a.x + o; y = a.y + fs * 0.36; x0 = x; }
      else if (a.side === 'l') { x = a.x - o; y = a.y + fs * 0.36; x0 = x - w; }
      else if (a.side === 't') { y = a.y - o - fs * 0.06; x0 = a.x - w / 2; }
      else { y = a.y + o + fs * 0.78; x0 = a.x - w / 2; }
      const box = [x0, y - fs * 0.85, x0 + w, y + fs * 0.3];
      all.forEach(function (b) {
        if (b !== a && b.x + r > box[0] && b.x - r < box[2] && b.y + r > box[1] && b.y - r < box[3]) { hits[a.n + ' covers ' + b.n] = true; }
      });
    });
  });
  const list = Object.keys(hits);
  return list.length === 0 || list.join('; ');
});

t.check('what the corner requires and the Atlas lacks is drafted and says so: two satellites, twenty-seven links', need(function () {
  const ids = atlasIds(), d = data.drafts || { nodes: [], links: [] };
  const own = d.nodes.map(function (n) { return n[0]; });
  const clash = own.filter(function (id) { return ids.indexOf(id) !== -1; });
  const onCorner = function (id) { return own.indexOf(id) !== -1 || !!data.place[id]; };
  const loose = d.links.filter(function (l) { return !(onCorner(l[0]) && onCorner(l[1])); });
  const held = {};
  data.links.forEach(function (l) { held[ids[l[0]] + '>' + ids[l[1]] + '>' + l[2]] = true; });
  const twice = d.links.filter(function (l) { return held[l[0] + '>' + l[1] + '>' + l[2]]; });
  return (d.nodes.length === 2 && d.links.length === 27 && clash.length === 0 && loose.length === 0 && twice.length === 0) ||
    d.nodes.length + ' drafted node(s), ' + d.links.length + ' drafted link(s), ' + clash.length + ' id clash(es), ' + loose.length +
    ' with an end that is not on the corner, ' + twice.length + ' the Atlas already holds';
}));

/* Nothing on the corner has 0 receivers or 0 conductors. Everything on it receives from something and conducts
   to something: in the Atlas, or by a link drafted for the corner. */
t.check('nothing on the corner receives nothing, and nothing conducts nothing', need(function () {
  const ids = atlasIds(), d = data.drafts || { nodes: [], links: [] };
  const inn = {}, out = {};
  data.links.forEach(function (l) { out[ids[l[0]]] = (out[ids[l[0]]] || 0) + 1; inn[ids[l[1]]] = (inn[ids[l[1]]] || 0) + 1; });
  d.links.forEach(function (l) { out[l[0]] = (out[l[0]] || 0) + 1; inn[l[1]] = (inn[l[1]] || 0) + 1; });
  const name = {}; data.nodes.forEach(function (n) { name[n[0]] = n[1]; }); d.nodes.forEach(function (n) { name[n[0]] = n[1]; });
  const all = Object.keys(data.place).concat(d.nodes.map(function (n) { return n[0]; }));
  const bad = all.filter(function (id) { return !inn[id] || !out[id]; }).map(function (id) { return name[id] + (inn[id] ? '' : ' receives 0') + (out[id] ? '' : ' conducts 0'); });
  return (all.length === 62 && bad.length === 0) || all.length + ' on the corner; ' + bad.join(', ');
}));

/* A satellite is not only read from the ground or only heard on it. Each one receives what keeps it flying
   (the sun, the uplink, the licence) and conducts what the corner uses. */
t.check('each satellite receives more than one kind of content, and conducts', need(function () {
  const d = data.drafts || { nodes: [], links: [] };
  const bad = d.nodes.filter(function (n) {
    const kinds = {}; let out = 0;
    d.links.forEach(function (l) { if (l[1] === n[0]) { kinds[l[2]] = true; } if (l[0] === n[0]) { out++; } });
    return Object.keys(kinds).length < 2 || out < 1;
  }).map(function (n) { return n[1]; });
  return bad.length === 0 || bad.join(', ');
}));

/* The section draws a link only when both its ends are on the corner, and the chord draws only the Atlas.
   So a node can receive or conduct where this view cannot show it. The panel counts those too and leads to them:
   a node never reads "Receives 0" because its conductors stand beyond the corner. */
t.check('the panel counts the links this view cannot draw, and leads to the view that can', function () {
  const want = [/beyond this corner/, /drafted for the corner/, /\.inA\b/, /\.outA\b/, /Drafted, not in the Atlas yet/];
  const miss = want.filter(function (w) { return !w.test(js); }).map(String);
  const stale = /Operation not set/.test(js);
  return (miss.length === 0 && !stale) || 'missing: ' + miss.join(', ') + (stale ? '; drafted links are still grouped as "Operation not set"' : '');
});

t.check('a parcel is part of governance, where it meets the dirt; setbacks, height and parking are governance informed by logic', need(function () {
  const by = {}; data.nodes.forEach(function (n) { by[n[1]] = n[0]; });
  const ring = function (label) { const p = data.place[by[label]]; return p && p[2] === 's' ? p[4] : null; };
  const got = ['Parcels', 'Setbacks', 'Height Limits', 'Parking Requirements'].map(ring);
  return got.join() === '1,3,3,3' || 'rings: ' + got.join();
}));

t.check('the book\'s contents drive the instrument: the Introduction and ten chapters, in order', need(function () {
  const want = ['Introduction', 'Earth Memory', 'Dirt Lines', 'Space Sensing', 'Code as Code', 'New Ecologies', 'Inheritance',
    'The Rules We Wear', 'Total Translation', 'Useful Tools', 'From Parcel to Planet'];
  const got = (data.chapters || []).map(function (c) { return c.title; });
  const toc = normSource(read('content/contents.md'));
  const inBook = want.filter(function (w) { return toc.indexOf(w) === -1; });
  return (got.join('|') === want.join('|') && inBook.length === 0) || 'chapters: ' + got.join(', ');
}));

t.check('the data is safe to embed', need(function () {
  return dataBlock.indexOf('<') === -1 || 'the JSON contains a "<"';
}));

/* ── the instrument: colour ────────────────────────────────── */
t.group('Translationship, the colours of the Atlas');

const colour = require('./color');
const ROOT_BLOCK = cssBlock(':root');
const DARK_BLOCK = cssBlock('html[data-theme="dark"]');
const THEMES = [['light', ROOT_BLOCK], ['dark', DARK_BLOCK]];
const pairs = function (list) {
  const out = [];
  for (let i = 0; i < list.length; i++) { for (let j = i + 1; j < list.length; j++) { out.push([list[i], list[j], j === i + 1, LENS_IDS[i] + ' / ' + LENS_IDS[j]]); } }
  return out;
};
/* run a palette check in the light theme and in the dark: fn(line colours, the page's paper) says what is wrong, or nothing */
const eachTheme = function (fn) {
  return function () {
    const bad = [];
    THEMES.forEach(function (th) {
      const list = LENS_IDS.map(function (id) { return hexToken(th[1], 'lens-' + id); });
      if (list.some(function (c) { return !c; })) { bad.push(th[0] + ': palette incomplete'); return; }
      const said = fn(list, hexToken(th[1], 'paper'));
      if (said) { bad.push(th[0] + ': ' + said); }
    });
    return bad.length === 0 || bad.join('; ');
  };
};

const ATLAS_FILE = JSON.parse(read('content/atlas-layers.json'));
const ATLAS = ATLAS_FILE.layers;

t.check('the colours are the Atlas\'s own, read from its source: seven layers and eight link types', function () {
  const layers = ['#8B8682', '#9DACB3', '#C1ED93', '#68D3F0', '#BF7BE6', '#6ECBB1', '#D49174'];
  const types = { E: '#FFD54F', M: '#CE93D8', D: '#4FC3F7', C: '#EF5350', I: '#FF8A65', V: '#81C784', R: '#7986CB', J: '#F48FB1' };
  const l = ATLAS.map(function (x) { return x.color.toUpperCase(); }).join() === layers.join();
  const ty = (ATLAS_FILE.types || []).length === 8 && ATLAS_FILE.types.every(function (x) { return (types[x.k] || '') === x.color.toUpperCase(); });
  return (l && ty) || 'layers match the Atlas source: ' + l + ', link types match: ' + ty;
});

t.check('the page carries the Atlas layer colours exactly, one for each lens', function () {
  const wrong = ATLAS.filter(function (layer) { return (hexToken(ROOT_BLOCK, 'atlas-' + layer.lens) || '').toLowerCase() !== layer.color.toLowerCase(); });
  const order = ATLAS.map(function (layer) { return layer.lens; }).join() === LENS_IDS.join();
  return (ATLAS.length === 7 && order && wrong.length === 0) ||
    (order ? 'not the Atlas colour: ' + wrong.map(function (l) { return l.lens; }).join(', ') : 'content/atlas-layers.json is not in lens order');
});

t.check('every line colour is a step of its Atlas colour, light and dark: the same hue, or a neutral where the Atlas is neutral', eachTheme(function (list) {
  const off = ATLAS.filter(function (layer, i) {
    const a = colour.oklch(layer.color), l = colour.oklch(list[i]);
    if (a.C < 0.03) { return l.C > 0.04; }
    return Math.abs(((a.h - l.h + 540) % 360) - 180) > 8;
  });
  return off.length ? off.map(function (l) { return l.lens; }).join(', ') + ' drifted from the Atlas hue' : '';
}));

t.check('fills are the Atlas colour itself: node dots, washes, the dot beside each lens in the key', function () {
  const dot = /\.inst-node \.dot\s*\{[^}]*fill:\s*var\(--atlas\)/.test(css);
  const wash = /\.inst-wash path\s*\{[^}]*fill:\s*var\(--atlas\)/.test(css);
  const key = /\.inst-dot\s*\{[^}]*background:\s*var\(--atlas\)/.test(css);
  return (dot && wash && key) || 'node dots ' + dot + ', washes ' + wash + ', key dots ' + key;
});

t.check('each of the seven lenses has its own colour, in the light theme and the dark', eachTheme(function (list) {
  return new Set(list).size === 7 ? '' : 'colours repeat';
}));

t.check('every line colour holds as a thin line on the page (3.3:1 or better)', eachTheme(function (list, paper) {
  const weak = list.filter(function (c) { return colour.contrast(c, paper) < 3.3; });
  return weak.length ? weak.join(', ') + ' too faint on ' + paper : '';
}));

/* The Atlas fixes the hues: two neutrals, two greens, a blue. On white, with lines dark enough to
   hold, the widest separation those hues allow is about 12. The floor is 11, and the instrument never
   asks colour to work alone: every lens is named in the key, can be isolated, and its nodes are labelled. */
t.check('any two line colours can be told apart (OKLab difference of 11 or more)', eachTheme(function (list) {
  const close = pairs(list).filter(function (p) { return colour.deltaE(p[0], p[1]) < 11; });
  return close.length ? close.map(function (p) { return p[3] + ' ' + colour.deltaE(p[0], p[1]).toFixed(1); }).join(', ') : '';
}));

t.check('and by a colour-blind reader: 8 or more between neighbouring lenses, never under 6', eachTheme(function (list) {
  const close = pairs(list).filter(function (p) { return colour.deltaECvd(p[0], p[1]) < (p[2] ? 8 : 6); });
  return close.length ? close.map(function (p) { return p[3] + ' ' + colour.deltaECvd(p[0], p[1]).toFixed(1); }).join(', ') : '';
}));

t.check('a lens wears one colour everywhere: its nodes, its row in the key, its objects in the drawing', function () {
  const missing = LENS_IDS.filter(function (id) {
    const rule = (css.match(new RegExp('[^{}]*\\{\\s*--lens:\\s*var\\(--lens-' + id + '\\);\\s*--atlas:\\s*var\\(--atlas-' + id + '\\);?\\s*\\}')) || [''])[0];
    return !(rule.indexOf('.inst [data-lens="' + id + '"]') !== -1 && rule.indexOf('.inst [data-l="' + id + '"]') !== -1);
  });
  return missing.length === 0 || 'not bound: ' + missing.join(', ');
});

t.check('link colours are the Atlas\'s hues too, light and dark, stepped until a thin line holds on the page (3:1 or better)', function () {
  const sets = [['light', cssBlock('.inst'), hexToken(ROOT_BLOCK, 'paper')], ['dark', cssBlock('html[data-theme="dark"] .inst'), hexToken(DARK_BLOCK, 'paper')]];
  const said = [];
  sets.forEach(function (set) {
    const bad = (ATLAS_FILE.types || []).filter(function (ty) {
      const c = hexToken(set[1], 'type-' + ty.k.toLowerCase());
      if (!c || !set[2]) { return true; }
      const a = colour.oklch(ty.color), l = colour.oklch(c);
      return Math.abs(((a.h - l.h + 540) % 360) - 180) > 8 || colour.contrast(c, set[2]) < 3;
    });
    if (bad.length) { said.push(set[0] + ': ' + bad.map(function (ty) { return ty.name; }).join(', ')); }
  });
  return ((ATLAS_FILE.types || []).length === 8 && said.length === 0) || 'missing, off hue, or too faint. ' + said.join('; ');
});

t.check('no bronze in the instrument: bronze is the book\'s line, not a lens or a link', function () {
  const stale = (css.match(/[^{}]*\.inst-(?:node|link|wash|label)[^{}]*\{[^}]*var\(--bronze\)[^}]*\}/g) || []).length;
  return stale === 0 || stale + ' rule(s) use bronze';
});

/* ── access ────────────────────────────────────────────────── */
t.group('Access');

t.check('every button has a name', function () {
  const bad = (body.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) || []).filter(function (b) {
    const label = /aria-label="[^"]+"/.test(b) || /aria-labelledby="[^"]+"/.test(b);
    const text = norm(stripTags(b.replace(/<svg[\s\S]*?<\/svg>/g, ''))).length > 0;
    return !label && !text;
  });
  return bad.length === 0 || bad.length + ' unnamed, first: ' + bad[0].slice(0, 70);
});

t.check('every drawing is either described or hidden from assistive technology', function () {
  const bad = (body.match(/<svg\b[^>]*>/g) || []).filter(function (s) {
    return !/aria-hidden="true"/.test(s) && !(/role="(?:img|group)"/.test(s) && /aria-label(ledby)?="/.test(s));
  });
  return bad.length === 0 || bad.length + ' undescribed, first: ' + bad[0].slice(0, 80);
});

t.check('nodes in the drawing can be reached and named: each is focusable and labelled by the script', function () {
  return (/setAttribute\('aria-label'/.test(js) && /setAttribute\('tabindex'/.test(js)) || 'expected the script to label nodes and make them focusable';
});

t.check('lens controls are buttons to assistive technology and report their state', function () {
  const controls = body.match(/<(?:button|span)\b[^>]*data-lens="[^"]+"[^>]*>/g) || [];
  const good = controls.filter(function (c) {
    const isButton = /^<button/.test(c) || (/role="button"/.test(c) && /tabindex="0"/.test(c));
    return isButton && /aria-pressed="(?:true|false)"/.test(c);
  });
  return (controls.length === 7 && good.length === 7) || good.length + ' of ' + controls.length + ' are operable and stateful';
});

t.check('skip link and landmarks', function () {
  return (/class="skip"/.test(body) && /<main\b[^>]*id="main"/.test(body)) || 'missing skip link or <main id="main">';
});

t.check('reader can be closed and paged from the keyboard', function () {
  return (/id="reader-close"/.test(body) && /ArrowRight/.test(js) && /ArrowLeft/.test(js)) ||
    'expected a close button and arrow-key handling';
});

t.check('paging buttons are never truly disabled (a focused disabled button swallows arrow keys)', function () {
  return !/\.disabled\s*=/.test(js) || 'use aria-disabled so keyboard paging survives the first and last page';
});

/* ── source ──────────────────────────────────────────────── */
t.group('Source');

/* index.html is what is served: one file, nothing to fetch. It is built. Its source is a handful of files a reader
   can open: the markup, the styles, and the script in parts, each part named for what it runs. scripts/sync.js
   joins them and fills in the generated blocks; the sync check below holds index.html to them. */
const SRC = ['src/page.html', 'src/styles.css', 'src/page.js', 'src/instrument.js', 'src/terms.js', 'src/cover.js', 'src/reader.js'];

t.check('the page is built from readable source files', function () {
  const missing = SRC.filter(function (f) { return !exists(f); });
  if (missing.length) { return 'missing: ' + missing.join(', '); }
  const page = read('src/page.html');
  const bad = [];
  SRC.slice(1).forEach(function (f) {
    if (page.indexOf('include ' + f) === -1) { bad.push('src/page.html does not include ' + f); }
    if (html.indexOf(read(f).trim().split('\n')[0]) === -1) { bad.push(f + ' is not in index.html'); }
  });
  if (/@font-face|base64,|id="inst-data"|class="sc-base/.test(page)) { bad.push('src/page.html carries generated material'); }
  if (read('src/styles.css').length < 40000 || read('src/instrument.js').length < 40000) { bad.push('the styles or the instrument are not in their files'); }
  return bad.length === 0 || bad.join('; ');
});

t.check('index.html is in step with its source', function () {
  let out = '';
  try { out = require('child_process').execSync('node scripts/sync.js --check', { cwd: require('path').join(__dirname, '..'), encoding: 'utf8', stdio: 'pipe' }); }
  catch (e) { return 'index.html is stale: run npm run sync'; }
  return /in sync/.test(out) || out.trim();
});

t.done('All structure checks passed.');
