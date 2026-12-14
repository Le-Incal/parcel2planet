/* Drawing kit for Figure 1. Zero dependencies.

   The figure is drawn by code so that it can carry far more detail than a
   hand-written SVG and still be edited: move a wall here and everything that
   stands on it moves too. This file is the vocabulary (paths, people,
   vehicles, plants). scripts/figure.js is the scene.

   Conventions
   - Units are SVG user units. In the scene 18 units are one metre.
   - Every stroke is continuous. Nothing here is dashed.
   - Line classes (styled in index.html, under ".sc-base"):
       (none) profile      c  cut, solid ink        b  profile that hides what is behind
       d  detail           e  detail that hides     f  far, beyond the section
       t  texture          k  solid ink             s  paper mask
       h  ground line      u / v  ink and paper halves of an outlined tube */

'use strict';

/* ── numbers and path data ─────────────────────────────────── */
const q = (n) => Math.round(n * 10) / 10;

function f(n) {
  let s = String(q(n));
  if (s.indexOf('0.') === 0) { s = s.slice(1); } else if (s.indexOf('-0.') === 0) { s = '-' + s.slice(2); }
  return s;
}

function nums() {
  let out = '';
  for (let i = 0; i < arguments.length; i++) {
    const s = f(arguments[i]);
    out += (i && s[0] !== '-' ? ' ' : '') + s;
  }
  return out;
}

const shorter = (a, b) => (b.length < a.length ? b : a);

class Path {
  constructor() { this.s = ''; this.x = 0; this.y = 0; this.n = 0; }

  M(x, y) { x = q(x); y = q(y); this.s += 'M' + nums(x, y); this.x = x; this.y = y; this.n++; return this; }

  L(x, y) {
    x = q(x); y = q(y);
    const dx = q(x - this.x), dy = q(y - this.y);
    if (!dx && !dy) { return this; }
    if (!dy) { this.s += shorter('H' + f(x), 'h' + f(dx)); }
    else if (!dx) { this.s += shorter('V' + f(y), 'v' + f(dy)); }
    else { this.s += shorter('L' + nums(x, y), 'l' + nums(dx, dy)); }
    this.x = x; this.y = y; this.n++;
    return this;
  }

  l(dx, dy) { return this.L(this.x + dx, this.y + dy); }
  Z() { this.s += 'Z'; this.n++; return this; }

  Q(cx, cy, x, y) { this.s += 'Q' + nums(cx, cy, x, y); this.x = q(x); this.y = q(y); this.n++; return this; }
  C(ax, ay, bx, by, x, y) { this.s += 'C' + nums(ax, ay, bx, by, x, y); this.x = q(x); this.y = q(y); this.n++; return this; }

  A(rx, ry, large, sweep, x, y) {
    this.s += 'A' + nums(rx, ry, 0, large, sweep, x, y); this.x = q(x); this.y = q(y); this.n++; return this;
  }

  line(x1, y1, x2, y2) { return this.M(x1, y1).L(x2, y2); }

  poly(pts, close) {
    pts.forEach((p, i) => { if (i) { this.L(p[0], p[1]); } else { this.M(p[0], p[1]); } });
    return close ? this.Z() : this;
  }

  rect(x, y, w, h) { return this.M(x, y).L(x + w, y).L(x + w, y + h).L(x, y + h).Z(); }

  /* a box given by two corners */
  box(x1, y1, x2, y2) { return this.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); }

  rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    return this.M(x + r, y).L(x + w - r, y).Q(x + w, y, x + w, y + r).L(x + w, y + h - r).Q(x + w, y + h, x + w - r, y + h)
      .L(x + r, y + h).Q(x, y + h, x, y + h - r).L(x, y + r).Q(x, y, x + r, y).Z();
  }

  circle(cx, cy, r) {
    this.s += 'M' + nums(cx - r, cy) + 'a' + nums(r, r, 0, 1, 0, 2 * r, 0) + 'a' + nums(r, r, 0, 1, 0, -2 * r, 0);
    this.x = q(cx - r); this.y = q(cy); this.n += 3;
    return this;
  }

  ellipse(cx, cy, rx, ry) {
    this.s += 'M' + nums(cx - rx, cy) + 'a' + nums(rx, ry, 0, 1, 0, 2 * rx, 0) + 'a' + nums(rx, ry, 0, 1, 0, -2 * rx, 0);
    this.x = q(cx - rx); this.y = q(cy); this.n += 3;
    return this;
  }

  /* an open arc of a circle, sampled, so it mirrors and merges like any polyline */
  arc(cx, cy, r, a0, a1, steps) {
    steps = steps || Math.max(3, Math.ceil(Math.abs(a1 - a0) / 22));
    for (let i = 0; i <= steps; i++) {
      const a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180;
      const x = cx + r * Math.cos(a), y = cy - r * Math.sin(a);
      if (i) { this.L(x, y); } else { this.M(x, y); }
    }
    return this;
  }

  /* horizontal ticks, vertical ticks: the small repeated marks a detailed drawing is made of */
  hticks(x, y0, y1, step, len) { for (let y = y0; y <= y1 + 0.01; y += step) { this.line(x, y, x + len, y); } return this; }
  vticks(x0, x1, y, step, len) { for (let x = x0; x <= x1 + 0.01; x += step) { this.line(x, y, x, y + len); } return this; }

  wave(x, y0, y1, amp, wl) {
    this.M(x, y0);
    const n = Math.max(1, Math.round(Math.abs(y1 - y0) / wl));
    const dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? -1 : 1;
      this.Q(x + s * amp, y0 + dy * (i + 0.5), x, y0 + dy * (i + 1));
    }
    return this;
  }
}

/* ── a layer: an ordered list of paths, painted back to front ─ */
const MERGE = { '': 1, d: 1, f: 1, t: 1, h: 1, c: 1, k: 1, s: 1, x: 1, y: 1, dot: 1, solid: 1, wash: 1, z: 1 };

class Layer {
  constructor() { this.items = []; this.lens = ''; }

  /* Everything drawn inside fn belongs to a lens, and can take that lens's colour. */
  tag(lens, fn) {
    const before = this.lens;
    this.lens = lens;
    const out = fn();
    this.lens = before;
    return out;
  }

  p(cls, style) {
    const item = { cls: cls || '', style: style || '', lens: this.lens, path: new Path() };
    this.items.push(item);
    return item.path;
  }

  text(x, y, str, opt) {
    opt = opt || {};
    this.items.push({
      raw: '<text class="sc-label" x="' + f(x) + '" y="' + f(y) + '"' +
        (opt.anchor ? ' text-anchor="' + opt.anchor + '"' : '') +
        (opt.rotate ? ' transform="rotate(' + nums(opt.rotate, x, y) + ')"' : '') + '>' + str + '</text>'
    });
  }

  segments() { return this.items.reduce((n, i) => n + (i.path ? i.path.n : 0), 0); }

  merged() {
    const merged = [];
    this.items.forEach((it) => {
      if (it.raw) { merged.push(it); return; }
      if (!it.path.s) { return; }
      const last = merged[merged.length - 1];
      if (last && !last.raw && last.cls === it.cls && last.style === it.style && last.lens === it.lens && MERGE[it.cls] && !it.style) { last.d += it.path.s; }
      else { merged.push({ cls: it.cls, style: it.style, lens: it.lens, d: it.path.s }); }
    });
    return merged;
  }

  static el(it, pad) {
    return pad + (it.raw || '<path' + (it.cls ? ' class="' + it.cls + '"' : '') +
      (it.style ? ' style="' + it.style + '"' : '') + ' d="' + it.d + '"/>');
  }

  out(pad) { return this.merged().map((it) => Layer.el(it, pad)).join('\n'); }

  /* The same paths, in the same painting order, as a run of sibling groups: one group for each
     stretch of untagged drawing, and one for each object that belongs to a lens. */
  outGroups(pad, cls) {
    const out = [];
    let lens = null;
    this.merged().forEach((it) => {
      if (it.lens !== lens) {
        if (lens !== null) { out.push(pad + '</g>'); }
        lens = it.lens;
        out.push(pad + (lens ? '<g class="' + cls + ' sc-o" data-l="' + lens + '">' : '<g class="' + cls + '">'));
      }
      out.push(Layer.el(it, pad + '  '));
    });
    if (lens !== null) { out.push(pad + '</g>'); }
    return out.join('\n');
  }
}

/* ── repeatable randomness: the drawing is the same on every build ─ */
function rng(seed) {
  let a = seed >>> 0;
  const r = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}

const rad = (deg) => deg * Math.PI / 180;

/* ── outlined tubes: limbs, cactus arms, handrails ─────────── */
function tube(L, lines, w, o) {
  o = o || {};
  const line = o.line === undefined ? 0.55 : o.line;
  const draw = (cls, width) => {
    const p = L.p(cls, 'stroke-width:' + f(width));
    lines.forEach((pts) => p.poly(pts));
  };
  draw(o.ink || 'u', w + line);
  if (!o.solid) { draw(o.paper || 'v', Math.max(0.1, w - line)); }
}

/* ── people ────────────────────────────────────────────────── */
/* Joints in body heights. x runs forward, y runs up from the feet (negative is up). */
const POSES = {
  stand: { hip: [0, -0.5], sh: [0, -0.815], head: [0.015, -0.925],
    legs: [[[-0.005, -0.26], [-0.025, 0]], [[0.02, -0.26], [0.03, 0]]],
    arms: [[[-0.02, -0.65], [-0.012, -0.49]], [[0.012, -0.65], [0.03, -0.49]]] },
  walk: { hip: [0, -0.5], sh: [0.02, -0.812], head: [0.04, -0.922],
    legs: [[[-0.035, -0.25], [-0.15, -0.015]], [[0.085, -0.265], [0.15, 0]]],
    arms: [[[0.07, -0.665], [0.13, -0.56]], [[-0.065, -0.66], [-0.1, -0.52]]] },
  sit: { hip: [0, -0.27], sh: [-0.015, -0.585], head: [0.005, -0.695],
    legs: [[[0.19, -0.275], [0.2, 0]], [[0.2, -0.285], [0.225, 0]]],
    arms: [[[0.03, -0.43], [0.14, -0.39]], [[0.045, -0.425], [0.16, -0.38]]] },
  lean: { hip: [-0.03, -0.5], sh: [0.06, -0.795], head: [0.105, -0.895],
    legs: [[[-0.03, -0.25], [-0.07, 0]], [[-0.01, -0.25], [0.02, 0]]],
    arms: [[[0.13, -0.66], [0.22, -0.625]], [[0.15, -0.665], [0.235, -0.62]]] },
  reach: { hip: [0, -0.5], sh: [0.01, -0.82], head: [0.0, -0.93],
    legs: [[[-0.02, -0.26], [-0.06, 0]], [[0.025, -0.26], [0.06, 0]]],
    arms: [[[0.06, -0.93], [0.09, -1.07]], [[0.09, -0.92], [0.14, -1.05]]] },
  signal: { hip: [0, -0.5], sh: [0, -0.815], head: [0.015, -0.925],
    legs: [[[-0.01, -0.26], [-0.04, 0]], [[0.02, -0.26], [0.04, 0]]],
    arms: [[[-0.03, -0.65], [-0.02, -0.5]], [[0.11, -0.86], [0.2, -0.99]]] },
  work: { hip: [0, -0.5], sh: [0.02, -0.812], head: [0.045, -0.92],
    legs: [[[-0.01, -0.26], [-0.04, 0]], [[0.03, -0.26], [0.05, 0]]],
    arms: [[[0.07, -0.67], [0.17, -0.62]], [[0.085, -0.68], [0.19, -0.66]]] },
  carry: { hip: [0, -0.5], sh: [0, -0.815], head: [0.015, -0.925],
    legs: [[[-0.005, -0.26], [-0.025, 0]], [[0.02, -0.26], [0.03, 0]]],
    arms: [[[-0.02, -0.65], [-0.012, -0.49]], [[0.05, -0.68], [0.075, -0.8]]] },
  kneel: { hip: [-0.02, -0.33], sh: [0.07, -0.61], head: [0.12, -0.7],
    legs: [[[0.13, -0.26], [0.1, 0]], [[0.12, -0.05], [-0.14, 0]]],
    arms: [[[0.13, -0.46], [0.22, -0.36]], [[0.15, -0.47], [0.25, -0.38]]] },
  ride: { hip: [0, -0.5], sh: [0.2, -0.76], head: [0.275, -0.845],
    legs: [[[0.24, -0.42], [0.071, -0.2]], [[0.21, -0.3], [0.203, -0.026]]],
    arms: [[[0.31, -0.62], [0.4, -0.513]], [[0.32, -0.63], [0.4, -0.513]]] },
  climb: { hip: [0, -0.5], sh: [0.03, -0.81], head: [0.055, -0.92],
    legs: [[[-0.02, -0.26], [-0.07, 0]], [[0.1, -0.3], [0.13, -0.09]]],
    arms: [[[-0.03, -0.65], [-0.02, -0.5]], [[0.08, -0.67], [0.15, -0.6]]] }
};

/* x, y is the point between the feet. o: h, dir, pose, solid, hat, hair, skirt, pack */
function person(L, x, y, o) {
  o = o || {};
  const h = o.h || 31, dir = o.dir || 1, P = POSES[o.pose || 'stand'];
  const pt = (a) => [x + dir * a[0] * h, y + a[1] * h];
  const wT = 0.142 * h, wL = 0.082 * h, wA = 0.058 * h, wN = 0.05 * h;
  const cls = { ink: o.ink || 'u', paper: o.paper || 'v', solid: !!o.solid, line: o.line };
  const hip = pt(P.hip), sh = pt(P.sh), head = pt(P.head);
  const leg = (l) => { const foot = pt(l[1]); return [hip, pt(l[0]), foot, [foot[0] + dir * 0.052 * h, foot[1]]]; };
  const arm = (a) => [[sh[0], sh[1] + 0.02 * h], pt(a[0]), pt(a[1])];
  const chest = [hip[0] + (sh[0] - hip[0]) * 0.93, hip[1] + (sh[1] - hip[1]) * 0.93];

  // One silhouette: far arm, both legs, torso, neck. Ink first, then paper, so nothing shows inside.
  const parts = [[[arm(P.arms[0])], wA], [[leg(P.legs[0]), leg(P.legs[1])], wL], [[[hip, chest]], wT], [[[sh, head]], wN]];
  if (o.skirt) { parts.push([[[hip, [hip[0] + dir * 0.01 * h, hip[1] + 0.2 * h]]], wT * 1.25]); }
  const line = cls.line === undefined ? 0.55 : cls.line;
  parts.forEach((pr) => { const p = L.p(cls.ink, 'stroke-width:' + f(pr[1] + line)); pr[0].forEach((pts) => p.poly(pts)); });
  if (!cls.solid) {
    parts.forEach((pr) => { const p = L.p(cls.paper, 'stroke-width:' + f(Math.max(0.1, pr[1] - line))); pr[0].forEach((pts) => p.poly(pts)); });
  }
  // head
  const r = (o.child ? 0.085 : 0.064) * h;
  if (cls.solid) { L.p(o.dot || 'k').circle(head[0], head[1], r + 0.2); }
  else { L.p('e').circle(head[0], head[1], r); }
  // near arm reads over the body
  tube(L, [arm(P.arms[1])], wA, cls);

  if (!cls.solid) {
    if (o.hat === 'hard') {
      L.p('e').M(head[0] - r - 0.6, head[1] - 0.5).Q(head[0], head[1] - r * 2.5, head[0] + r + 0.6, head[1] - 0.5).Z();
      L.p('d').line(head[0] - r - 0.8, head[1] - 0.4, head[0] + r + dir * 2.2 + 0.8, head[1] - 0.4);
    } else if (o.hat === 'brim') {
      L.p('e').M(head[0] - r * 0.8, head[1] - r * 0.6).Q(head[0], head[1] - r * 2.2, head[0] + r * 0.8, head[1] - r * 0.6).Z();
      L.p('d').line(head[0] - r * 2.2, head[1] - r * 0.5, head[0] + r * 2.2, head[1] - r * 0.5);
    } else if (o.hair !== false) {
      // hair: a cap of solid ink on the back of the head
      const p = L.p('k');
      p.M(head[0] + dir * r * 0.55, head[1] - r * 0.82).Q(head[0] - dir * r * 0.3, head[1] - r * 1.45, head[0] - dir * r * 1.02, head[1] - r * 0.2);
      if (o.hair === 'long') { p.L(head[0] - dir * r * 1.1, head[1] + r * 1.5).L(head[0] - dir * r * 0.5, head[1] + r * 0.9); }
      else { p.L(head[0] - dir * r * 0.9, head[1] + r * 0.45); }
      p.Q(head[0] - dir * r * 0.5, head[1] - r * 0.5, head[0] + dir * r * 0.55, head[1] - r * 0.82).Z();
    }
    if (o.pack) {
      const px = dir > 0 ? sh[0] - wT * 0.45 - 4.4 : sh[0] + wT * 0.45;
      L.p('e').rrect(px, sh[1] + 1.2, 4.4, 9, 1.6);
    }
  }
  return { hip: hip, sh: sh, head: head, hand: pt(P.arms[1][1]), hand2: pt(P.arms[0][1]), r: r };
}

/* someone asleep, seen from the side. x is the head end, y is the top of the mattress */
function sleeper(L, x, y, dir, len) {
  len = len || 29;
  L.p('e').circle(x + dir * 2.6, y - 2.4, 2.1);
  L.p('k').M(x + dir * 0.6, y - 2.6).Q(x + dir * 1.6, y - 5.4, x + dir * 4, y - 4.2).Q(x + dir * 2.2, y - 4.2, x + dir * 0.6, y - 2.6).Z();
  // the blanket over shoulder, hip and feet
  L.p('e').M(x + dir * 5, y).Q(x + dir * 7.5, y - 5.6, x + dir * 11, y - 4.6).Q(x + dir * 15, y - 5.4, x + dir * 17, y - 3.4)
    .Q(x + dir * (len - 5), y - 2.6, x + dir * (len - 2), y - 3.6).L(x + dir * len, y).Z();
  L.p('t').M(x + dir * 9, y - 4.8).Q(x + dir * 10.5, y - 2.5, x + dir * 9.5, y - 0.4).M(x + dir * 16, y - 3.9).Q(x + dir * 17.5, y - 2, x + dir * 16.5, y - 0.4);
}

/* ── vehicles ──────────────────────────────────────────────── */
/* Side elevation of a compact electric crossover, 85 long, nose toward dir.
   x is the centre, y is the road under the wheels. o.sensors adds the driverless kit. */
function car(L, x, y, dir, o) {
  o = o || {};
  const sx = (o.scale || 1), len = 85;
  const X = (lx) => x + dir * (lx - len / 2) * sx, Y = (ly) => y - ly * sx;
  const wheels = [15.5, 69.5], wr = 6.7;

  const body = L.p('b');
  body.M(X(1), Y(5)).L(X(0.3), Y(9.5)).Q(X(0), Y(15.5), X(2.5), Y(19.2)).L(X(4.2), Y(20.2))
    .Q(X(10.5), Y(25.8), X(19.5), Y(27.7)).Q(X(32), Y(29.3), X(45), Y(27.3)).Q(X(54.5), Y(24.4), X(62), Y(19.4))
    .Q(X(72), Y(18.3), X(80.5), Y(14.9)).Q(X(85), Y(13.1), X(85), Y(9.6)).L(X(84.2), Y(5));
  // rocker and wheel arches
  [1, 0].forEach((i) => {
    const c = wheels[i];
    body.L(X(c + 8.3), Y(5));
    for (let a = 20; a <= 160; a += 20) { body.L(X(c + 8.3 * Math.cos(rad(a))), Y(6.7 + 8.3 * Math.sin(rad(a)) - 1.2)); }
    body.L(X(c - 8.3), Y(5));
  });
  body.Z();

  const d = L.p('d');
  // glass, pillars, doors
  d.M(X(10.5), Y(20.6)).Q(X(15), Y(24.6), X(21), Y(26.1)).Q(X(33), Y(27.6), X(45), Y(25.9)).L(X(58.2), Y(20.1)).Z();
  d.line(X(36), Y(27), X(36), Y(20.4)).line(X(23), Y(26.4), X(21.5), Y(20.5));
  d.M(X(36), Y(20.4)).L(X(36.4), Y(7)).M(X(58.2), Y(20.1)).Q(X(59.5), Y(12), X(58.6), Y(7)).M(X(19.5), Y(20.5)).Q(X(22.5), Y(13), X(24.5), Y(11.5));
  d.line(X(8), Y(7), X(78), Y(7));
  d.line(X(27.5), Y(18), X(31.5), Y(18)).line(X(49), Y(18), X(53), Y(18));
  // mirror, lamps, charge flap
  d.M(X(56.4), Y(20.4)).L(X(58.8), Y(22.6)).L(X(60.6), Y(21.6)).L(X(59.2), Y(20.2)).Z();
  d.M(X(79), Y(15.4)).L(X(84.2), Y(12.9)).L(X(84.7), Y(11.4)).L(X(79.6), Y(13.6)).Z();
  d.M(X(0.6), Y(16.2)).L(X(3.6), Y(19.6)).L(X(5.2), Y(18.6)).L(X(1.4), Y(14.6)).Z();
  d.rect(Math.min(X(64), X(67)), Y(15.6), 3 * sx, 2.4 * sx);
  // the seats, seen through the glass: headrests and a wheel with nobody behind it
  d.rrect(Math.min(X(39.5), X(42.5)), Y(25.4), 3 * sx, 3.6 * sx, 1).rrect(Math.min(X(25.5), X(28.5)), Y(25.6), 3 * sx, 3.6 * sx, 1);
  d.line(X(41), Y(21.8), X(41), Y(20.5)).line(X(27), Y(22), X(27), Y(20.6));
  d.line(X(49.6), Y(23.6), X(52), Y(20.6));

  wheels.forEach((c) => {
    L.p('k').circle(X(c), Y(wr), wr * sx);
    L.p('s').circle(X(c), Y(wr), 4.3 * sx);
    const w = L.p('d');
    w.circle(X(c), Y(wr), 4.3 * sx).circle(X(c), Y(wr), 1.1 * sx);
    for (let a = 18; a < 360; a += 72) { w.line(X(c) + 1.1 * sx * Math.cos(rad(a)), Y(wr) + 1.1 * sx * Math.sin(rad(a)), X(c) + 4.3 * sx * Math.cos(rad(a)), Y(wr) + 4.3 * sx * Math.sin(rad(a))); }
  });

  if (o.sensors) {
    // roof dome on its pedestal, and the small units at the corners
    const e = L.p('e');
    e.M(X(29.5), Y(28.9)).L(X(31), Y(30.6)).L(X(39), Y(30.6)).L(X(40.5), Y(28.7)).Z();
    e.M(X(31.6), Y(30.6)).L(X(31.6), Y(34)).Q(X(35), Y(35.6), X(38.4), Y(34)).L(X(38.4), Y(30.6)).Z();
    e.rrect(Math.min(X(73), X(75.6)), Y(19.4), 2.6, 2.6, 0.8).rrect(Math.min(X(2), X(4.6)), Y(22.6), 2.6, 2.6, 0.8);
    e.rrect(Math.min(X(45.5), X(48.5)), Y(28.9), 3, 1.7, 0.6);
    L.p('d').line(X(31.6), Y(32.4), X(38.4), Y(32.4)).line(X(31.6), Y(33.2), X(38.4), Y(33.2));
  }
  return { dome: [X(35), Y(33)], top: Y(35.6) };
}

/* a pickup seen from behind, x centre, y road */
function pickupRear(L, x, y) {
  L.p('k').rect(x - 17.5, y - 8.5, 5.4, 8.5).rect(x + 12.1, y - 8.5, 5.4, 8.5);
  const b = L.p('b');
  b.M(x - 16.5, y - 4.5).L(x - 17, y - 21).Q(x - 17, y - 22.5, x - 15.5, y - 22.5).L(x - 12.6, y - 22.5).L(x - 11.2, y - 33).Q(x - 10.8, y - 34.6, x - 9, y - 34.6)
    .L(x + 9, y - 34.6).Q(x + 10.8, y - 34.6, x + 11.2, y - 33).L(x + 12.6, y - 22.5).L(x + 15.5, y - 22.5).Q(x + 17, y - 22.5, x + 17, y - 21).L(x + 16.5, y - 4.5).Z();
  const d = L.p('d');
  d.rrect(x - 9.3, y - 32.6, 18.6, 8.4, 1.2).rect(x - 12.6, y - 21, 25.2, 11).line(x - 3.2, y - 19, x + 3.2, y - 19);
  L.p('t').line(x - 6.6, y - 25.6, x - 2.2, y - 31.2).line(x - 3.6, y - 25.6, x + 0.8, y - 31.2).line(x + 3, y - 25.6, x + 6.4, y - 30);
  d.rect(x - 16.2, y - 20.6, 2.6, 8.4).rect(x + 13.6, y - 20.6, 2.6, 8.4).line(x - 16.2, y - 16.4, x - 13.6, y - 16.4).line(x + 13.6, y - 16.4, x + 16.2, y - 16.4);
  d.rect(x - 17.6, y - 9.6, 35.2, 4).rect(x - 4, y - 9, 8, 2.8);
  d.M(x - 12, y - 28).L(x - 15.4, y - 28.6).L(x - 15.4, y - 25.4).L(x - 12.3, y - 25.6).M(x + 12, y - 28).L(x + 15.4, y - 28.6).L(x + 15.4, y - 25.4).L(x + 12.3, y - 25.6);
  d.line(x + 8.2, y - 5.6, x + 8.2, y - 3.4).line(x + 6.2, y - 3.4, x + 10.2, y - 3.4);
}

/* a bicycle, x is midway between the wheels, y is the floor. o.hang stands it on its back wheel */
function bike(L, x, y, dir, o) {
  o = o || {};
  const R = 5.9, wb = 18.4;
  // standing: along the floor. hanging: rotated a quarter turn, back wheel low, against a wall at x
  const T = o.hang ? (px, py) => [x + dir * py, y - (px + wb / 2 + R)] : (px, py) => [x + dir * px, y - py];
  const rear = T(-wb / 2, R), front = T(wb / 2, R), bb = T(-1.6, R + 0.4), seat = T(-4.6, R + 10.5), headT = T(6.4, R + 10.2);
  const w = L.p('d');
  w.circle(rear[0], rear[1], R).circle(front[0], front[1], R).circle(rear[0], rear[1], 0.9).circle(front[0], front[1], 0.9);
  const fr = L.p('');
  fr.poly([rear, bb, headT, seat, rear]).line(bb[0], bb[1], seat[0], seat[1]).line(headT[0], headT[1], front[0], front[1]);
  const sdl = T(-5.4, R + 12.6), bar = T(7, R + 13);
  fr.line(seat[0], seat[1], sdl[0], sdl[1]).line(headT[0], headT[1], bar[0], bar[1]);
  const s1 = T(-8, R + 12.9), s2 = T(-3.4, R + 12.6), b1 = T(5.2, R + 13.4), b2 = T(9.6, R + 12.6);
  fr.line(s1[0], s1[1], s2[0], s2[1]).line(b1[0], b1[1], b2[0], b2[1]);
}

/* the sidewalk delivery robot: a cooler on six wheels with a flag. x centre, y sidewalk */
function robot(L, x, y, dir, cls) {
  cls = cls || {};
  const body = L.p(cls.body || 'b');
  body.M(x - 7.6, y - 3.4).L(x - 7.6, y - 9.4).Q(x - 7.6, y - 12.6, x - 4, y - 12.6).L(x + 4.6, y - 12.6).Q(x + 7.6, y - 12.6, x + 7.6, y - 9.2).L(x + 7.6, y - 3.4).Q(x + 7.6, y - 2.2, x + 6, y - 2.2).L(x - 6, y - 2.2).Q(x - 7.6, y - 2.2, x - 7.6, y - 3.4).Z();
  const d = L.p(cls.detail || 'd');
  d.line(x - 7.6, y - 9.6, x + 7.6, y - 9.6).line(x - 7.6, y - 4.6, x + 7.6, y - 4.6);
  d.rrect(x + dir * 7.6 - (dir > 0 ? 2.6 : 0), y - 8.6, 2.6, 2.6, 0.6);
  d.rect(x - 2.2, y - 14.4, 4.4, 1.8);                             // the LIDAR puck
  d.M(x - dir * 5.4, y - 12.6).L(x - dir * 5.4, y - 27).L(x - dir * 1.4, y - 25.6).L(x - dir * 5.4, y - 24.2);   // the flag
  [-5.2, 0, 5.2].forEach((dx) => {
    if (cls.outline) { d.circle(x + dx, y - 1.9, 1.9); }
    else { L.p('k').circle(x + dx, y - 1.9, 1.9); L.p('s').circle(x + dx, y - 1.9, 0.7); }
  });
  return { puck: [x, y - 14.4] };
}

/* ── plants of the Salt River Valley ───────────────────────── */
/* A Mexican fan palm (Washingtonia robusta), as it stands on a Phoenix street: a very tall, slim trunk ringed
   with leaf scars and swollen at the foot; a small, open, shaggy crown; long stems that arch; fan blades split
   into narrow segments whose tips hang; the lowest fronds hanging against the trunk; and under the crown a short
   skirt of dead fronds. Drawn from a photograph of one.

   The palm has always taken 136 numbers from the drawing's one random sequence, so it goes on taking exactly
   136 and draws its own irregularity from a private one. Nothing drawn after the palm moves when the palm changes.
   It reports what it drew, so the tests can hold its character. */
function fanPalm(L, x, y, hgt, r, o) {
  o = o || {};
  for (let i = 0; i < 136; i++) { r(); }
  const q = rng(o.seed || 57), lean = o.lean || 0, top = y - hgt, cx = x + lean, wb = 3.2, wt = 2.05;
  const half = (k) => wb + (wt - wb) * k + (k < 0.075 ? Math.pow((0.075 - k) / 0.075, 2) * 3.3 : 0);
  const mid = (k) => x + lean * k * k;

  // the trunk: slim, tapering, swollen at the foot
  const ks = [0, 0.008, 0.018, 0.03, 0.045, 0.06, 0.075, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const edge = (s) => ks.map((k) => [mid(k) + s * half(k), y - hgt * k]);
  L.p('b').poly(edge(-1).concat(edge(1).reverse()), true);
  // leaf scars ring it all the way up: close-set as texture, and every so often as a line the underlay keeps
  const tx = L.p('t');
  for (let k = 0.012; k < 0.985; k += 3.3 / hgt) { tx.M(mid(k) - half(k), y - hgt * k).Q(mid(k), y - hgt * k + 1.4, mid(k) + half(k), y - hgt * k); }
  const ring = L.p('d');
  let rings = 0;
  for (let k = 0.085; k < 0.9; k += (5.2 + 3.4 * (1 - k)) / hgt) {
    const py = y - hgt * k + q.in(-0.6, 0.6);
    ring.M(mid(k) - half(k), py).Q(mid(k), py + 1.3, mid(k) + half(k), py);
    rings++;
  }
  // the foot is rough where the old boots were
  for (let i = 0; i < 5; i++) {
    const k0 = q.in(0.004, 0.03), s = -0.8 + i * 0.4 + q.in(-0.1, 0.1);
    ring.M(mid(k0) + s * half(k0), y - hgt * k0).L(mid(k0 + 0.03) + s * half(k0 + 0.03), y - hgt * (k0 + q.in(0.02, 0.04)));
  }

  // the skirt: dead fronds folded down against the trunk, kept short as the city trims it
  const ax = cx, ay = top - 2, sk0 = top + 9, sk1 = top + q.in(34, 40), skirt = [];
  const lft = [], rgt = [];
  for (let i = 0; i <= 5; i++) {
    const k = i / 5, w = wt + 2.6 + 3.4 * Math.sin(Math.PI * Math.min(1, k * 1.15) * 0.62), yy = sk0 + (sk1 - sk0) * k;
    lft.push([ax - w - q.in(0, 1.6), yy + q.in(-1, 1)], [ax - w + 1.1, yy + 2.2]);
    rgt.push([ax + w + q.in(0, 1.6), yy + q.in(-1, 1)], [ax + w - 1.1, yy + 2.2]);
  }
  const hem = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6; hem.push([ax - wt - 3.4 + (2 * wt + 6.8) * u, sk1 + (i % 2 ? q.in(3, 7.5) : q.in(-0.5, 1.5))]); }
  skirt.push.apply(skirt, lft); skirt.push.apply(skirt, hem); skirt.push.apply(skirt, rgt.reverse());
  L.p('e').poly(skirt, true);
  const sd = L.p('d');
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, x0 = ax + (u - 0.5) * (2 * wt + 3) + q.in(-0.6, 0.6), y0 = sk0 + q.in(0, 5), len = q.in(11, 20);
    const x1 = ax + (u - 0.5) * (2 * wt + 9.5) + q.in(-1, 1);
    sd.M(x0, y0).Q(x0 + (x1 - x0) * 0.2, y0 + len * 0.5, x1, Math.min(sk1 + 2, y0 + len));
  }

  // the living crown
  const n = o.fronds || 15, fr = [];
  for (let i = 0; i < n; i++) {
    const a0 = -76 + (i / (n - 1)) * 332 + q.in(-6, 6);
    fr.push({ a0: a0, e: Math.sin(rad(a0)), z: q() });
  }
  // upright ones stand behind; the lower a frond, the nearer it hangs, and the lowest lie over the skirt
  fr.sort((p1, p2) => (p2.e + p2.z * 0.5) - (p1.e + p1.z * 0.5));
  const dirs = [];
  let minX = Infinity, maxX = -Infinity, hang = 0, droops = 0;
  fr.forEach((f) => {
    const side = Math.cos(rad(f.a0)) >= 0 ? 1 : -1, low = 1 - f.e;           // low: 0 upright, 1 level, 2 straight down
    const P = q.in(14, 20) * (f.e > 0.8 ? 0.8 : 1), ux = Math.cos(rad(f.a0)), uy = -Math.sin(rad(f.a0));
    // the stem leaves the bud along its own direction, then its weight brings the end down
    const sag = P * low * q.in(0.16, 0.3);
    const ex = ax + ux * P * (1 - 0.1 * low), ey = ay + uy * P + sag;
    const c1x = ax + ux * P * 0.58, c1y = ay + uy * P * 0.62 - (low > 0.4 ? 1.5 : 0);
    L.p('d').M(ax + ux * 1.5, ay + uy * 1.5).Q(c1x, c1y, ex, ey);
    // the blade carries on where the stem was heading, and turns further toward the ground
    let ab = Math.atan2(-(ey - c1y), ex - c1x) * 180 / Math.PI;
    const turn = low * q.in(6, 16);
    ab = side > 0 ? Math.max(-88, ab - turn) : (ab < 0 ? ab + 360 : ab) + turn;
    if (side < 0) { ab = Math.min(268, ab); }
    const R = q.in(9.5, 13) * (f.e > 0.8 ? 0.88 : 1), S = q.in(150, 205), flat = q.in(0.62, 1), m = 11;
    const bx = Math.cos(rad(ab)), by = -Math.sin(rad(ab)), px = -by, py = bx;       // along the blade, and across it
    const at = (deg, len) => { const al = Math.cos(rad(deg)) * len, ac = Math.sin(rad(deg)) * len * flat; return [ex + bx * al + px * ac, ey + by * al + py * ac]; };
    const g = q.in(0.26, 0.48), pts = [], ribs = [];
    let fell = 0;
    for (let j = 0; j < m; j++) {
      const u = j / (m - 1) - 0.5, deg = S * u, len = R * (1 - 0.3 * Math.pow(2 * Math.abs(u), 2)) * q.in(0.86, 1.08);
      const t0 = at(deg, len), dx = (t0[0] - ex) / len, dy = (t0[1] - ey) / len;
      // a segment is stiff for most of its length, then its tip hangs: most where it reaches out level, least where it stands
      const drop = len * g * (0.25 + 0.75 * Math.abs(dx)) * (dy < -0.6 ? 0.45 : 1);
      const knee = at(deg - 3.5, len * 0.66), tip = [t0[0], t0[1] + drop];
      if (j === 0) { pts.push(at(deg - S / (m - 1) / 2, R * 0.3)); }
      pts.push([knee[0], knee[1] + drop * 0.22], tip);
      pts.push(at(deg + S / (m - 1) / 2, j === m - 1 ? R * 0.3 : R * q.in(0.44, 0.56)));
      if (j % 2 === 1) { ribs.push([ex + (tip[0] - ex) * 0.6, ey + (tip[1] - ey) * 0.6 - drop * 0.3]); }
      fell = Math.max(fell, drop);
      minX = Math.min(minX, tip[0]); maxX = Math.max(maxX, tip[0]);
    }
    pts.push([ex, ey]);
    L.p('e').poly(pts, true);
    const rb = L.p('d');
    ribs.forEach((p) => rb.line(ex, ey, p[0], p[1]));
    if (ey > ay + 2) { hang++; }
    if (fell >= 1.5) { droops++; }
    dirs.push(Math.atan2(-(ey - ay), ex - ax) * 180 / Math.PI);
  });
  return { crown: [ax, ay], fronds: dirs, width: maxX - minX, hang: hang, droop: droops, rings: rings, skirt: true };
}

/* a branching desert tree: palo verde, low forks, a fine open crown */
function paloVerde(L, x, y, r, o) {
  o = o || {};
  const len0 = o.len || 21, depth0 = o.depth || 4;
  const heavy = L.p('d'), mid = L.p('t'), twig = L.p('t'), leaf = L.p('t');
  const tips = [];
  const grow = (x0, y0, a, len, depth) => {
    const bend = r.in(-9, 9);
    const x1 = x0 + Math.cos(rad(a)) * len, y1 = y0 - Math.sin(rad(a)) * len;
    const mx = (x0 + x1) / 2 + Math.cos(rad(a + 90)) * bend * len * 0.012, my = (y0 + y1) / 2 - Math.sin(rad(a + 90)) * bend * len * 0.012;
    (depth >= depth0 - 1 ? heavy : depth >= depth0 - 2 ? mid : twig).M(x0, y0).Q(mx, my, x1, y1);
    if (depth === 0) { tips.push([x1, y1, a]); return; }
    const kids = depth >= depth0 - 1 ? 2 : (r() < 0.55 ? 2 : 3);
    for (let i = 0; i < kids; i++) {
      const spread = kids === 2 ? (i ? 1 : -1) * r.in(16, 30) : (i - 1) * r.in(24, 36);
      let na = a + spread;
      na += (90 - na) * 0.07;                       // a slight pull back toward the light
      if (na < 8) { na = 8 + r.in(0, 12); } if (na > 172) { na = 172 - r.in(0, 12); }
      grow(x1, y1, na, len * r.in(0.66, 0.8), depth - 1);
    }
  };
  (o.stems || [104, 82, 61]).forEach((a) => grow(x + r.in(-1.2, 1.2), y, a, len0 * r.in(0.9, 1.1), depth0));
  tips.forEach((tp) => {
    for (let i = 0; i < 4; i++) {
      const a = rad(tp[2] + r.in(-70, 70)), ox = tp[0] + r.in(-3.6, 3.6), oy = tp[1] + r.in(-3.6, 3.6);
      leaf.line(ox, oy, ox + Math.cos(a) * 1.9, oy - Math.sin(a) * 1.9);
    }
  });
  return { tips: tips };
}

/* creosote: many thin stems from one crown, small resinous leaves */
function creosote(L, x, y, r, size) {
  size = size || 15;
  const st = L.p('d'), lf = L.p('t');
  for (let i = 0; i < 11; i++) {
    const a = 28 + (i / 10) * 124 + r.in(-5, 5), len = size * r.in(0.7, 1.05);
    const x1 = x + Math.cos(rad(a)) * len, y1 = y - Math.sin(rad(a)) * len;
    st.M(x + r.in(-1.2, 1.2), y).Q(x + Math.cos(rad(a)) * len * 0.5 + r.in(-1.5, 1.5), y - Math.sin(rad(a)) * len * 0.6, x1, y1);
    for (let j = 0; j < 2; j++) {
      const b = a + (j ? 1 : -1) * r.in(16, 34), l2 = len * r.in(0.3, 0.45);
      const x2 = x1 + Math.cos(rad(b)) * l2, y2 = y1 - Math.sin(rad(b)) * l2;
      st.line(x1, y1, x2, y2);
      for (let k = 0; k < 3; k++) { const lx = x2 + r.in(-2, 2), ly = y2 + r.in(-2, 2); lf.line(lx, ly, lx + r.in(-1, 1), ly - 1.1); }
    }
  }
}

function agave(L, x, y, size) {
  size = size || 12;
  const p = L.p('e');
  [-74, -52, -30, -9, 12, 34, 56, 76].forEach((a, i) => {
    const len = size * (0.78 + 0.22 * Math.cos(rad(a))) * (i % 2 ? 1 : 0.92);
    const tx = x + Math.sin(rad(a)) * len, ty = y - Math.cos(rad(a)) * len;
    const nx = Math.cos(rad(a)) * 1.5, ny = Math.sin(rad(a)) * 1.5;
    p.M(x - nx, y - ny).Q(x + Math.sin(rad(a)) * len * 0.5 - nx * 1.1, y - Math.cos(rad(a)) * len * 0.5 - ny * 1.1, tx, ty)
      .Q(x + Math.sin(rad(a)) * len * 0.5 + nx * 1.1, y - Math.cos(rad(a)) * len * 0.5 + ny * 1.1, x + nx, y + ny).Z();
  });
}

function ocotillo(L, x, y, r, hgt) {
  hgt = hgt || 46;
  const c = L.p('d'), th = L.p('t');
  for (let i = 0; i < 9; i++) {
    const a = 62 + (i / 8) * 56 + r.in(-3, 3), len = hgt * r.in(0.78, 1.04), sway = r.in(-5, 5);
    const x1 = x + Math.cos(rad(a)) * len + sway, y1 = y - Math.sin(rad(a)) * len;
    const mx = x + Math.cos(rad(a)) * len * 0.5 - sway * 0.6, my = y - Math.sin(rad(a)) * len * 0.5;
    c.M(x + r.in(-1.4, 1.4), y).Q(mx, my, x1, y1);
    for (let k = 0.3; k < 1; k += 0.11) {
      const bx = (1 - k) * (1 - k) * x + 2 * (1 - k) * k * mx + k * k * x1, by = (1 - k) * (1 - k) * y + 2 * (1 - k) * k * my + k * k * y1;
      th.line(bx - 1.1, by - 0.4, bx + 1.1, by + 0.4);
    }
  }
}

function barrel(L, x, y, w, hgt) {
  const p = L.p('e');
  p.M(x - w / 2, y).Q(x - w / 2 - 1, y - hgt * 0.7, x - w * 0.3, y - hgt * 0.96).Q(x, y - hgt * 1.08, x + w * 0.3, y - hgt * 0.96).Q(x + w / 2 + 1, y - hgt * 0.7, x + w / 2, y).Z();
  const t = L.p('t');
  [-0.26, 0, 0.26].forEach((k) => t.M(x + w * k, y).Q(x + w * k * 1.5, y - hgt * 0.6, x + w * k * 0.6, y - hgt));
}

/* a plant in a pot: indoors, on balconies */
function potted(L, x, y, r, o) {
  o = o || {};
  const w = o.w || 5, hgt = o.h || 5, leafH = o.leaf || 12;
  const d = L.p('d');
  for (let i = 0; i < (o.n || 6); i++) {
    const a = 50 + (i / ((o.n || 6) - 1)) * 80 + r.in(-6, 6), len = leafH * r.in(0.65, 1.05);
    const x1 = x + Math.cos(rad(a)) * len, y1 = y - hgt - Math.sin(rad(a)) * len;
    d.M(x, y - hgt).Q(x + Math.cos(rad(a)) * len * 0.6 + (a < 90 ? 1.5 : -1.5), y - hgt - Math.sin(rad(a)) * len * 0.75, x1 + (a < 90 ? 2 : -2), y1 + 1.6);
  }
  L.p('e').poly([[x - w / 2, y - hgt], [x + w / 2, y - hgt], [x + w / 2 - 0.9, y], [x - w / 2 + 0.9, y]], true);
}

/* ── textures ──────────────────────────────────────────────── */
/* parallel pen strokes inside a rectangle: the tone in a line drawing */
function hatchV(p, x0, y0, x1, y1, step) { for (let x = x0 + step / 2; x < x1; x += step) { p.line(x, y0, x, y1); } return p; }
function hatchH(p, x0, y0, x1, y1, step) { for (let y = y0 + step / 2; y < y1; y += step) { p.line(x0, y, x1, y); } return p; }
function hatchD(p, x0, y0, x1, y1, step, dir) {
  const hgt = y1 - y0;
  for (let c = x0 - hgt + step / 2; c < x1; c += step) {
    const t0 = Math.max(0, x0 - c), t1 = Math.min(hgt, x1 - c);
    if (t1 - t0 < 0.8) { continue; }
    if (dir < 0) { p.line(x0 + x1 - (c + t0), y1 - t0, x0 + x1 - (c + t1), y1 - t1); }
    else { p.line(c + t0, y1 - t0, c + t1, y1 - t1); }
  }
  return p;
}

function stipple(p, r, n, inside, len) {
  let guard = 0;
  while (n > 0 && guard++ < 20000) {
    const pt = inside(r);
    if (!pt) { continue; }
    p.M(pt[0], pt[1]).l(len === undefined ? 0.5 : len, 0);
    n--;
  }
}

function blob(p, r, cx, cy, rx, ry) {
  const n = 5, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.in(-0.25, 0.25), k = r.in(0.78, 1.18);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  p.M(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); p.Q(pts[i][0], pts[i][1], m[0], m[1]); }
  p.Z();
}

module.exports = {
  Path, Layer, rng, rad, f, nums, tube, person, sleeper, POSES,
  car, pickupRear, bike, robot, fanPalm, paloVerde, creosote, agave, ocotillo, barrel, potted, stipple, blob, hatchV, hatchH, hatchD
};
