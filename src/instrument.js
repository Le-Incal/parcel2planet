  /* ── Translationship: the instrument ───────────────────── */
  /* Two views of one thing. The section is the corner, with the Atlas's nodes placed on it. The chord is
     the whole Atlas. Nodes and links come from the data block that `npm run sync` writes
     (content/atlas.json and content/section.json). Nothing here invents a link.
     A link has a conductor and a receiver: the Atlas's source and target. */
  (function () {
    var inst = document.getElementById('translationship');
    var store = document.getElementById('inst-data');
    if (!inst || !store) { return; }
    var D;
    try { D = JSON.parse(store.textContent); } catch (err) { return; }

    var NS = 'http://www.w3.org/2000/svg';
    function svg(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag), k;
      for (k in attrs) { if (attrs.hasOwnProperty(k)) { e.setAttribute(k, attrs[k]); } }
      if (parent) { parent.appendChild(e); }
      return e;
    }
    function add(parent, tag, cls, text) {
      var e = el(tag, cls);
      if (text !== undefined && text !== null) { e.textContent = text; }
      parent.appendChild(e);
      return e;
    }
    function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }
    function f1(n) { return (Math.round(n * 10) / 10).toString(); }
    function f2(n) { return (Math.round(n * 100) / 100).toString(); }
    function num(n) { return n.toLocaleString('en-US'); }
    function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
    function $(id) { return document.getElementById(id); }

    /* ── the data ── */
    var LENS = D.lenses.map(function (l) { return { id: l[0], name: l[1] }; });
    var GOV = LENS.length - 1;
    LENS.forEach(function (l, i) { if (l.id === 'governance') { GOV = i; } });
    var TYPE = {}, TYPES = D.types.map(function (t) { TYPE[t[0]] = t[1]; return t[0]; });
    var OP = {}, OPS = D.ops.map(function (o) { OP[o[0]] = o[1]; return o[0]; });
    var byId = {};
    var atlas = D.nodes.map(function (n) { var o = { id: n[0], label: n[1], layer: n[2], scale: n[3], desc: n[4], deg: 0, inA: 0, outA: 0 }; byId[o.id] = o; return o; });
    D.drafts.nodes.forEach(function (d) { byId[d[0]] = { id: d[0], label: d[1], layer: d[2], scale: 1, desc: null, draft: true, deg: 0, inA: 0, outA: 0 }; });
    var atlasLinks = D.links.map(function (l) {
      var o = { s: atlas[l[0]], t: atlas[l[1]], type: l[2], op: l[3], desc: l[4] };
      o.s.deg++; o.t.deg++;
      o.s.outA++; o.t.inA++;   // what it conducts and what it receives, in the whole Atlas
      return o;
    });
    var draftLinks = D.drafts.links.map(function (l) { return { s: byId[l[0]], t: byId[l[1]], type: l[2], op: null, desc: null, draft: true }; });
    var CHAPTERS = D.chapters;

    /* ── the parts ── */
    var frame = inst.querySelector('.inst-frame');
    var sheet = inst.querySelector('.inst-sheet');
    var side = inst.querySelector('.inst-side');
    var paneLens = $('inst-lensview'), paneNode = $('inst-detail');
    var chTitle = $('inst-ch'), chLine = $('inst-ch-line'), flow = $('inst-flow');
    var passages = all('.inst-passage', inst);
    var lensButtons = all('[data-lens]', inst);
    var typeButtons = all('[data-type]', inst);
    var opButtons = all('[data-op]', inst);
    var viewButtons = all('[data-view]', inst);
    var swLenses = $('inst-lenses'), swLinks = $('inst-links');
    var nNodes = $('inst-n-nodes'), nLinks = $('inst-n-links');
    var scaleBar = $('inst-scale'), scaleNums = all('.nums span', scaleBar);
    var keyBox = inst.querySelector('.inst-key');
    var narrow = window.matchMedia('(max-width: 1179px)');
    var onPhone = window.matchMedia('(max-width: 760px)');
    var ZOOM_MAX = 5;   // how much closer two fingers can bring the section on a phone
    var NAMES_AT = 2;   // on a phone the names come in once the section is twice as close
    var K = 1;

    /* The sheet, in drawing units: 18 to the metre, the sidewalk at y = 452. */
    var SX = 0, SY = -146.67, SW = 1200, SH = 706.67;
    /* The chord is laid out as the Atlas lays it out: seven arcs, clockwise from the top, links through the centre. */
    var CW = 1440, CH = 848, CX = 720, CY = 424, RING = 0.36 * CH, NODE_R = RING * 0.92, ARC_R = RING + 4;

    var state = {
      view: 'section',
      lens: LENS.map(function () { return true; }),
      colour: true,          // the Lenses switch: nodes wear their lens
      // the Links switch is kept for each view, because the two begin differently:
      // the section opens clean, the chord opens with every line on
      links: { section: false, chord: true },
      type: {}, op: {},
      sel: null, hover: null
    };
    TYPES.forEach(function (k) { state.type[k] = true; });
    OPS.forEach(function (k) { state.op[k] = true; });

    /* ── geometry ── */
    /* A link on the section rises over the street. The control point sits off the chord of the two nodes,
       upward; near-vertical links bow toward the middle of the sheet instead. Parallel links fan out. */
    function ctrl(a, b, k, top) {
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / d, ny = dx / d;
      if (Math.abs(ny) < 0.3) { if (nx * (620 - (a.x + b.x) / 2) < 0) { nx = -nx; ny = -ny; } }
      else if (ny > 0) { nx = -nx; ny = -ny; }
      var m = Math.min(0.55 * d + 10, 520) * (1 + 0.14 * k) * (Math.abs(ny) < 0.3 ? 0.35 : 1);
      return [(a.x + b.x) / 2 + nx * m, Math.max((a.y + b.y) / 2 + ny * m, top + 10)];
    }
    function curve(a, c, b) {
      return 'M' + f1(a.x) + ' ' + f1(a.y) + 'Q' + f1(c[0]) + ' ' + f1(c[1]) + ' ' + f1(b.x) + ' ' + f1(b.y);
    }
    /* Conduction has a direction. A link in hand is drawn as a wedge: wide at its conductor, a point at its
       receiver. No arrowheads, nothing dashed. */
    function wedge(a, c, b, w0, w1) {
      var n = 24, lft = [], rgt = [], i, t, u, x, y, dx, dy, d, w;
      for (i = 0; i <= n; i++) {
        t = i / n; u = 1 - t;
        x = u * u * a.x + 2 * u * t * c[0] + t * t * b.x;
        y = u * u * a.y + 2 * u * t * c[1] + t * t * b.y;
        dx = 2 * u * (c[0] - a.x) + 2 * t * (b.x - c[0]);
        dy = 2 * u * (c[1] - a.y) + 2 * t * (b.y - c[1]);
        d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d;
        w = (w0 + (w1 - w0) * t) / 2;
        lft.push(f2(x - dy * w) + ' ' + f2(y + dx * w));
        rgt.push(f2(x + dy * w) + ' ' + f2(y - dx * w));
      }
      return 'M' + lft.join('L') + 'L' + rgt.reverse().join('L') + 'Z';
    }

    /* ── scenes ── */
    function scene(name, root, prefix) {
      return {
        name: name, svg: root, nodes: [], links: [], of: {}, stop: null, cx: null, cy: null, u: 1, vb: null, built: false,
        g: { links: $(prefix + 'links'), focus: $(prefix + 'focus'), nodes: $(prefix + 'nodes'), labels: $(prefix + 'labels') }
      };
    }
    var sec = scene('section', $('inst-section'), 'inst-s-');
    var cho = scene('chord', $('inst-chord'), 'inst-c-');
    cho.g.arcs = $('inst-c-arcs');
    [sec, cho].forEach(function (sc) { sc.g.soft = svg('g', {}, sc.g.focus); sc.g.mine = svg('g', {}, sc.g.focus); sc.softKey = ''; });
    var tagged = all('.sc-o', sec.svg);
    var washes = all('.inst-wash path', sec.svg);
    function cur() { return state.view === 'chord' ? cho : sec; }

    function addNode(sc, n, at) {
      var g = svg('g', { 'class': 'inst-node', 'data-l': LENS[at.lens].id, 'data-k': at.kind, role: 'button' }, sc.g.nodes);
      // Each node is named for assistive technology and can take focus. One node in each view is the tab stop;
      // the arrow keys walk from it to the others (see walk, below).
      g.setAttribute('aria-label', n.label + ', ' + LENS[at.lens].name + (n.draft ? ', not in the Atlas yet' : ''));
      g.setAttribute('tabindex', '-1');
      var sn = { n: n, x: at.x, y: at.y, a: at.a, kind: at.kind, side: at.side, lens: at.lens, ring: at.ring, here: !!at.here, base: at.base || 0, links: [], el: g, r: 0 };
      if (at.kind === 's' && at.ring !== undefined) { g.style.setProperty('--ring', 'var(--lens-' + LENS[at.ring].id + ')'); }
      if (at.here) { g.classList.add('here'); }
      sn.ringEl = svg('circle', { 'class': 'sel', cx: f1(at.x), cy: f1(at.y) }, g);
      sn.halo = svg('circle', { 'class': 'halo', cx: f1(at.x), cy: f1(at.y) }, g);
      sn.dot = svg('circle', { 'class': 'dot', cx: f1(at.x), cy: f1(at.y) }, g);
      sn.hit = svg('circle', { 'class': 'hit', cx: f1(at.x), cy: f1(at.y) }, g);
      if (sc === sec) {
        g.addEventListener('click', function (e) {
          if (onPhone.matches && e.detail) { return; }      // on a phone the sheet takes the tap: see pickNear
          e.stopPropagation(); if (!sc.dragged) { select(state.sel === n.id ? null : n.id); }
        });
        g.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { hover(n.id); } });
        g.addEventListener('pointerleave', function () { hover(null); });
      }
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(state.sel === n.id ? null : n.id); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); walk(sc, sn, 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); walk(sc, sn, -1); }
      });
      g.addEventListener('focus', function () { if (!moving) { tabStop(sc, sn); reveal(sn); hover(n.id); } });
      g.addEventListener('blur', function () { if (!moving) { hover(null); } });
      sc.nodes.push(sn); sc.of[n.id] = sn;
      return sn;
    }
    function addLink(sc, l, c) {
      var a = sc.of[l.s.id], b = sc.of[l.t.id];
      var sl = { l: l, a: a, b: b, c: c, el: svg('path', { 'class': 'inst-link', 'data-t': l.type, d: curve(a, c, b) }, sc.g.links) };
      a.links.push(sl); b.links.push(sl); sc.links.push(sl);
    }

    function buildSection() {
      var pair = {};
      Object.keys(D.place).forEach(function (id) {
        var p = D.place[id], n = byId[id];
        if (!n) { return; }
        addNode(sec, n, { x: p[0], y: p[1], kind: p[2], side: p[2] === 'n' ? 't' : p[3], lens: p[2] === 's' ? GOV : n.layer, ring: p[4] });
      });
      D.drafts.nodes.forEach(function (d) { addNode(sec, byId[d[0]], { x: d[3], y: d[4], kind: 'b', side: d[5], lens: d[2] }); });
      atlasLinks.concat(draftLinks).forEach(function (l) {
        var a = sec.of[l.s.id], b = sec.of[l.t.id];
        if (!a || !b) { return; }
        var key = l.s.id < l.t.id ? l.s.id + '|' + l.t.id : l.t.id + '|' + l.s.id;
        var k = pair[key] = (pair[key] === undefined ? 0 : pair[key] + 1);
        addLink(sec, l, ctrl(a, b, k, SY));
      });
      sec.built = true;
    }

    function buildChord() {
      var gap = Math.PI * 2 / 7 * 0.03, arcLen = (Math.PI * 2 - 7 * gap) / 7, start = -Math.PI / 2;
      cho.arcs = [];
      LENS.forEach(function (lens, L) {
        var list = atlas.filter(function (n) { return n.layer === L; }).sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        var s = start + L * (arcLen + gap) + gap / 2;
        var arc = { s: s, e: s + arcLen, mid: s + arcLen / 2, n: list.length, lens: L };
        var d = arcPath(ARC_R, s, s + arcLen, 1);
        arc.band = svg('path', { 'class': 'inst-arc', 'data-l': lens.id, d: d }, cho.g.arcs);
        arc.edge = svg('path', { 'class': 'inst-arc edge', 'data-l': lens.id, d: arcPath(ARC_R + 7, s, s + arcLen, 1) }, cho.g.arcs);
        arc.path = svg('path', { id: 'inst-arc-n' + L, fill: 'none', d: d }, cho.g.arcs);
        arc.text = svg('text', { 'class': 'inst-arc-name' }, cho.g.arcs);
        arc.tp = svg('textPath', { href: '#inst-arc-n' + L, startOffset: '50%', 'text-anchor': 'middle' }, arc.text);
        arc.tp.appendChild(document.createTextNode(lens.name));
        arc.ct = svg('tspan', { 'class': 'ct', dx: '7' }, arc.tp);
        cho.arcs.push(arc);
        list.forEach(function (n, i) {
          var a = s + (i + 0.5) / list.length * arcLen;
          addNode(cho, n, { x: CX + NODE_R * Math.cos(a), y: CY + NODE_R * Math.sin(a), a: a, kind: 'b', lens: L, here: !!D.place[n.id],
            base: 1.6 + ((n.scale || 1) - 0.55) * (3.4 / 1.45) });
        });
      });
      atlasLinks.forEach(function (l) { addLink(cho, l, [CX, CY]); });
      cho.built = true;
    }
    function arcPath(r, a0, a1, sweep) {
      return 'M' + f1(CX + r * Math.cos(a0)) + ' ' + f1(CY + r * Math.sin(a0)) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 ' + sweep + ' ' + f1(CX + r * Math.cos(a1)) + ' ' + f1(CY + r * Math.sin(a1));
    }

    /* ── the window onto a scene: it is fitted, and where the sheet is wider than the window it pans ── */
    function bounds(sc) { return sc === sec ? [SX, SY, SX + SW, SY + SH] : [CX - 370, CY - 370, CX + 370, CY + 370]; }
    function fit(sc) {
      var cw = sheet.clientWidth, ch = sheet.clientHeight;
      if (!cw || !ch) { return; }
      if (sc === sec && !onPhone.matches) { sc.zoom = 1; }
      var s = (sc === sec ? Math.max(cw / SW, ch / SH) : Math.min(cw / 740, ch / (onPhone.matches ? 740 : CH))) * (sc.zoom || 1);
      var w = cw / s, h = ch / s, b = bounds(sc);
      if (sc.cx === null) {
        sc.cx = sc === sec ? (w >= SW - 1 ? SX + SW / 2 : 700) : CX;       // on a phone the section opens on the property line
        sc.cy = sc === sec ? SY + SH - h / 2 : CY;
      }
      sc.cx = w >= b[2] - b[0] ? (b[0] + b[2]) / 2 : clamp(sc.cx, b[0] + w / 2, b[2] - w / 2);
      sc.cy = h >= b[3] - b[1] ? (b[1] + b[3]) / 2 : clamp(sc.cy, b[1] + h / 2, b[3] - h / 2);
      sc.u = s; sc.cw = cw; sc.ch = ch;
      sc.vb = [sc.cx - w / 2, sc.cy - h / 2, w, h];
      sc.svg.setAttribute('viewBox', sc.vb.map(f2).join(' '));
      sc.canPan = w < b[2] - b[0] - 1 || h < b[3] - b[1] - 1;
      sc.svg.style.cursor = sc.canPan ? 'grab' : '';
      // zoomed in on a phone, one finger moves the drawing; at full width it scrolls the page
      if (sc === sec) { sc.svg.style.touchAction = (sc.zoom || 1) > 1.01 ? 'none' : ''; }
      if (sc === sec) {
        // ten metres. On a phone, zoomed in, the bar steps down to five, two or one, so it never grows across the drawing.
        var m = 10;
        if (onPhone.matches) { [10, 5, 2, 1].some(function (x) { m = x; return 18 * x * s <= 96; }); }
        scaleBar.style.width = f1(18 * m * s) + 'px';
        if (sc.metres !== m) { sc.metres = m; scaleNums[1].textContent = String(m / 2); scaleNums[2].textContent = m + ' m'; }
      }
      if (sc === cho) { nameArcs(); }
    }
    /* Bring a node into the window if it is outside it (a phone shows part of the section at a time). */
    function reveal(sn) {
      var sc = cur(), v = sc.vb, m;
      if (!v || !sn || !sc.canPan) { return; }
      m = 24 / sc.u;
      if (sn.x < v[0] + m || sn.x > v[0] + v[2] - m || sn.y < v[1] + m || sn.y > v[1] + v[3] - m) {
        sc.cx = sn.x; sc.cy = sn.y; fit(sc);
      }
    }
    function panTo(x) { var sc = cur(); if (sc.canPan) { sc.cx = x; fit(sc); } }

    /* Two fingers zoom the section on a phone, about the point between them, from the whole width to ZOOM_MAX times
       closer. Labels and dots keep their size on screen, so zooming in spreads the corner out. */
    function pinch(sc) {
      var touches = {}, start = null;
      function pts() { return Object.keys(touches).map(function (k) { return touches[k]; }); }
      function measure2() {
        var p = pts(), r = sheet.getBoundingClientRect();
        return { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx: (p[0].x + p[1].x) / 2 - r.left, my: (p[0].y + p[1].y) / 2 - r.top };
      }
      sc.svg.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch' || !onPhone.matches) { return; }
        touches[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (pts().length === 2) {
          var m = measure2();
          start = { d: m.d, zoom: sc.zoom || 1, wx: sc.vb[0] + m.mx / sc.u, wy: sc.vb[1] + m.my / sc.u };
          sc.pinching = true; sc.dragged = true;
        }
      });
      sc.svg.addEventListener('pointermove', function (e) {
        if (!touches[e.pointerId]) { return; }
        touches[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (!start || pts().length < 2) { return; }
        e.preventDefault();
        var m = measure2(), z = clamp(start.zoom * m.d / Math.max(start.d, 1), 1, ZOOM_MAX);
        sc.zoom = z;
        var base = Math.max(sc.cw / SW, sc.ch / SH), s = base * z;
        // keep the point that was under the fingers under them
        sc.cx = start.wx - m.mx / s + (sc.cw / s) / 2;
        sc.cy = start.wy - m.my / s + (sc.ch / s) / 2;
        fit(sc);
        // dots and names answer to the zoom while the fingers move, once a frame
        if (!sc.raf) { sc.raf = requestAnimationFrame(function () { sc.raf = 0; paint(); }); }
      }, { passive: false });
      function lift(e) {
        if (!touches[e.pointerId]) { return; }
        delete touches[e.pointerId];
        if (start && pts().length < 2) {
          start = null;
          if (sc.zoom < 1.05) { sc.zoom = 1; fit(sc); }
          paint();
          setTimeout(function () { sc.pinching = false; sc.dragged = false; }, 0);
        }
      }
      sc.svg.addEventListener('pointerup', lift);
      sc.svg.addEventListener('pointercancel', lift);
    }
    sec.zoom = 1;
    pinch(sec);

    [sec, cho].forEach(function (sc) {
      var drag = null;
      sc.svg.addEventListener('pointerdown', function (e) {
        if (e.button) { return; }
        drag = { x: e.clientX, y: e.clientY, cx: sc.cx, cy: sc.cy, id: e.pointerId, on: false };
        sc.dragged = false;
      });
      sc.svg.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id || !sc.canPan || sc.pinching) { return; }
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on && Math.abs(dx) + Math.abs(dy) < 5) { return; }
        if (!drag.on) { drag.on = true; sc.dragged = true; sc.svg.classList.add('is-panning'); try { sc.svg.setPointerCapture(e.pointerId); } catch (err) {} }
        sc.cx = drag.cx - dx / sc.u; sc.cy = drag.cy - dy / sc.u;
        fit(sc);
      });
      function end() {
        if (drag && drag.on) { sc.svg.classList.remove('is-panning'); paint(); }
        drag = null;
        setTimeout(function () { sc.dragged = false; }, 0);
      }
      sc.svg.addEventListener('pointerup', end);
      sc.svg.addEventListener('pointercancel', end);
      sc.svg.addEventListener('click', function (e) {
        if (sc.dragged) { return; }
        var sn = sc === cho ? pick(e) : onPhone.matches ? pickNear(e) : null;
        if (sn) { select(state.sel === sn.n.id ? null : sn.n.id); } else if (state.sel) { select(null); }
      });
      if (sc === cho) {
        sc.svg.addEventListener('pointermove', function (e) {
          if (drag && drag.on || e.pointerType === 'touch') { return; }
          var sn = pick(e);
          sc.svg.style.cursor = sn ? 'pointer' : '';
          hover(sn ? sn.n.id : null);
        });
        sc.svg.addEventListener('pointerleave', function () { hover(null); });
      }
    });

    /* On a phone the section's dots are small and close together, so the node nearest the finger is the one meant. */
    function pickNear(e) {
      if (!sec.vb) { return null; }
      var r = sec.svg.getBoundingClientRect();
      var x = sec.vb[0] + (e.clientX - r.left) / sec.u, y = sec.vb[1] + (e.clientY - r.top) / sec.u, best = null, gap = 24 / sec.u;
      sec.nodes.forEach(function (sn) {
        if (sn.off) { return; }
        var d = Math.hypot(sn.x - x, sn.y - y);
        if (d < gap) { gap = d; best = sn; }
      });
      return best;
    }

    /* On the chord the whole ring is the target: the node nearest the pointer, if the pointer is on the ring. */
    function pick(e) {
      if (!cho.vb) { return null; }
      var r = cho.svg.getBoundingClientRect();
      var x = cho.vb[0] + (e.clientX - r.left) / cho.u - CX, y = cho.vb[1] + (e.clientY - r.top) / cho.u - CY;
      var d = Math.sqrt(x * x + y * y), a, best = null, gap = 1e9;
      if (d < NODE_R - 18 || d > ARC_R + 16) { return null; }
      a = Math.atan2(y, x);
      cho.nodes.forEach(function (sn) {
        if (sn.off) { return; }
        var g = Math.abs(Math.atan2(Math.sin(a - sn.a), Math.cos(a - sn.a)));
        if (g < gap) { gap = g; best = sn; }
      });
      return gap < 0.05 ? best : null;
    }

    /* ── painting ── */
    /* On a phone the whole corner is shown small, so its dots and lines are drawn small too: half size across the
       full width, growing back to full size by three times closer. Type is never drawn smaller: see pt(). */
    function ink(sc) { return sc === sec && onPhone.matches ? clamp(0.5 + 0.25 * ((sc.zoom || 1) - 1), 0.5, 1) : 1; }
    function px(sc, n) { return n * K / sc.u * ink(sc); }
    function pt(sc, n) { return n * K / sc.u; }

    function paint() {
      var sc = cur();
      if (!sc.built || !sc.vb) { return; }
      var on = state.lens, nOn = on.filter(Boolean).length, allOn = nOn === LENS.length;
      var sel = state.sel ? sc.of[state.sel] : null;      // the node in hand, if this view can draw it
      var links = state.links[state.view];
      var hov = state.hover && state.hover !== state.sel ? sc.of[state.hover] : null;
      var opAll = OPS.every(function (k) { return state.op[k]; });
      var near = {}, ghost = {}, tally = {}, shown = 0, wedges = [], soft = [];
      var some = !allOn;     // a lens on alone keeps every link its nodes conduct or receive
      if (sel) { near[sel.n.id] = true; }

      sc.links.forEach(function (sl) {
        var l = sl.l, inLens = on[sl.a.lens] || on[sl.b.lens];
        var opOk = l.op ? state.op[l.op] : opAll;
        var ok = opOk && state.type[l.type];
        var mine = sel && (sl.a === sel || sl.b === sel);
        var draw = ok && (mine || (links && inLens));
        if (inLens && opOk) { tally[l.type] = (tally[l.type] || 0) + 1; }
        if (inLens && ok) { shown++; }
        if (mine && ok) { near[sl.a.n.id] = true; near[sl.b.n.id] = true; }
        var line = draw && !mine && !(some && !sel);
        sl.el.classList.toggle('off', !line);
        if (draw) {
          if (!on[sl.a.lens] && sl.a !== sel) { ghost[sl.a.n.id] = true; }
          if (!on[sl.b.lens] && sl.b !== sel) { ghost[sl.b.n.id] = true; }
          if (mine) { wedges.push(sl); } else if (some && !sel) { soft.push(sl); }
        }
      });
      var hovLinks = [], hovNear = {};
      if (hov && !sel) {
        hov.links.forEach(function (sl) {
          var l = sl.l;
          if (!((l.op ? state.op[l.op] : opAll) && state.type[l.type])) { return; }
          hovLinks.push(sl);
          hovNear[sl.a.n.id] = true; hovNear[sl.b.n.id] = true;
          if (!on[sl.a.lens]) { ghost[sl.a.n.id] = true; }
          if (!on[sl.b.lens]) { ghost[sl.b.n.id] = true; }
        });
      }

      /* links in hand. The soft wedges of a lens on alone are kept between paints; they change only with the filters. */
      var thin = sc === cho ? clamp(sc.u / K, 0.55, 1) : 1;
      var wSoft = px(sc, sc === cho ? 1.5 * thin : 2.8), wMine = px(sc, sc === cho ? 3.2 * thin : 3.9), wTip = px(sc, 0.36);
      var softKey = soft.length ? [state.lens.join(), links, TYPES.map(function (k) { return state.type[k] ? 1 : 0; }).join(''),
        OPS.map(function (k) { return state.op[k] ? 1 : 0; }).join(''), f2(sc.u), f2(K)].join('|') : '';
      if (softKey !== sc.softKey) {
        clear(sc.g.soft);
        soft.forEach(function (sl) { svg('path', { 'class': 'inst-wedge soft', 'data-t': sl.l.type, d: wedge(sl.a, sl.c, sl.b, wSoft, wTip) }, sc.g.soft); });
        sc.softKey = softKey;
      }
      clear(sc.g.mine);
      wedges.forEach(function (sl) { svg('path', { 'class': 'inst-wedge', 'data-t': sl.l.type, d: wedge(sl.a, sl.c, sl.b, wMine, wTip) }, sc.g.mine); });
      hovLinks.forEach(function (sl) { svg('path', { 'class': 'inst-wedge hover', 'data-t': sl.l.type, d: wedge(sl.a, sl.c, sl.b, wMine * 0.85, wTip) }, sc.g.mine); });

      /* nodes */
      var R = px(sc, 5.3), RS = px(sc, 7.7), RG = px(sc, 3.5), HALO = px(sc, 1.8), HIT = pt(sc, narrow.matches ? 13 : 9);
      var grow = sc === cho ? Math.max(1, Math.min(1.7, 0.9 / sc.u)) : 1;
      var count = LENS.map(function () { return 0; }), visible = 0;
      if (sc === sec) { sc.svg.style.setProperty('--fine', f2(ink(sc))); }
      sc.nodes.forEach(function (sn) {
        var id = sn.n.id, isSel = sn === sel, lit = on[sn.lens] || isSel;
        var isGhost = !lit && !!ghost[id], off = !lit && !isGhost;
        var r;
        count[sn.lens]++;
        if (on[sn.lens]) { visible++; }
        if (sc === cho) { r = (sn.base + (sn.here ? 1.2 : 0)) * grow * (isSel ? 1.5 : 1) * (isGhost ? 0.8 : 1); }
        else { r = isSel ? RS : isGhost ? RG : R; }
        sn.r = r; sn.lit = lit; sn.ghost = isGhost; sn.off = off; sn.faint = !!sel && !near[id];
        sn.el.classList.toggle('off', off);
        sn.el.classList.toggle('ghost', isGhost);
        sn.el.classList.toggle('is-sel', isSel);
        sn.el.classList.toggle('dim', !!sel && !near[id]);
        sn.el.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        sn.dot.setAttribute('r', f2(sn.kind === 'n' ? r - px(sc, 0.7) : r));
        sn.halo.setAttribute('r', f2(r + (sc === cho ? 0 : HALO)));
        sn.hit.setAttribute('r', f2(sc === cho ? r + 1 : Math.max(r + px(sc, 3), HIT)));
        sn.ringEl.setAttribute('r', f2(r + px(sc, 5.5)));
      });
      if (sel && sc.g.nodes.lastChild !== sel.el) {
        // the node in hand is drawn last, over its neighbours; moving it must not cost it the keyboard's focus
        var held = document.activeElement === sel.el;
        moving = true;
        sc.g.nodes.appendChild(sel.el);
        if (held) { sel.el.focus({ preventScroll: true }); }
        moving = false;
      }
      if (!sc.stop || sc.stop.off) { tabStop(sc, inOrder(sc)[0] || null); }

      /* names. On a phone the whole corner is too small to carry them: there the node in hand and its neighbours are
         named, a lens on alone names its own, and the rest come in from NAMES_AT times closer, as room allows. */
      var want = [], roomy = !(sc === sec && onPhone.matches) || (sc.zoom || 1) >= NAMES_AT || nOn <= 2;
      if (sel) { sel.pri = 4; want.push(sel); }
      if (hov) { hov.pri = 4; want.push(hov); }
      sc.nodes.forEach(function (sn) {
        if (sn === sel || sn === hov || sn.off) { return; }
        sn.pri = 0;
        if (sc === cho) { return; }      // the ring names only the node in hand and the node under the pointer
        if (sel) { if (near[sn.n.id]) { sn.pri = 2; want.push(sn); } return; }
        if (hovNear[sn.n.id]) { sn.pri = 2; want.push(sn); return; }
        if (sn.ghost || !roomy) { return; }
        if (sn.kind === 'n' || nOn <= 2 || sc.canPan) { sn.pri = sn.kind === 'n' ? 1 : 0; want.push(sn); }
      });
      if (sc === sec) {
        want.sort(function (a, b) { return b.pri - a.pri; });
        nameSection(want);
      } else { nameChord(want); }

      /* the drawing under the nodes */
      var solo = state.colour && nOn <= 2 && sc === sec;
      if (solo) { sec.svg.setAttribute('data-solo', ''); } else { sec.svg.removeAttribute('data-solo'); }
      tagged.forEach(function (g) { g.classList.toggle('is-on', solo && lensOn(g.getAttribute('data-l'))); });
      washes.forEach(function (p) { p.classList.toggle('is-on', state.colour && !sel && lensOn(p.getAttribute('data-l'))); });
      [sec.svg, cho.svg].forEach(function (s) {
        s.classList.toggle('no-lens', !state.colour);
        s.classList.toggle('by-type', !state.colour);
        s.classList.toggle('has-focus', !!sel);
      });
      if (sc === cho) {
        cho.arcs.forEach(function (arc) {
          var lit = on[arc.lens];
          arc.band.classList.toggle('off', !lit); arc.edge.classList.toggle('off', !lit); arc.text.classList.toggle('off', !lit);
          arc.ct.textContent = String(arc.n);
        });
      }

      /* the key */
      inst.classList.toggle('no-lens', !state.colour);
      inst.classList.toggle('by-type', !state.colour || !!sel || hovLinks.length > 0);
      inst.classList.toggle('links-off', !links && !sel);
      lensButtons.forEach(function (b, i) {
        var L = lensIndex(b.getAttribute('data-lens'));
        b.setAttribute('aria-pressed', on[L] ? 'true' : 'false');
        b.querySelector('.ct').textContent = String(count[L]);
      });
      typeButtons.forEach(function (b) {
        var k = b.getAttribute('data-type');
        b.setAttribute('aria-pressed', state.type[k] ? 'true' : 'false');
        b.querySelector('.ct').textContent = num(tally[k] || 0);
      });
      opButtons.forEach(function (b) { b.setAttribute('aria-pressed', state.op[b.getAttribute('data-op')] ? 'true' : 'false'); });
      swLenses.setAttribute('aria-checked', state.colour ? 'true' : 'false');
      swLinks.setAttribute('aria-checked', links ? 'true' : 'false');
      nNodes.textContent = allOn ? num(sc.nodes.length) : num(visible) + ' of ' + num(sc.nodes.length);
      nLinks.textContent = shown === sc.links.length ? num(shown) : num(shown) + ' of ' + num(sc.links.length);
      viewButtons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === state.view ? 'true' : 'false'); });

      panel(sc, sel, nOn);
      more();
    }
    function more() { side.classList.toggle('has-more', side.scrollHeight - side.scrollTop - side.clientHeight > 6); }
    side.addEventListener('scroll', more);
    function lensIndex(id) { for (var i = 0; i < LENS.length; i++) { if (LENS[i].id === id) { return i; } } return -1; }
    function lensOn(id) { var i = lensIndex(id); return i !== -1 && state.lens[i]; }
    /* A lens on alone, or a pair of lenses, is a chapter of the book where the contents page says so. */
    function chapterFor() {
      var found = null;
      CHAPTERS.forEach(function (c) {
        if (found || c.lenses.length > 2) { return; }
        if (LENS.every(function (l, j) { return (c.lenses.indexOf(j) !== -1) === state.lens[j]; })) { found = c; }
      });
      return found;
    }

    /* With no field to type a name into, the keyboard walks the nodes. The drawing is one tab stop; from it
       the arrow keys move from node to node, left to right on the section and round the ring on the chord.
       Enter takes the node in hand, and the panel's rows lead on from there. */
    var moving = false;
    function tabStop(sc, sn) {
      if (sc.stop === sn) { return; }
      if (sc.stop) { sc.stop.el.setAttribute('tabindex', '-1'); }
      sc.stop = sn;
      if (sn) { sn.el.setAttribute('tabindex', '0'); }
    }
    function inOrder(sc) {
      return sc.nodes.filter(function (sn) { return !sn.off; }).sort(function (a, b) { return sc === cho ? a.a - b.a : (a.x - b.x) || (a.y - b.y); });
    }
    function walk(sc, sn, step) {
      var list = inOrder(sc), next = list[(list.indexOf(sn) + step + list.length) % list.length];
      if (next && next !== sn) { tabStop(sc, next); next.el.focus({ preventScroll: true }); }
    }

    function nameSection(list) {
      var sc = sec, fs = pt(sc, 10.1), g = sc.g.labels, boxes = [], v = sc.vb, lo = v[0] + fs * 0.4, hi = v[0] + v[2] - fs * 0.4;
      // on a phone a name gives way to another node's dot, so names arrive as zooming in makes room for them
      var dots = onPhone.matches ? sc.nodes.filter(function (o) { return !o.off && !o.faint; }) : [];
      if (onPhone.matches && !scaleBar.hidden) {       // and to the scale bar
        boxes.push([v[0] + (scaleBar.offsetLeft - 6) / sc.u, v[1] + (scaleBar.offsetTop - 6) / sc.u,
          v[0] + (scaleBar.offsetLeft + scaleBar.offsetWidth + 14) / sc.u, v[1] + (scaleBar.offsetTop + scaleBar.offsetHeight + 4) / sc.u]);
      }
      clear(g);
      g.setAttribute('font-size', f2(fs));
      g.setAttribute('stroke-width', f2(fs * 0.36));
      list.forEach(function (sn) {
        var o = sn.r + fs * 0.54, side = sn.side || 'r', x, y, anchor, w, x0, box, i, t;
        if (side === 'r') { x = sn.x + o; y = sn.y + fs * 0.36; anchor = 'start'; }
        else if (side === 'l') { x = sn.x - o; y = sn.y + fs * 0.36; anchor = 'end'; }
        else if (side === 't') { x = sn.x; y = sn.y - o - fs * 0.06; anchor = 'middle'; }
        else { x = sn.x; y = sn.y + o + fs * 0.78; anchor = 'middle'; }
        w = sn.n.label.length * fs * 0.6;
        x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        if (x0 < lo || x0 + w > hi) {
          if (sn.pri < 4) { return; }                       // a name that would be cut by the edge is left out
          i = x0 < lo ? lo - x0 : hi - x0 - w; x += i; x0 += i;
        }
        if (y - fs * 0.7 < v[1] || y + fs * 0.05 > v[1] + v[3]) {
          if (sn.pri < 4) { return; }                       // the same at the top and the bottom
          y += y - fs * 0.7 < v[1] ? v[1] - y + fs * 0.9 : v[1] + v[3] - y - fs * 0.36;
        }
        box = [x0 - fs * 0.3, y - fs * 0.85, x0 + w + fs * 0.3, y + fs * 0.3];
        if (sn.pri < 4) { for (i = 0; i < boxes.length; i++) { if (box[0] < boxes[i][2] && box[2] > boxes[i][0] && box[1] < boxes[i][3] && box[3] > boxes[i][1]) { return; } } }
        if (sn.pri < 4) { for (i = 0; i < dots.length; i++) { if (dots[i] !== sn && dots[i].x + dots[i].r > box[0] && dots[i].x - dots[i].r < box[2] && dots[i].y + dots[i].r > box[1] && dots[i].y - dots[i].r < box[3]) { return; } } }
        boxes.push(box);
        t = svg('text', { 'class': 'inst-label', x: f1(x), y: f1(y), 'text-anchor': anchor }, g);
        t.textContent = sn.n.label;
      });
    }
    function nameChord(list) {
      var sc = cho, fs = px(sc, 10.5), g = sc.g.labels, v = sc.vb;
      var nameFs = (narrow.matches ? 10 : 12.5 * K) / sc.u, lr = ARC_R + 16 + nameFs * 1.9;
      var r = sc.svg.getBoundingClientRect();
      var blocks = narrow.matches ? [] : [side, keyBox].map(function (p) {
        var b = p.getBoundingClientRect();
        return [v[0] + (b.left - r.left) / sc.u, v[1] + (b.top - r.top) / sc.u, v[0] + (b.right - r.left) / sc.u, v[1] + (b.bottom - r.top) / sc.u];
      });
      clear(g);
      g.setAttribute('font-size', f2(fs));
      g.setAttribute('stroke-width', f2(fs * 0.4));
      list.forEach(function (sn) {
        var c = Math.cos(sn.a), s = Math.sin(sn.a), w = sn.n.label.length * fs * 0.6;
        var x = CX + lr * c, y = CY + lr * s + fs * 0.35;
        var x0 = c > 0.25 ? x : c < -0.25 ? x - w : x - w / 2;
        var lo = v[0] + fs * 0.5, hi = v[0] + v[2] - fs * 0.5, t;
        blocks.forEach(function (b) {
          if (y < b[1] - fs || y > b[3] + fs) { return; }
          if (b[0] < CX) { lo = Math.max(lo, b[2] + fs * 0.5); } else { hi = Math.min(hi, b[0] - fs * 0.5); }
        });
        x0 = clamp(x0, lo, Math.max(lo, hi - w));
        t = svg('text', { 'class': 'inst-label', x: f1(x0), y: f1(y) }, g);
        t.textContent = sn.n.label;
      });
    }
    /* Each lens is named on its arc, upright in both halves of the ring. */
    function nameArcs() {
      if (!cho.built) { return; }
      var fs = (narrow.matches ? 10 : 12.5 * K) / cho.u;
      cho.arcs.forEach(function (arc) {
        var bottom = Math.sin(arc.mid) > 0, r = ARC_R + (bottom ? 12 + fs * 1.36 : 13 + fs * 0.5);
        arc.path.setAttribute('d', bottom ? arcPath(r, arc.e, arc.s, 0) : arcPath(r, arc.s, arc.e, 1));
        arc.text.setAttribute('font-size', f2(fs));
      });
    }

    /* ── the panel: the title and the definition, a lens in the book's words, or the node in hand ── */
    var shownNode = null;
    function panel(sc, sel, nOn) {
      var held = state.sel ? byId[state.sel] : null;
      var mode = held ? 'node' : nOn <= 2 ? 'lens' : 'home';
      side.setAttribute('data-state', mode);
      paneLens.hidden = mode !== 'lens';
      paneNode.hidden = mode !== 'node';
      if (mode === 'lens') {
        var c = chapterFor(), out = 0, inn = 0;
        chTitle.hidden = chLine.hidden = !c;
        if (c) {
          clear(chTitle);
          if (c.n) { add(chTitle, 'span', 'n', c.n); }
          add(chTitle, 'span', '', c.title);
          chLine.textContent = c.line;
        }
        passages.forEach(function (p) { p.hidden = !lensOn(p.getAttribute('data-for')); });
        sc.links.forEach(function (sl) {
          if (state.lens[sl.a.lens]) { out++; }
          if (state.lens[sl.b.lens]) { inn++; }
        });
        clear(flow);
        glyph(add(flow, 'span'), 'conducts', 'Conducts ' + num(out));
        glyph(add(flow, 'span'), 'receives', 'Receives ' + num(inn));
      }
      if (mode === 'node') {
        if (shownNode !== held.id + '@' + sc.name) {
          if (sel) { detail(sc, sel); } else { elsewhere(sc, held); }
          shownNode = held.id + '@' + sc.name;
        }
      } else { shownNode = null; }
    }
    function glyph(parent, kind, text) {
      var g = svg('svg', { 'class': 'inst-glyph', viewBox: '0 0 26 8', 'aria-hidden': 'true' }, parent);
      svg('circle', { cx: kind === 'conducts' ? 4 : 22, cy: 4, r: 3 }, g);
      svg('path', { d: kind === 'conducts' ? 'M7.5 2L25 3.7v0.6L7.5 6z' : 'M1 2L18.5 3.7v0.6L1 6z' }, g);
      if (text) { parent.appendChild(document.createTextNode(text)); }
    }
    function chevron(parent, d) {
      var g = svg('svg', { 'class': 'chev', viewBox: '0 0 10 10', 'aria-hidden': 'true' }, parent);
      svg('path', { d: d }, g);
    }

    /* The head of the node's panel: the way back, its name, its lens, and what the Atlas says it is. */
    function heading(box, n, lens, ring) {
      var back, name, line, dot;
      clear(box);
      back = add(box, 'button', 'inst-back');
      back.type = 'button';
      chevron(back, 'M6.5 1.5L3 5l3.5 3.5');
      back.appendChild(document.createTextNode('Back'));
      back.addEventListener('click', function (e) { letGo(e.detail === 0); });      // detail is 0 when the keyboard pressed it

      name = add(box, 'h3', 'inst-name', n.label);
      name.setAttribute('tabindex', '-1');
      line = add(box, 'div', 'inst-lensline');
      dot = add(line, 'span', 'inst-dot');
      dot.setAttribute('data-l', LENS[lens].id);
      if (ring !== undefined) {
        dot.classList.add('meets');
        dot.style.setProperty('--ring', 'var(--lens-' + LENS[ring].id + ')');
        add(line, 'span', '', LENS[lens].name + ' and ' + LENS[ring].name);
      } else { add(line, 'span', '', LENS[lens].name); }

      if (n.draft) {
        add(box, 'div', 'inst-small', 'Not in the Atlas yet. Its links are drafted from what this corner requires.');
      } else {
        add(box, 'div', 'inst-about', n.desc);
        add(box, 'div', 'inst-from', 'From the Atlas');
      }
      add(box, 'div', 'inst-hr');
    }
    /* A node in hand that this view cannot draw: one with no place on the corner, seen from the section,
       or a drafted satellite, seen from the chord. It stays in hand, and the panel says where it is. */
    function elsewhere(sc, n) {
      heading(paneNode, n, n.layer);
      add(paneNode, 'div', 'inst-counts', sc === sec
        ? 'It has no place on this corner. ' + num(n.deg) + ' links in the Atlas, on the chord.'
        : 'Drafted for the corner, so it is not on the chord. ' + num(sec.of[n.id] ? sec.of[n.id].links.length : 0) + ' links in the section.');
      side.scrollTop = 0;
    }

    function detail(sc, sn) {
      var n = sn.n, box = paneNode, hereN, groups = { inn: {}, out: {} }, totals = { inn: 0, out: 0 };
      heading(box, n, sn.lens, sn.kind === 's' ? sn.ring : undefined);
      hereN = sec.of[n.id] ? sec.of[n.id].links.length : 0;
      add(box, 'div', 'inst-counts', n.draft ? num(hereN) + ' links on this corner, drafted.'
        : sc === sec ? num(hereN) + ' links on this corner. ' + num(n.deg) + ' in the Atlas.'
        : num(n.deg) + ' links in the Atlas.' + (sec.of[n.id] ? ' ' + num(hereN) + ' on this corner.' : ''));

      /* Nothing receives nothing, and nothing conducts nothing. But a view cannot draw every link: the section
         draws one only when both its ends are on the corner, and the chord draws only the Atlas. What this view
         cannot draw is counted all the same, and a row leads to the view that can. */
      var far = { inn: 0, out: 0 }, drawn = { inn: 0, out: 0 };
      sn.links.forEach(function (sl) {
        var out = sl.a === sn, dir = out ? 'out' : 'inn', other = out ? sl.b : sl.a, op = sl.l.op || '-';
        var g = groups[dir][op] = groups[dir][op] || { n: 0, rows: {}, order: [] };
        var key = other.n.id + '|' + sl.l.type;
        if (!g.rows[key]) { g.rows[key] = { other: other, type: sl.l.type, n: 0, desc: [] }; g.order.push(key); }
        g.rows[key].n++; g.n++; totals[dir]++;
        if (!sl.l.draft) { drawn[dir]++; }
        if (sl.l.desc) { g.rows[key].desc.push(sl.l.desc); }
      });
      if (sc === sec) {
        far.inn = n.inA - drawn.inn; far.out = n.outA - drawn.out;
      } else if (sec.of[n.id]) {
        sec.of[n.id].links.forEach(function (sl) { if (sl.l.draft) { far[sl.a.n === n ? 'out' : 'inn']++; } });
      }
      var roles = add(box, 'div', 'inst-roles');
      [['inn', 'Receives', 'receives'], ['out', 'Conducts', 'conducts']].forEach(function (role) {
        var head = add(roles, 'div', 'inst-role');
        glyph(head, role[2]);
        add(head, 'span', 'nm', role[1]);
        add(head, 'span', 'ct', num(totals[role[0]] + far[role[0]]));
        Object.keys(groups[role[0]]).sort(function (a, b) { return groups[role[0]][b].n - groups[role[0]][a].n; }).forEach(function (op) {
          var g = groups[role[0]][op], btn = add(roles, 'button', 'inst-group'), list = add(roles, 'div', 'inst-rows');
          btn.type = 'button';
          btn.setAttribute('aria-expanded', 'true');
          chevron(btn, 'M3.5 1.5L7 5 3.5 8.5');
          add(btn, 'span', 'nm', op === '-' ? 'Drafted, not in the Atlas yet' : OP[op]);
          add(btn, 'span', 'ct', num(g.n));
          btn.addEventListener('click', function () {
            var open = btn.getAttribute('aria-expanded') !== 'true';
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            list.hidden = !open;
          });
          g.order.forEach(function (key) {
            var r = g.rows[key], row = add(list, 'button', 'inst-row');
            row.type = 'button';
            row.setAttribute('data-t', r.type);
            if (r.desc.length) { row.title = r.desc.join(' / '); }
            add(row, 'span', 'inst-swatch');
            var nm = add(row, 'span', 'nm', r.other.n.label);
            if (r.n > 1) { add(nm, 'span', 'x', ' ×' + r.n); }
            add(row, 'span', 'ty', TYPE[r.type]);
            row.addEventListener('click', function () { select(r.other.n.id, true); });
            row.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { hover(r.other.n.id); } });
            row.addEventListener('pointerleave', function () { hover(null); });
          });
        });
        if (far[role[0]] > 0) {
          var more = add(roles, 'button', 'inst-row inst-far'), there = sc === sec ? 'chord' : 'section';
          more.type = 'button';
          add(more, 'span', 'nm', num(far[role[0]]) + (totals[role[0]] ? ' more ' : ' ') + (sc === sec ? 'beyond this corner' : 'drafted for the corner'));
          add(more, 'span', 'ty', sc === sec ? 'Chord' : 'Section');
          more.addEventListener('click', function () {
            setView(there);
            var h = paneNode.querySelector('.inst-name'); if (h) { h.focus({ preventScroll: true }); }
          });
        }
      });
      side.scrollTop = 0;
    }

    /* ── acting on it ── */
    function touched() { finishReveal(); }
    function select(id, fromPanel) {
      touched();
      var sc = cur();
      if (id && !sc.of[id]) { id = null; }
      state.sel = id; state.hover = null;
      if (id) { reveal(sc.of[id]); }
      paint();
      if (id && fromPanel) { var h = paneNode.querySelector('.inst-name'); if (h) { h.focus({ preventScroll: true }); } }
    }
    /* Let the node in hand go. When the keyboard was in its panel, focus goes back to the node, not into nowhere. */
    function letGo(refocus) {
      var was = (state.sel ? cur().of[state.sel] : null) || cur().stop;
      select(null);
      if (refocus && was) { was.el.focus({ preventScroll: true }); }
    }
    function hover(id) {
      if (state.hover === id) { return; }
      state.hover = id;
      paint();
    }
    function setView(view) {
      if (view === state.view) { return; }
      touched();
      state.view = view;
      if (view === 'chord' && !cho.built) {
        buildChord();
        // The chord begins with every line on. If a node is already in hand the first time it opens,
        // it opens as the section stood, so that node's own links are what shows.
        if (state.sel) { state.links.chord = state.links.section; }
      }
      // `hidden` is set as an attribute: these are SVG elements, and the stylesheet hides .inst [hidden]
      inst.classList.toggle('view-chord', view === 'chord');   // on a phone the two views take different sheets
      [sec, cho].forEach(function (sc) { if (sc.name === view) { sc.svg.removeAttribute('hidden'); } else { sc.svg.setAttribute('hidden', ''); } });
      scaleBar.hidden = view !== 'section';
      // What is in hand stays in hand: the node, the lenses, the link types, the operations.
      state.hover = null;
      fit(cur());
      reveal(state.sel ? cur().of[state.sel] : null);
      paint();
    }
    /* A link type or an operation is chosen to be seen, so choosing one turns the links on, in both views.
       With a node in hand its own links already show, and the switches are left as they stand. */
    function showLinks() { if (!state.sel) { state.links.section = state.links.chord = true; } }
    /* A lens button: the first press shows that lens alone; after that, presses add and remove. */
    function pressSet(set, keys, k) {
      var allOn = keys.every(function (x) { return set[x]; });
      if (allOn) { keys.forEach(function (x) { set[x] = x === k; }); }
      else {
        set[k] = !set[k];
        if (!keys.some(function (x) { return set[x]; })) { keys.forEach(function (x) { set[x] = true; }); }
      }
    }
    function focusLenses() {
      // on a phone, bring the lenses that are on into the window
      var sc = cur(), xs = [];
      if (sc !== sec || !sc.canPan || state.lens.every(Boolean)) { return; }
      sc.nodes.forEach(function (sn) { if (state.lens[sn.lens] && sn.kind !== 'n') { xs.push(sn.x); } });
      if (!xs.length) { sc.nodes.forEach(function (sn) { if (state.lens[sn.lens]) { xs.push(sn.x); } }); }
      if (xs.length) { xs.sort(function (a, b) { return a - b; }); panTo(xs[Math.floor(xs.length / 2)]); }
    }
    lensButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        touched();
        var keys = LENS.map(function (l, i) { return i; });
        pressSet(state.lens, keys, lensIndex(b.getAttribute('data-lens')));
        state.sel = null;
        focusLenses();
        paint();
      });
    });
    typeButtons.forEach(function (b) {
      b.addEventListener('click', function () { touched(); pressSet(state.type, TYPES, b.getAttribute('data-type')); showLinks(); paint(); });
    });
    opButtons.forEach(function (b) {
      b.addEventListener('click', function () { touched(); pressSet(state.op, OPS, b.getAttribute('data-op')); showLinks(); paint(); });
    });
    swLenses.addEventListener('click', function () { touched(); state.colour = !state.colour; paint(); });
    swLinks.addEventListener('click', function () { touched(); state.links[state.view] = !state.links[state.view]; paint(); });
    viewButtons.forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    $('inst-lens-back').addEventListener('click', function () { touched(); state.lens = LENS.map(function () { return true; }); paint(); });
    inst.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.sel) { letGo(paneNode.contains(document.activeElement)); }
    });

    /* ── first view: the lenses arrive in the book's order, once ── */
    var timers = [], armed = false;
    function finishReveal() {
      if (!armed) { return; }
      armed = false;
      timers.forEach(clearTimeout); timers = [];
      sec.svg.classList.remove('is-armed');
    }
    function arrive() {
      LENS.forEach(function (lens, L) {
        timers.push(setTimeout(function () {
          sec.nodes.forEach(function (sn) { if (sn.lens === L) { sn.el.classList.add('in'); } });
        }, 250 + L * 300));
      });
      timers.push(setTimeout(finishReveal, 250 + LENS.length * 300 + 300));
    }

    function measure() {
      K = narrow.matches ? 1 : clamp(frame.clientWidth / 1440, 0.78, 1.4);
      frame.style.setProperty('--k', f2(K));
      fit(cur());
      paint();
    }

    buildSection();
    if (!reduce && 'IntersectionObserver' in window) {
      armed = true;
      sec.svg.classList.add('is-armed');
      new IntersectionObserver(function (entries, ob) {
        if (entries[0].isIntersecting) { ob.disconnect(); if (armed) { arrive(); } }
      }, { threshold: 0.35 }).observe(sheet);
    }
    measure();
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(measure); }
  })();

