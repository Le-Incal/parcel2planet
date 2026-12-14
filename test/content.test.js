/* Content rules. Run with: npm test

   Two rules hold the page to the book.

   1. Word budget.  The page a visitor lands on stays light.
   2. Provenance.   Every passage of prose on the page is quoted from
                    content/*.md, word for word. The site does not
                    paraphrase the book. */

const {
  read, exists, reporter, norm, stripTags, words, normSource,
  visibleMain, sections, proseBlocks
} = require('./lib');

const html = read('index.html');
const t = reporter('Content');

const BUDGET_PAGE = 700;       // words visible in <main> on load
const BUDGET_SECTION = 200;    // words in any one section
const BUDGET_PARAGRAPH = 95;   // words in any one paragraph
const PROSE_MIN = 9;           // a block this long must be quoted from a source

const SOURCES = ['title', 'preface', 'introduction', 'key-terms', 'contents', 'author'];
const source = {};
SOURCES.forEach(function (name) {
  const p = 'content/' + name + '.md';
  source[name] = exists(p) ? normSource(read(p)) : null;
});

const main = visibleMain(html);

/* ── 1. word budget ────────────────────────────────────────── */
t.group('Word budget');

t.check('page has a <main>', function () { return main !== null || 'no <main> element'; });

t.check('visible words on load <= ' + BUDGET_PAGE, function () {
  const n = words(stripTags(main || ''));
  return n <= BUDGET_PAGE || n + ' words';
});

t.check('no section over ' + BUDGET_SECTION + ' words', function () {
  const over = sections(main || '')
    .map(function (s) { return [s.id, words(stripTags(s.html))]; })
    .filter(function (s) { return s[1] > BUDGET_SECTION; });
  return over.length === 0 || over.map(function (s) { return s[0] + ': ' + s[1]; }).join(', ');
});

t.check('no paragraph over ' + BUDGET_PARAGRAPH + ' words', function () {
  const over = proseBlocks(main || '').filter(function (b) { return words(b.text) > BUDGET_PARAGRAPH; });
  return over.length === 0 || over.length + ' long paragraph(s), first: "' + over[0].text.slice(0, 60) + '..."';
});

/* ── 2. provenance ─────────────────────────────────────────── */
t.group('Provenance');

t.check('manuscript sources are in content/', function () {
  const missing = SOURCES.filter(function (n) { return source[n] === null; });
  return missing.length === 0 || 'missing: ' + missing.map(function (n) { return 'content/' + n + '.md'; }).join(', ');
});

const fullMain = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [, ''])[1]
  .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
  .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
  .replace(/<dialog\b[\s\S]*?<\/dialog>/gi, ' ');
const blocks = proseBlocks(fullMain);

t.check('every prose block names its source', function () {
  const orphans = blocks.filter(function (b) { return words(b.text) >= PROSE_MIN && !b.src; });
  return orphans.length === 0 ||
    orphans.length + ' unsourced, first: "' + orphans[0].text.slice(0, 70) + '..."';
});

t.check('every quoted block matches its source word for word', function () {
  const bad = [];
  blocks.filter(function (b) { return b.src; }).forEach(function (b) {
    const src = source[b.src];
    if (!src) { bad.push('[' + b.src + '?] ' + b.text.slice(0, 50)); return; }
    // An ellipsis marks an honest omission. Each side must still be verbatim.
    b.text.split(/\s*(?:\[…\]|…|\[\.\.\.\])\s*/).forEach(function (piece) {
      const p = piece.trim();
      if (p && src.indexOf(p) === -1) { bad.push('[' + b.src + '] ' + p.slice(0, 70)); }
    });
  });
  return bad.length === 0 || bad.length + ' mismatch(es):\n            ' + bad.slice(0, 5).join('\n            ');
});

t.check('at least ten quoted blocks (the page speaks in the book’s words)', function () {
  const n = blocks.filter(function (b) { return b.src; }).length;
  return n >= 10 || 'only ' + n;
});

/* The introduction beneath the title lives in content/title.md, under the title, the line beneath it and the
   name, and the page carries all of it. */
t.check('the title page opens with the introduction: every paragraph of it, in order, beneath the title', function () {
  const paras = read('content/title.md').split(/\n\s*\n/).map(function (x) { return x.trim(); })
    .filter(function (x) { return x && x.charAt(0) !== '#'; }).map(normSource);
  const book = (html.match(/<section\b[^>]*\bid="book"[^>]*>[\s\S]*?<\/section>/) || [''])[0];
  const onPage = (book.match(/<p\b[^>]*class="intro"[^>]*data-src="title"[^>]*>[\s\S]*?<\/p>/g) || []).map(function (x) { return norm(stripTags(x)); });
  if (paras.length !== 2) { return 'expected two paragraphs under the headings in content/title.md, found ' + paras.length; }
  if (onPage.length !== paras.length) { return 'expected ' + paras.length + ' paragraphs on the title page, found ' + onPage.length; }
  const off = paras.filter(function (x, i) { return x !== onPage[i]; });
  if (off.length) { return 'not word for word: "' + off[0].slice(0, 50) + '..."'; }
  return book.indexOf('<h1') < book.indexOf('class="intro"') || 'the introduction is not beneath the title';
});

/* The line under the title on the title page comes from content/title.md. The book's cover carries the subtitle
   as printed. */
t.check('the line under the title: a way of thinking about the physical and invisible relationships', function () {
  const want = 'A way of thinking about the physical and invisible relationships in the built environment.';
  const book = (html.match(/<section\b[^>]*\bid="book"[^>]*>[\s\S]*?<\/section>/) || [''])[0];
  const sub = norm(stripTags((book.match(/<p\b[^>]*class="subtitle"[^>]*>[\s\S]*?<\/p>/) || [''])[0]));
  const head = (read('content/title.md').match(/^##\s+(.*)$/m) || ['', ''])[1].trim();
  return (sub === normSource(want) && normSource(head) === normSource(want)) || 'the title page says "' + sub + '", content/title.md says "' + head + '"';
});

t.check('the introduction opens with "Every space we inhabit"', function () {
  const want = 'Every space we inhabit is governed by connections: continuous, mutual, and mostly invisible. A thread pulled at any point moves everything it touches.';
  const paras = read('content/title.md').split(/\n\s*\n/).map(function (x) { return x.trim(); })
    .filter(function (x) { return x && x.charAt(0) !== '#'; }).map(normSource);
  return paras[0] === normSource(want) || 'content/title.md opens its introduction with "' + (paras[0] || '').slice(0, 60) + '..."';
});

/* The introduction closes by sending the reader on to the instrument. It is text, not a link: the title page has
   no links. */
t.check('the introduction closes by sending the reader on to the translationship', function () {
  const want = 'Explore the interactive translationship at the bottom of the page to see what’s Invisible, what’s connected, and learn how to recognize it in your own environment.';
  const paras = read('content/title.md').split(/\n\s*\n/).map(function (x) { return x.trim(); })
    .filter(function (x) { return x && x.charAt(0) !== '#'; }).map(normSource);
  return paras[paras.length - 1] === normSource(want) || 'content/title.md closes its introduction with "' + (paras[paras.length - 1] || '').slice(0, 60) + '..."';
});

/* ── 3. the sample in the reader matches the manuscript ────── */
t.group('Sample reader');

const dialog = (html.match(/<dialog\b[^>]*id="reader"[^>]*>([\s\S]*?)<\/dialog>/i) || [])[1] || null;

t.check('reader dialog exists', function () { return dialog !== null || 'no <dialog id="reader">'; });

t.check('sample holds the preface and the introduction, in full and in order', function () {
  if (!dialog) { return 'no reader'; }
  const text = norm(stripTags(dialog));
  let at = 0;
  const missing = [];
  ['preface', 'introduction'].forEach(function (name) {
    const paras = read('content/' + name + '.md').split(/\n\s*\n/)
      .map(function (p) { return normSource(p); })
      .filter(function (p) { return words(p) >= 6; });
    paras.forEach(function (p) {
      const i = text.indexOf(p, at);
      if (i === -1) { missing.push(name + ': "' + p.slice(0, 50) + '..."'); } else { at = i; }
    });
  });
  return missing.length === 0 || missing.length + ' paragraph(s) missing or out of order, first ' + missing[0];
});

t.check('no editorial notes leak into the page', function () {
  return !/\[(AUTHOR|MENTOR) NOTE/.test(html) || 'found a bracketed working note';
});

t.check('index.html is in sync with content/ and assets/fonts/', function () {
  if (!exists('scripts/sync.js')) { return 'scripts/sync.js missing'; }
  const { build } = require('../scripts/sync.js');
  return build(html) === html || 'run: npm run sync';
});

/* ── 4. vocabulary ─────────────────────────────────────────── */
t.group('Framework vocabulary');

const LENSES = ['Bio-Physical', 'Observable Reality', 'Cyber-Physical', 'Logic / Knowledge',
  'Agentic Intelligence', 'Socio-Economic', 'Governance'];

/* The key lists the lenses as the Atlas legend does, Governance at the top and Bio-Physical at the
   bottom, which is also how they sit in the section: rules in the air, earth underfoot. */
t.check('seven lens controls, with the book’s names, in the order of the Atlas legend', function () {
  const found = [];
  const re = /<(?:button|span)\b[^>]*data-lens="[^"]+"[^>]*data-name="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) { found.push(m[1]); }
  return JSON.stringify(found) === JSON.stringify(LENSES.slice().reverse()) || 'found: ' + (found.join(', ') || 'none');
});

const instrument = (html.match(/<section\b[^>]*\bid="translationship"[^>]*>([\s\S]*?)<\/section>/i) || [, ''])[1];

t.check('the instrument opens with the book’s own definition of a translationship', function () {
  const quoted = proseBlocks(instrument).filter(function (b) { return b.src === 'key-terms'; }).map(function (b) { return b.text; });
  return quoted.some(function (q) { return q.indexOf('A continuous, bidirectional, constitutive connection between objects') === 0; }) ||
    'no paragraph in the instrument quotes the Key Terms definition';
});

t.check('each lens speaks in the Introduction’s words when it is the only one on', function () {
  const n = (instrument.match(/<div\b[^>]*class="inst-passage"[^>]*data-for="[^"]+"[^>]*>/g) || []).length;
  const quoted = proseBlocks(instrument).filter(function (b) { return b.src === 'introduction'; }).length;
  return (n === 7 && quoted >= 7) || n + ' lens passage(s), ' + quoted + ' quoted from the Introduction';
});

t.check('eight types of content conduct, judgment the eighth, in the manuscript and on the page', function () {
  const want = 'Eight types of content conduct between objects: energy, memory, data, constraint, intent, validation, reasoning, judgment.';
  const inBook = normSource(read('content/key-terms.md')).indexOf(want) !== -1;
  const onPage = norm(stripTags(fullMain)).indexOf(want) !== -1;
  return (inBook && onPage) || 'in content/key-terms.md: ' + inBook + ', on the page: ' + onPage;
});

['Translationship', 'Amplify', 'Suppress', 'Neutralize', 'Flat Ontology', 'Flat Scale',
  'Focal Length', 'Human Precedence', 'Computable Constraint', 'Total Parcel'].forEach(function (term) {
  t.check('names "' + term + '"', function () {
    return norm(stripTags(fullMain)).toLowerCase().indexOf(term.toLowerCase()) !== -1;
  });
});

t.check('synthetic ecology stays a key concept, named once on the page', function () {
  const n = (norm(stripTags(fullMain)).toLowerCase().match(/synthetic ecolog/g) || []).length;
  return n === 1 || 'found ' + n;
});

t.check('author is credited above the first figure, spelled MertensMeyer', function () {
  const i = html.indexOf('By Kyle MertensMeyer');
  const fig = html.indexOf('id="translationship"');
  if (i === -1 || fig === -1 || i > fig) { return 'byline missing from the title page'; }
  const stray = stripTags(html.replace(/<script[\s\S]*?<\/script>/g, '')).match(/Kyle Mertensmeyer/);
  return !stray || 'found "Kyle Mertensmeyer" (lower-case m)';
});

t.check('the Introduction says prefabricated panels, in the source and in the sample', function () {
  const want = 'a crane lifts prefabricated panels for a four-story multifamily building';
  return ((source.introduction || '').indexOf(want) !== -1 && norm(stripTags(html)).indexOf(want) !== -1) || 'expected "' + want + '"';
});

/* ── 5. house style ────────────────────────────────────────── */
t.group('House style');

t.check('no em dashes', function () {
  const n = (html.match(/—|&mdash;/g) || []).length;
  return n === 0 || 'found ' + n;
});

t.check('no arrows appended to link or button text', function () {
  const m = html.match(/<(a|button)\b[^>]*>[^<]*(→|&rarr;)\s*<\/\1>/);
  return !m || 'found: ' + m[0].slice(0, 60);
});

t.done('All content checks passed.');
