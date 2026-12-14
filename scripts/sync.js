#!/usr/bin/env node
/* Build index.html from its sources. Zero dependencies.

     npm run sync            write index.html
     node scripts/sync.js --check   exit 1 if index.html is stale

   index.html is built, never edited. Its hand-written source is in src/:

     src/page.html       the markup, with an include line (a comment that
                         names the file) wherever a file below is set in
     src/styles.css      the styles
     src/page.js         the page: spacing, folding on a phone, the theme
     src/instrument.js   Translationship, the instrument
     src/terms.js        the key terms, one definition at a time
     src/cover.js        the cover's field of points
     src/reader.js       the sample reader

   The five scripts are parts of one function, in that order, and share its
   scope: page.js defines the helpers the others use.

   Four blocks are generated into the page:

     1. The sample reader's text, between  <!-- sync:sample -->  markers,
        from content/contents.md, preface.md, introduction.md, key-terms.md,
        in the order of the book's own contents page.
     2. The embedded typefaces, between  sync:fonts  markers,
        from assets/fonts/*.woff2.
     3. The drawing under the instrument, between  <!-- sync:figure -->
        markers, drawn by scripts/figure.js.
     4. The instrument's data, between  <!-- sync:atlas -->  markers: the
        pinned snapshot of the Atlas (content/atlas.json), where its nodes sit
        on the corner (content/section.json), the names of lenses, link types
        and operations (content/atlas-layers.json), and the chapters, whose
        titles and lens lines are read from content/contents.md.

   Edit the manuscript in content/. Run sync. The tests then tell you which
   quotations elsewhere on the page no longer match the manuscript. */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* ── small markdown, enough for this manuscript ────────────── */
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function smart(s) {
  return s
    .replace(/(^|[\s(\[])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s(\[])'/g, '$1‘')
    .replace(/'/g, '’');
}

function inline(s) {
  return smart(esc(s.trim()))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function blocks(md) {
  return md.replace(/<!--[\s\S]*?-->/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
}

/* ── the four parts of the sample ──────────────────────────── */
function contents(md) {
  const out = ['<section class="sec" data-sec="contents" data-title="Contents">', '<h2>Contents</h2>', '<ol class="s-toc">'];
  blocks(md).forEach((b) => {
    if (/^#/.test(b)) { return; }
    const lines = b.split('\n').map((l) => l.trim());
    const m = lines[0].match(/^(\d+)\.\s+(.*)$/);
    if (m) {
      out.push('<li><span class="n">' + m[1] + '.</span> <span class="t">' + inline(m[2]) + '</span>' +
        (lines[1] ? ' <span class="l">' + inline(lines[1]) + '</span>' : '') + '</li>');
    } else {
      out.push('<li class="fm"><span class="t">' + inline(lines[0]) + '</span></li>');
    }
  });
  out.push('</ol>', '</section>');
  return out;
}

function keyTerms(md) {
  const out = ['<section class="sec" data-sec="key-terms" data-title="Key Terms">', '<h2>Key Terms</h2>'];
  let open = false;
  const close = () => { if (open) { out.push('</dl>'); open = false; } };
  const term = (dt, dd) => {
    if (!open) { out.push('<dl>'); open = true; }
    out.push('<div class="term"><dt>' + dt + '</dt><dd>' + dd + '</dd></div>');
  };
  blocks(md).forEach((b) => {
    if (/^# /.test(b)) { return; }
    if (/^### /.test(b)) { close(); out.push('<h3>' + inline(b.replace(/^###\s*/, '')) + '</h3>'); return; }
    if (/^\|/.test(b)) {
      b.split('\n').slice(2).forEach((row) => {
        const cells = row.split('|').map((c) => c.trim()).filter(Boolean);
        if (cells.length === 2) { term(inline(cells[0].replace(/\*\*/g, '')), inline(cells[1])); }
      });
      return;
    }
    const lines = b.split('\n');
    const head = lines[0].match(/^\*\*(.+)\*\*$/);
    if (head) { term(inline(head[1]), inline(lines.slice(1).join(' '))); return; }
    close();
    out.push('<p class="note">' + inline(lines.join(' ')) + '</p>');
  });
  close();
  out.push('</section>');
  return out;
}

function prose(md, id) {
  const out = [];
  let first = true;
  let afterBreak = false;
  blocks(md).forEach((b) => {
    const h = b.match(/^#\s+(.*)$/);
    if (h) {
      const parts = h[1].split(':').map((s) => s.trim());
      const title = parts[0].charAt(0) + parts[0].slice(1).toLowerCase();
      out.push('<section class="sec" data-sec="' + id + '" data-title="' + title + '">');
      out.push('<h2>' + title + '</h2>');
      if (parts[1]) { out.push('<p class="sub">' + inline(parts[1]) + '</p>'); }
      return;
    }
    if (/^---+$/.test(b)) { out.push('<hr>'); afterBreak = true; return; }
    const text = b.split('\n').join(' ');
    const epi = first && /^\*[^*].*\*$/.test(text);
    const cls = epi ? ' class="epigraph"' : (first || afterBreak ? ' class="lead"' : '');
    out.push('<p' + cls + '>' + (epi ? inline(text.slice(1, -1)) : inline(text)) + '</p>');
    if (!epi) { first = false; }
    afterBreak = false;
  });
  out.push('</section>');
  return out;
}

function sample() {
  return []
    .concat(contents(read('content/contents.md')))
    .concat(prose(read('content/preface.md'), 'preface'))
    .concat(prose(read('content/introduction.md'), 'introduction'))
    .concat(keyTerms(read('content/key-terms.md')))
    .concat(['<section class="sec s-end" data-sec="end" data-title="">', '<p>End of the sample.</p>', '</section>'])
    .join('\n');
}

/* ── fonts ─────────────────────────────────────────────────── */
const FACES = [
  ['EB Garamond', 400, 'normal', 'eb-garamond-400.woff2'],
  ['EB Garamond', 400, 'italic', 'eb-garamond-400-italic.woff2'],
  ['EB Garamond', 500, 'normal', 'eb-garamond-500.woff2'],
  ['Sora', 400, 'normal', 'sora-400.woff2'],
  ['Sora', 600, 'normal', 'sora-600.woff2'],
  ['JetBrains Mono', 400, 'normal', 'jetbrains-mono-400.woff2']
];

function fonts() {
  return FACES.map((f) => {
    const b64 = fs.readFileSync(path.join(ROOT, 'assets/fonts', f[3])).toString('base64');
    return '@font-face{font-family:"' + f[0] + '";font-weight:' + f[1] + ';font-style:' + f[2] +
      ';font-display:swap;src:url(data:font/woff2;base64,' + b64 + ') format("woff2")}';
  }).join('\n');
}

/* ── the instrument's data ─────────────────────────────────── */
/* One compact block. Nodes and links are arrays, not objects, to keep the page light:
     nodes   [id, label, layer, scale, description]
     links   [conductor, receiver, type, operation, description]   (indices into nodes)
     place   { node id: [x, y, kind, label side, ring] }   kind b: it has a place in the drawing,
             n: it acts from elsewhere, s: filed under Governance on the corner, ringed by the lens it meets
     drafts  what the corner requires and the Atlas does not hold yet */
function atlas() {
  const A = JSON.parse(read('content/atlas.json'));
  const S = JSON.parse(read('content/section.json'));
  const L = JSON.parse(read('content/atlas-layers.json'));
  const lensIds = L.layers.map((l) => l.lens);
  const lensAt = (id) => { const i = lensIds.indexOf(id); if (i === -1) { throw new Error('not a lens: ' + id); } return i; };
  const typeKey = {}; L.types.forEach((t) => { typeKey[t.name] = t.k; });
  const index = {}, byLabel = {};
  A.nodes.forEach((n, i) => { index[n.id] = i; byLabel[n.label] = n; });
  const KIND = { body: 'b', elsewhere: 'n', governance: 's' };
  const SIDE = { right: 'r', left: 'l', above: 't', below: 'b' };

  const place = {};
  Object.keys(S.place).forEach((label) => {
    const n = byLabel[label], p = S.place[label];
    if (!n) { throw new Error('content/section.json places a node the Atlas does not have: ' + label); }
    if (!KIND[p.kind]) { throw new Error('unknown kind for ' + label + ': ' + p.kind); }
    const row = [p.x, p.y, KIND[p.kind], SIDE[p.label] || (p.kind === 'elsewhere' ? 't' : 'r')];
    if (p.kind === 'governance') { row.push(lensAt(p.meets)); }
    place[n.id] = row;
  });

  const draftId = {};
  const draftNodes = S.satellites.map((s) => {
    draftId[s.label] = s.id;
    return [s.id, s.label, lensAt(s.lens), s.x, s.y, SIDE[s.label_side] || 'r'];
  });
  const idOf = (label) => {
    if (draftId[label]) { return draftId[label]; }
    if (byLabel[label] && place[byLabel[label].id]) { return byLabel[label].id; }
    throw new Error('a drafted link ends on a node that is not on the corner: ' + label);
  };
  const draftLinks = S.drafted_links.map((d) => {
    if (!typeKey[d[2]]) { throw new Error('unknown link type: ' + d[2]); }
    return [idOf(d[0]), idOf(d[1]), typeKey[d[2]]];
  });

  /* chapter titles and their lens lines are the book's: read from the contents page */
  const toc = {};
  blocks(read('content/contents.md')).forEach((b) => {
    const lines = b.split('\n').map((l) => l.trim());
    const m = lines[0].match(/^(\d+)\.\s+(.*)$/);
    if (m) { toc[m[2]] = { n: m[1], line: lines[1] || '' }; } else { toc[lines[0].split(':')[0].trim()] = { n: '', line: '' }; }
  });
  const chapters = S.chapters.map((c) => {
    const t = toc[c.title];
    if (!t) { throw new Error('content/section.json names a chapter the contents page does not have: ' + c.title); }
    const out = { n: t.n, title: c.title, line: t.line, lenses: c.lenses.map(lensAt), links: !!c.links, view: c.view };
    if (c.colour) { out.colour = c.colour; }
    return out;
  });

  const data = {
    source: { repo: A.source.repo, commit: A.source.commit, taken: A.source.taken },
    lenses: L.layers.map((l) => [l.lens, l.name]),
    types: L.types.map((t) => [t.k, t.name]),
    ops: L.operations.map((o) => [o.k, o.name]),
    nodes: A.nodes.map((n) => [n.id, n.label, n.layer, n.scale, n.description]),
    links: A.links.map((l) => {
      if (index[l.s] === undefined || index[l.t] === undefined) { throw new Error('link to a node the snapshot does not have: ' + l.s + ' > ' + l.t); }
      return [index[l.s], index[l.t], l.type, l.op, l.description];
    }),
    place: place,
    drafts: { nodes: draftNodes, links: draftLinks },
    chapters: chapters
  };
  return '<script type="application/json" id="inst-data">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
}

/* ── splice ────────────────────────────────────────────────── */
function between(html, open, close, body) {
  const a = html.indexOf(open);
  const b = html.indexOf(close);
  if (a === -1 || b === -1 || b < a) { throw new Error('markers not found: ' + open); }
  return html.slice(0, a + open.length) + '\n' + body + '\n' + html.slice(b);
}

function assemble() {
  return read('src/page.html').replace(/^[ \t]*\/\* include (src\/[\w.-]+) \*\/\n/gm, function (m, f) { return read(f); });
}

function build(html) {
  html = between(html, '<!-- sync:sample -->', '<!-- /sync:sample -->', sample());
  html = between(html, '/* sync:fonts */', '/* /sync:fonts */', fonts());
  html = between(html, '<!-- sync:figure -->', '<!-- /sync:figure -->', require('./figure.js').figure().svg + '\n          ');
  html = between(html, '<!-- sync:atlas -->', '<!-- /sync:atlas -->', atlas());
  return html;
}

module.exports = { build, assemble, sample, atlas };

if (require.main === module) {
  const file = path.join(ROOT, 'index.html');
  const before = fs.readFileSync(file, 'utf8');
  const after = build(assemble());
  if (process.argv.includes('--check')) {
    if (after !== before) { console.error('index.html is out of sync. Run: npm run sync'); process.exit(1); }
    console.log('index.html is in sync.');
  } else if (after !== before) {
    fs.writeFileSync(file, after);
    console.log('index.html updated.');
  } else {
    console.log('index.html already in sync.');
  }
}
