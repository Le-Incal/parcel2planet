  /* ── The sample reader ─────────────────────────────────── */
  (function () {
    var dlg = document.getElementById('reader');
    if (!dlg || typeof dlg.showModal !== 'function') { return; }
    var stage = document.getElementById('reader-stage');
    var book = document.getElementById('reader-book');
    var slotL = book.querySelector('.slot-l');
    var slotR = book.querySelector('.slot-r');
    var scroller = document.getElementById('reader-scroll');
    var src = document.getElementById('sample');
    var jump = document.getElementById('reader-jump');
    var where = document.getElementById('reader-where');
    var prev = document.getElementById('reader-prev');
    var next = document.getElementById('reader-next');
    var modeBtn = document.getElementById('reader-mode');
    var TURN = 720;
    var S = { single: false, n: 1, total: 4, p: 0, step: 0, pw: 0, ph: 0, starts: [], busy: false, scroll: false };

    function put(node, child) { while (node.firstChild) { node.removeChild(node.firstChild); } if (child) { node.appendChild(child); } }
    function fill(node) { all(':scope > *', src).forEach(function (c) { node.appendChild(c.cloneNode(true)); }); }

    /* Page geometry from the stage, then pagination by letting the text
       flow into CSS columns one page wide. Each page is a window onto one column. */
    function layout() {
      var sw = stage.clientWidth, sh = stage.clientHeight;
      var single = sw < 860;
      var ph = Math.min(sh - (single ? 12 : 36), 800);
      var pw = single ? Math.min(sw - 20, 540) : Math.min((sw - 96) / 2, 580);
      var ratio = 0.69;
      if (pw / ph > ratio) { pw = ph * ratio; } else if (!single) { ph = Math.min(ph, pw / ratio); }
      pw = Math.floor(pw); ph = Math.floor(ph);
      var padx = Math.round(pw * (single ? 0.09 : 0.118));
      var iw = pw - 2 * padx;
      var fs = Math.max(15, Math.min(19, iw / 21));
      var lh = fs * 1.5;
      var padt = Math.round(ph * 0.1);
      var ih = Math.floor((ph - padt - ph * 0.105) / lh) * lh;
      var padb = ph - padt - ih;
      var gap = 64;
      var set = function (k, v) { book.style.setProperty(k, v); };
      set('--pw', pw + 'px'); set('--ph', ph + 'px'); set('--iw', iw + 'px'); set('--ih', ih + 'px');
      set('--padx', padx + 'px'); set('--padt', padt + 'px'); set('--padb', padb + 'px');
      set('--cgap', gap + 'px'); set('--rfs', fs + 'px');
      S.single = single; S.step = iw + gap; S.pw = pw; S.ph = ph;
      book.classList.toggle('is-single', single);

      var m = el('div', 'pg-flow sample-text measure');
      fill(m);
      book.appendChild(m);
      var left = m.getBoundingClientRect().left;
      S.n = Math.max(1, Math.round((m.scrollWidth + gap) / S.step));
      S.starts = all('.sec', m).map(function (s) {
        return { id: s.getAttribute('data-sec'), title: s.getAttribute('data-title'),
          col: Math.round((s.getBoundingClientRect().left - left) / S.step) };
      });
      book.removeChild(m);
      S.total = 3 + S.n + ((3 + S.n) % 2);
    }

    function sectionAt(col) {
      var found = S.starts[0];
      S.starts.forEach(function (s) { if (s.col <= col) { found = s; } });
      return found;
    }
    function colOf(id) {
      var c = 0;
      S.starts.forEach(function (s) { if (s.id === id) { c = s.col; } });
      return c;
    }

    /* Page 0 is nothing (the desk beside a closed book), 1 the cover,
       2 the inside of the cover, 3 onward the text. */
    function makePage(i) {
      var pg = el('div', 'pg ' + (i % 2 ? 'is-recto' : 'is-verso'));
      pg.setAttribute('aria-hidden', 'true');
      if (i <= 0 || i >= S.total) { pg.className += ' pg-none'; return pg; }
      if (i === 1) {
        pg.className += ' pg-cover';
        var c = el('div', 'cover');
        all(':scope > *', shelfCover).forEach(function (ch) { c.appendChild(ch.cloneNode(true)); });
        pg.appendChild(c);
        paintCover(c.querySelector('canvas'), S.pw, S.ph);
        return pg;
      }
      if (i === 2) { pg.className += ' pg-inside'; return pg; }
      var col = i - 3;
      if (col >= S.n) { return pg; }
      var sec = sectionAt(col);
      if (sec.col !== col && sec.title) {
        var head = el('div', 'pg-head');
        head.textContent = i % 2 ? sec.title : 'Parcel to Planet';
        pg.appendChild(head);
      }
      var clip = el('div', 'pg-clip'), flow = el('div', 'pg-flow sample-text');
      fill(flow);
      flow.style.transform = 'translateX(' + (-col * S.step) + 'px)';
      clip.appendChild(flow); pg.appendChild(clip);
      if (sec.id !== 'end') { var foot = el('div', 'pg-foot'); foot.textContent = String(col + 1); pg.appendChild(foot); }
      return pg;
    }

    function status() {
      // Which text pages are showing: one on a phone, one beside the inside cover, otherwise two.
      var cols = S.single ? [S.p - 3] : (S.p === 0 ? [-1] : (S.p === 2 ? [0] : [S.p - 3, S.p - 2]));
      cols = cols.filter(function (c) { return c < S.n; });
      var last = S.single ? 2 + S.n : S.total - 2;
      var col = cols.length ? cols[0] : S.n - 1;
      if (col < 0) { where.textContent = 'Cover'; jump.value = 'cover'; }
      else {
        // When a section opens on the right-hand page, that is the page the reader came for.
        if (cols.length === 2 && sectionAt(cols[1]).col === cols[1]) { col = cols[1]; }
        var sec = sectionAt(col);
        where.textContent = sec.id === 'end' ? 'End of the sample' : sec.title + ', page ' + (col + 1) + ' of ' + S.n;
        if (sec.id !== 'end') { jump.value = sec.id; }
      }
      // aria-disabled, not disabled: a disabled button that holds focus swallows the arrow keys.
      prev.setAttribute('aria-disabled', (S.single ? S.p <= 1 : S.p <= 0) ? 'true' : 'false');
      next.setAttribute('aria-disabled', S.p >= last ? 'true' : 'false');
    }

    function render() {
      if (S.single) { put(slotL, null); put(slotR, makePage(S.p)); }
      else { put(slotL, makePage(S.p)); put(slotR, makePage(S.p + 1)); }
      book.classList.toggle('is-closed', !S.single && S.p === 0);
      status();
    }

    /* The turn: one leaf, two faces, rotated about the spine. No curl. */
    function flip(dir, np) {
      S.busy = true;
      var from = dir > 0 ? slotR : slotL, to = dir > 0 ? slotL : slotR;
      var frontPg = from.firstElementChild;
      var backPg = makePage(dir > 0 ? S.p + 2 : S.p - 1);
      var underPg = makePage(dir > 0 ? S.p + 3 : S.p - 2);
      var leaf = el('div', 'leaf ' + (dir > 0 ? 'leaf-fwd' : 'leaf-back'));
      var front = el('div', 'face'), back = el('div', 'face face-b');
      var sf = el('div', 'shade'), sb = el('div', 'shade'), cast = el('div', 'cast');
      put(from, underPg);
      from.appendChild(cast);
      front.appendChild(frontPg); front.appendChild(sf);
      back.appendChild(backPg); back.appendChild(sb);
      leaf.appendChild(front); leaf.appendChild(back);
      book.appendChild(leaf);
      book.classList.toggle('is-closed', np === 0);
      var opt = { duration: TURN, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' };
      sf.animate([{ opacity: 0 }, { opacity: 0.34, offset: 0.5 }, { opacity: 0.34 }], opt);
      sb.animate([{ opacity: 0.34 }, { opacity: 0.34, offset: 0.5 }, { opacity: 0 }], opt);
      cast.animate([{ opacity: 1 }, { opacity: 0 }], opt);
      leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (dir > 0 ? -180 : 180) + 'deg)' }], opt)
        .onfinish = function () {
          put(to, backPg);
          if (cast.parentNode) { cast.parentNode.removeChild(cast); }
          book.removeChild(leaf);
          S.p = np; S.busy = false;
          status();
        };
    }

    function go(dir) {
      if (S.busy || S.scroll) { return; }
      var np;
      if (S.single) {
        np = dir > 0 ? (S.p === 1 ? 3 : S.p + 1) : (S.p === 3 ? 1 : S.p - 1);
        if (np < 1 || np > 2 + S.n) { return; }
        S.p = np; render();
        if (!reduce) {
          slotR.firstElementChild.animate(
            [{ opacity: 0, transform: 'translateX(' + dir * 22 + 'px)' }, { opacity: 1, transform: 'none' }],
            { duration: 260, easing: 'ease-out' });
        }
        return;
      }
      np = S.p + dir * 2;
      if (np < 0 || np > S.total - 2) { return; }
      if (reduce) { S.p = np; render(); return; }
      flip(dir, np);
    }

    function goTo(id) {
      var pg = id === 'cover' ? 1 : 3 + colOf(id);
      S.p = S.single ? pg : (id === 'cover' ? 0 : pg - (pg % 2));
      render();
    }

    function setScroll(on) {
      S.scroll = on;
      dlg.classList.toggle('is-scroll', on);
      modeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      modeBtn.textContent = on ? 'Turn pages instead' : 'Scroll instead';
      if (on) {
        var t = src.querySelector('[data-sec="' + jump.value + '"]');
        scroller.scrollTop = t ? t.offsetTop : 0;
        scroller.focus();
      } else { layout(); goTo(jump.value); }
    }

    function open(sec) {
      if (!dlg.open) { dlg.showModal(); }
      if (S.scroll) { jump.value = sec || 'contents'; setScroll(true); return; }
      layout();
      goTo(sec || 'cover');
      next.focus();
    }

    all('[data-open-reader]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(a.getAttribute('data-sec')); });
    });
    document.getElementById('reader-close').addEventListener('click', function () { dlg.close(); });
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    modeBtn.addEventListener('click', function () { setScroll(!S.scroll); });
    jump.addEventListener('change', function () {
      if (S.scroll) { var t = src.querySelector('[data-sec="' + jump.value + '"]'); scroller.scrollTop = t ? t.offsetTop : 0; }
      else { goTo(jump.value); }
    });

    book.addEventListener('click', function (e) {
      if (window.getSelection && String(window.getSelection())) { return; }
      var r = book.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      go(S.single ? (x > 0.35 ? 1 : -1) : (x > 0.5 ? 1 : -1));
    });

    dlg.addEventListener('keydown', function (e) {
      if (e.target === jump || S.scroll) { return; }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo('cover'); }
      else if (e.key === 'End') { e.preventDefault(); goTo('end'); }
    });

    var x0 = null;
    stage.addEventListener('pointerdown', function (e) { x0 = e.pointerType === 'touch' ? e.clientX : null; });
    stage.addEventListener('pointerup', function (e) {
      if (x0 === null) { return; }
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 44) { go(dx < 0 ? 1 : -1); }
    });

    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        paintShelf();
        if (!dlg.open || S.scroll || S.busy) { return; }
        var inText = S.single ? S.p >= 3 : S.p >= 2;
        var frac = inText ? Math.max(0, S.p - 3) / S.n : -1;
        layout();
        if (frac < 0) { goTo('cover'); return; }
        var pg = 3 + Math.min(S.n - 1, Math.round(frac * S.n));
        S.p = S.single ? pg : pg - (pg % 2);
        render();
      }, 160);
    });

    dlg.addEventListener('close', function () {
      if (/^#read/.test(location.hash) && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    });
    /* parcel2planet.com/#read opens the sample; #read-preface opens it at the Preface. */
    function fromHash() {
      if (/^#read/.test(location.hash)) { open(location.hash.replace(/^#read-?/, '') || null); }
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
  })();
