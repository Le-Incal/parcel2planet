  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) { e.className = cls; } return e; }

  /* ── The book: the same space above and below ──────────── */
  /* The gap above the book runs from the title page's last line (or its drawing, on a phone) to the cover or the
     Contents heading, whichever is higher. The gap below runs from the book's lowest edge to the instrument. */
  function evenBook() {
    var book = document.getElementById('contents'), inst = document.getElementById('translationship');
    if (!book || !inst) { return; }
    var bottom = function (els) { return Math.max.apply(null, els.map(function (e) { return e.getBoundingClientRect().bottom; })); };
    var top = function (els) { return Math.min.apply(null, els.map(function (e) { return e.getBoundingClientRect().top; })); };
    var parts = all('.cover-hold, .toc', book);
    var above = top(parts) - bottom(all('#book .intro, #book .book-drawing'));
    var below = inst.getBoundingClientRect().top - bottom(parts);
    var pad = parseFloat(getComputedStyle(book).paddingBottom) || 0;
    var next = Math.max(0, Math.round(pad + above - below));
    if (Math.abs(next - pad) >= 1) { book.style.setProperty('--book-below', next + 'px'); }
  }
  evenBook();
  window.addEventListener('resize', evenBook);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(evenBook); }

  /* ── The contents: rolled up on a phone ─────────────────── */
  /* The list is open in the markup, so it shows without a script. On a phone it starts closed behind its
     "Contents" button; on a wide screen it is always open. */
  var phone = window.matchMedia('(max-width: 760px)');
  function foldContents() { all('.toc-fold').forEach(function (d) { d.open = !phone.matches; }); evenBook(); }
  foldContents();
  if (phone.addEventListener) { phone.addEventListener('change', foldContents); }
  all('.toc-fold').forEach(function (d) { d.addEventListener('toggle', evenBook); });

  /* ── The instrument's key: folded on a phone ───────────── */
  /* Each part of the key starts folded on a phone and opens on a tap. On a wider screen it is always open. */
  function foldKey() {
    all('.inst-key-part').forEach(function (part) {
      var btn = part.querySelector('.inst-fold');
      if (!btn) { return; }
      part.classList.toggle('is-folded', phone.matches);
      btn.setAttribute('aria-expanded', phone.matches ? 'false' : 'true');
    });
  }
  all('.inst-fold').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var part = btn.closest('.inst-key-part'), open = part.classList.contains('is-folded');
      part.classList.toggle('is-folded', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  foldKey();
  if (phone.addEventListener) { phone.addEventListener('change', foldKey); }

  /* ── Theme ─────────────────────────────────────────────── */
  document.getElementById('theme').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('ptp-theme', next); } catch (e) {}
  });

