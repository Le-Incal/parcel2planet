/* Shared helpers for the test suite. Zero dependencies. */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

/* ── tiny reporter ─────────────────────────────────────────── */
function reporter(title) {
  let failures = 0;
  console.log('\n' + title);
  return {
    group(name) { console.log('\n  ' + name); },
    check(name, fn) {
      let result;
      try { result = fn(); } catch (err) { result = 'threw: ' + err.message; }
      if (result === true) { console.log('    pass  ' + name); }
      else { console.log('    FAIL  ' + name + (result ? '\n            ' + result : '')); failures++; }
    },
    done(okMessage) {
      console.log('\n' + (failures === 0 ? okMessage : failures + ' check(s) failed.') + '\n');
      process.exit(failures > 0 ? 1 : 0);
    }
  };
}

/* ── text normalisation ────────────────────────────────────── */
const ENTITIES = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'",
  '&nbsp;': ' ', '&rsquo;': "'", '&lsquo;': "'", '&ldquo;': '"', '&rdquo;': '"',
  '&hellip;': '…', '&ndash;': '–', '&deg;': '°', '&middot;': '·', '&times;': '×'
};

function decode(s) {
  return s.replace(/&[a-z#0-9]+;/gi, (m) => (m in ENTITIES ? ENTITIES[m] : m));
}

/* Same words, whatever the quote style or spacing. */
function norm(s) {
  return decode(s)
    .replace(/[‘’′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
}

function words(s) {
  return (norm(s).match(/[A-Za-z0-9$][A-Za-z0-9$'’.,:;/%°-]*/g) || []).length;
}

/* Markdown source, reduced to the words a reader sees. */
function normSource(md) {
  return norm(
    md
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*|\*/g, '')
      .replace(/^\s*\|?[-:| ]+\|?\s*$/gm, ' ')
      .replace(/\|/g, ' ')
      .replace(/^\s*---\s*$/gm, ' ')
  );
}

/* ── html slicing (the page is hand written and regular) ───── */
function removeAll(html, re) { return html.replace(re, ' '); }

/* The part of <main> a visitor sees on load: no scripts, drawings,
   the reader dialog, or anything that starts collapsed. */
function visibleMain(html) {
  const m = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!m) { return null; }
  let s = m[1];
  s = removeAll(s, /<!--[\s\S]*?-->/g);
  s = removeAll(s, /<script\b[\s\S]*?<\/script>/gi);
  s = removeAll(s, /<style\b[\s\S]*?<\/style>/gi);
  s = removeAll(s, /<svg\b[\s\S]*?<\/svg>/gi);
  s = removeAll(s, /<template\b[\s\S]*?<\/template>/gi);
  s = removeAll(s, /<dialog\b[\s\S]*?<\/dialog>/gi);
  s = removeAll(s, /<noscript\b[\s\S]*?<\/noscript>/gi);
  s = removeAll(s, /<(p|dd|li|div|span|figcaption)\b[^>]*data-initial="hidden"[^>]*>[\s\S]*?<\/\1>/gi);
  s = removeAll(s, /<(p|div|span)\b[^>]*class="[^"]*\bsr-only\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi);
  return s;
}

function sections(mainHtml) {
  const out = [];
  const re = /<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/gi;
  let m;
  while ((m = re.exec(mainHtml))) { out.push({ id: m[1], html: m[2] }); }
  return out;
}

/* Prose blocks: [{tag, attrs, text, src}] */
function proseBlocks(html) {
  const out = [];
  // figcaption is a container here; the paragraphs inside it are the prose.
  const re = /<(p|li|dd|blockquote|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(html))) {
    const src = (m[2].match(/data-src="([^"]+)"/) || [])[1] || null;
    out.push({ tag: m[1], attrs: m[2], text: norm(stripTags(m[3])), src: src });
  }
  return out;
}

module.exports = {
  ROOT, read, exists, reporter, decode, norm, stripTags, words, normSource,
  visibleMain, sections, proseBlocks, removeAll
};
