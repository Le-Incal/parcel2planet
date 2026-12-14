#!/usr/bin/env node
/* The underlay of Translationship: the corner of 32nd Street and Indian School Road,
   Phoenix, cut in section just west of the intersection and seen looking east.
   North is on the left. Zero dependencies.

     node scripts/figure.js          print the size of the drawing
     npm run sync                    write it into index.html

   This drawing was Figure 1. It is now the gray sheet the instrument works on. It draws
   objects only. Lenses, nodes, links and names are set by the page script from the Atlas
   data, at the positions in content/section.json. If an object moves here, move its node there.

   The drawing is a pen section in the tradition of the detailed architectural
   cutaway: what the blade cuts is solid ink, what stands beyond is line, and
   tone comes from hatching. Every line is continuous.

   Scale: 18 units to the metre. The sidewalk is at y = 452.

   What the text of the Introduction puts in the scene, and where it is here:
     you, on the corner .............. north sidewalk, at the curb ramp
     the delivery robot and its LIDAR . behind you, rolling toward the ramp
     the Waymo, no one inside ......... in the intersection, waiting to turn left
     the crane and its panel .......... south end of the building, top floor
     Chris, third floor, a balcony .... north face, second residential level
     the stairs to the parking garage . the core in the middle of the section
     the fire exit sign, the ADA ramp . each stair landing; the entrance
     the weather station next door .... the roof on the left
     the utility meter ................ pedestal at the property line
     the traffic camera ............... on the signal mast arm
     caliche .......................... the hardpan the footings bear on */

'use strict';

const K = require('./figure-kit.js');
const { Layer, rng, rad, tube, person, sleeper, car, pickupRear, bike, robot, fanPalm, paloVerde, creosote,
  agave, ocotillo, barrel, potted, stipple, blob, hatchV, hatchH, hatchD } = K;

const W = 1200, H = 560, G = 452;

/* plan positions, north to south */
const X = {
  lb: 150,                      // south face of the building next door
  ramp: 213, nCurb: 240, crown: 395, sCurb: 550, sWalk: 553,
  pl: 592,                      // property line, back of sidewalk
  b0: 664, b1: 1000,            // the four-story building
  core0: 790, core1: 874, st0: 811, st1: 853,
  lobby: 745
};
/* levels of the four-story building: top of floor, underside of the ceiling above */
const LV = [
  { f: 446, c: 389 },           // 1  lobby and parking
  { f: 381, c: 334 },           // 2
  { f: 327, c: 280 },           // 3  Chris
  { f: 273, c: 226 }            // 4
];
const ROOF = 219, PARAPET = 203;

const roadY = (x) => (x <= 247 ? 455.2 - (x - 240) / 7 * 0.3 : x <= X.crown ? 454.9 - (x - 247) / 148 * 3
  : x <= 543 ? 451.9 + (x - X.crown) / 148 * 3 : 454.9 + (x - 543) / 7 * 0.3);

/* the caliche: an uneven hardpan about two metres down */
const calTop = (x) => 487 + 3.5 * Math.sin(x / 83) + 2.2 * Math.sin(x / 31 + 1.3);
const calBot = (x) => 533 + 4 * Math.sin(x / 97 + 2) + 2.5 * Math.sin(x / 41);

/* ══ furniture and fittings ════════════════════════════════════ */
function door(L, x, yf, w) {
  w = w || 15;
  L.p('d').rect(x, yf - 37, w, 37).rect(x + 1.6, yf - 35.4, w - 3.2, 14).rect(x + 1.6, yf - 19.4, w - 3.2, 17).line(x + w - 3.4, yf - 18.4, x + w - 3.4, yf - 16);
}

/* the lift, seen from each landing: two leaves, a call button, the floor indicator */
function liftDoor(L, x, yf) {
  L.p('d').rect(x, yf - 36, 12.6, 36).line(x + 6.3, yf - 36, x + 6.3, yf).rect(x + 3.6, yf - 41, 5.4, 2.6).line(x + 14.4, yf - 19, x + 14.4, yf - 16.6);
}

function exitSign(L, x, yc) {
  L.tag('governance', () => {
    L.p('d').line(x + 2, yc, x + 2, yc + 2.6).line(x + 8, yc, x + 8, yc + 2.6);
    L.p('e').rect(x, yc + 2.6, 10, 4.6);
    L.p('t').line(x + 2, yc + 4.9, x + 6, yc + 4.9).M(x + 6.4, yc + 3.6).L(x + 8.2, yc + 4.9).L(x + 6.4, yc + 6.2);
  });
}

function kitchen(L, x, yf, w, r, fridge) {
  const d = L.p('d');
  d.rect(x, yf - 16, w, 16).line(x, yf - 1.8, x + w, yf - 1.8);
  for (let i = 1; i * 7.5 < w - 2; i++) { d.line(x + i * 7.5, yf - 15, x + i * 7.5, yf - 1.8); }
  d.rect(x, yf - 39, w, 13);
  for (let i = 1; i * 7.5 < w - 2; i++) { d.line(x + i * 7.5, yf - 39, x + i * 7.5, yf - 26); }
  L.p('').line(x - 0.8, yf - 16.5, x + w + 0.8, yf - 16.5);
  // tap, kettle, a row of jars
  d.M(x + 5, yf - 16.5).L(x + 5, yf - 20.5).Q(x + 5, yf - 22, x + 7.2, yf - 22).L(x + 7.2, yf - 20.8);
  d.rrect(x + w - 8, yf - 21, 4.2, 4.4, 1).line(x + w - 3.8, yf - 19.6, x + w - 2.4, yf - 20.4);
  const t = L.p('t');
  for (let i = 0; i < 4; i++) { t.rect(x + 11 + i * 2.6, yf - 19.4 - (i % 2), 1.7, 2.9 + (i % 2)); }
  hatchH(t, x + 0.6, yf - 25.6, x + w - 0.6, yf - 17.2, 2.1);
  if (fridge !== undefined) {
    d.rect(fridge, yf - 32.5, 12.6, 32.5).line(fridge, yf - 22.5, fridge + 12.6, yf - 22.5)
      .line(fridge + 1.6, yf - 30.5, fridge + 1.6, yf - 24.5).line(fridge + 1.6, yf - 20.5, fridge + 1.6, yf - 9);
  }
}

function sofa(L, x, yf, w) {
  const e = L.p('e');
  e.rrect(x - 3.4, yf - 12.4, 4.2, 11.4, 1.6).rrect(x + w - 0.8, yf - 12.4, 4.2, 11.4, 1.6);
  e.rrect(x, yf - 16.5, w, 9.5, 2);
  e.rrect(x, yf - 8.4, w / 2, 5, 1.4).rrect(x + w / 2, yf - 8.4, w / 2, 5, 1.4);
  L.p('d').line(x, yf - 3.4, x + w, yf - 3.4).line(x + 1, yf - 1.2, x + 1, yf).line(x + w - 1, yf - 1.2, x + w - 1, yf).line(x + w / 2, yf - 16.5, x + w / 2, yf - 8.4);
}

/* an easy chair, a dining chair, an office chair, seen from the side. dir is the way the sitter faces */
function armchair(L, x, yf, dir) {
  L.p('e').M(x - dir * 7, yf - 1.6).L(x - dir * 8.2, yf - 19).Q(x - dir * 8.2, yf - 21, x - dir * 6, yf - 20.6).L(x - dir * 3.2, yf - 9.4)
    .L(x + dir * 7, yf - 9.8).Q(x + dir * 8.6, yf - 9.4, x + dir * 8.2, yf - 7.6).L(x + dir * 7.4, yf - 1.6).Z();
  L.p('d').line(x - dir * 5.6, yf - 13.4, x + dir * 5, yf - 13.8).line(x + dir * 5, yf - 13.8, x + dir * 5, yf - 9.8)
    .line(x - dir * 6.2, yf - 1.6, x - dir * 6.2, yf).line(x + dir * 6.4, yf - 1.6, x + dir * 6.4, yf);
}
function chair(L, x, yf, dir) {
  L.p('').M(x - dir * 4.6, yf - 18.4).L(x - dir * 4, yf - 8.4).L(x + dir * 4.4, yf - 8.4)
    .M(x - dir * 4, yf - 8.4).L(x - dir * 4.4, yf).M(x + dir * 4, yf - 8.4).L(x + dir * 4.2, yf);
  L.p('d').line(x - dir * 4.2, yf - 4, x + dir * 4, yf - 4);
}
function officeChair(L, x, yf, dir) {
  L.p('').M(x - dir * 5.2, yf - 21).Q(x - dir * 6.4, yf - 14, x - dir * 4.4, yf - 9).L(x + dir * 4.2, yf - 9)
    .M(x, yf - 9).L(x, yf - 2.6).M(x - 5, yf - 1.2).L(x, yf - 2.8).L(x + 5, yf - 1.2);
  L.p('k').circle(x - 5, yf - 0.7, 0.75).circle(x + 5, yf - 0.7, 0.75);
}
function stool(L, x, yf) {
  L.p('').line(x - 3.2, yf - 12.6, x + 3.2, yf - 12.6).line(x - 2.4, yf - 12.6, x - 3.6, yf).line(x + 2.4, yf - 12.6, x + 3.6, yf);
  L.p('d').line(x - 3.1, yf - 4.6, x + 3.1, yf - 4.6);
}
function table(L, x0, x1, yf, h, o) {
  o = o || {};
  L.p('c').rect(x0, yf - h, x1 - x0, 1.1);
  if (o.pedestal) { L.p('').line((x0 + x1) / 2, yf - h + 1, (x0 + x1) / 2, yf).line((x0 + x1) / 2 - 4, yf, (x0 + x1) / 2 + 4, yf); }
  else { L.p('').line(x0 + 1.6, yf - h + 1, x0 + 1.6, yf).line(x1 - 1.6, yf - h + 1, x1 - 1.6, yf); }
}
function bed(L, x, yf, dir, len) {
  len = len || 38;
  const a = Math.min(x, x + dir * len);
  L.p('e').rect(dir > 0 ? x - 2.2 : x, yf - 19, 2.2, 19);
  L.p('e').rrect(a, yf - 10.6, len, 5.8, 2).rect(a, yf - 4.8, len, 2.6);
  L.p('e').rrect(dir > 0 ? x + 1.2 : x - 10.2, yf - 12.9, 9, 3.2, 1.5);
  L.p('d').line(a + 1.6, yf - 2.2, a + 1.6, yf).line(a + len - 1.6, yf - 2.2, a + len - 1.6, yf);
}
function fan(L, x, yc) {
  const d = L.p('d');
  d.line(x, yc, x, yc + 4.4).rrect(x - 2.4, yc + 4.4, 4.8, 2.3, 1);
  d.M(x - 2.4, yc + 5.3).L(x - 13, yc + 6.1).L(x - 13, yc + 7).L(x - 2.4, yc + 6.4).M(x + 2.4, yc + 5.3).L(x + 13, yc + 6.1).L(x + 13, yc + 7).L(x + 2.4, yc + 6.4);
  d.M(x - 1.5, yc + 6.7).Q(x, yc + 9, x + 1.5, yc + 6.7);
}
function floorLamp(L, x, yf) {
  L.p('').line(x, yf, x, yf - 25).line(x - 2.6, yf, x + 2.6, yf);
  L.p('e').poly([[x - 2.6, yf - 30.6], [x + 2.6, yf - 30.6], [x + 4.2, yf - 24.4], [x - 4.2, yf - 24.4]], true);
}
function picture(L, x, y, w, h, r) {
  const d = L.p('d'); d.rect(x, y, w, h);
  const t = L.p('t'); t.rect(x + 1.4, y + 1.4, w - 2.8, h - 2.8);
  if (r) { t.M(x + 1.4, y + h - 2.4).L(x + w * 0.38, y + h * 0.42).L(x + w * 0.56, y + h * 0.66).L(x + w * 0.72, y + h * 0.5).L(x + w - 1.4, y + h - 2.4); }
}
function bookshelf(L, x, yf, w, h, rows, r) {
  const d = L.p('d'), t = L.p('t');
  d.rect(x, yf - h, w, h);
  const rh = h / rows;
  for (let i = 0; i < rows; i++) {
    const yb = yf - i * rh - (i ? 0 : 0.8);
    if (i) { d.line(x, yb, x + w, yb); }
    let bx = x + 1.2;
    while (bx < x + w - 2.2) {
      const bw = r.in(1.2, 2.3), bh = r.in(rh * 0.5, rh * 0.84);
      if (r() < 0.84) { t.rect(bx, yb - bh, bw, bh); }
      bx += bw + (r() < 0.15 ? 2 : 0.25);
    }
  }
}
function pendant(L, x, yc, drop) {
  L.p('d').line(x, yc, x, yc + drop);
  L.p('e').poly([[x - 1, yc + drop], [x + 1, yc + drop], [x + 3.4, yc + drop + 4.4], [x - 3.4, yc + drop + 4.4]], true);
}
function cat(L, x, y, dir) {
  L.p('k').M(x - dir * 3.6, y).Q(x - dir * 4.6, y - 4.4, x - dir * 1, y - 5.2).L(x + dir * 0.6, y - 7.6).L(x + dir * 1.3, y - 6.2).L(x + dir * 2.5, y - 7.6)
    .L(x + dir * 3.1, y - 5.4).Q(x + dir * 3.9, y - 3, x + dir * 2.3, y - 2.6).L(x + dir * 2.5, y).Z();
  L.p('').M(x - dir * 3.5, y - 0.6).Q(x - dir * 7.2, y - 0.4, x - dir * 6.6, y - 3.8);
}

/* a flight of stairs: n risers from (x0, y0) up to (x1, y1) */
function flight(L, x0, y0, x1, y1, n, cut) {
  const tw = (x1 - x0) / (n - 1), rh = (y0 - y1) / n;
  const pts = [[x0, y0]];
  for (let i = 0; i < n; i++) { pts.push([x0 + i * tw, y0 - (i + 1) * rh]); if (i < n - 1) { pts.push([x0 + (i + 1) * tw, y0 - (i + 1) * rh]); } }
  if (cut) { L.p('c').poly(pts.concat([[x1, y1 + rh + 3.6], [x0, y0 + 3.6]]), true); }
  else { L.p('e').poly(pts.concat([[x1, y1 + rh + 3.2], [x0, y0 + 3.2]]), true); }
  // handrail and its posts
  const d = L.p('d');
  d.M(x0, y0 - rh).L(x0, y0 - rh - 16).L(x1, y1 - 16).L(x1, y1);
  for (let i = 2; i < n - 1; i += 2) { d.line(x0 + i * tw, y0 - (i + 1) * rh, x0 + i * tw, y0 - (i + 1) * rh - 16); }
  d.line(x0, y0 - rh - 8, x1, y1 - 8);
}

/* a window or a glazed door where the blade passes through a wall */
function glazing(L, x, y0, y1, o) {
  o = o || {};
  const d = L.p('d');
  d.line(x + 1.3, y0, x + 1.3, y1).line(x + 2.7, y0, x + 2.7, y1);
  d.line(x, y0, x + 4, y0).line(x, y1, x + 4, y1);
  (o.rails || []).forEach((y) => d.line(x + 0.4, y, x + 3.6, y));
}

/* a traffic signal head seen from the front */
function signalHead(L, x, y) {
  L.p('e').rrect(x - 5.2, y, 10.4, 25.4, 1.4);
  L.p('k').rrect(x - 3.4, y + 1.8, 6.8, 21.8, 1);
  const s = L.p('s'), d = L.p('d');
  [5.6, 12.7, 19.8].forEach((dy) => { s.circle(x, y + dy, 2.3); d.M(x - 3.2, y + dy - 1.2).Q(x, y + dy - 5.2, x + 3.2, y + dy - 1.2); });
}

/* a lattice boom from foot to tip */
function lattice(L, a, b, o) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const half = (s) => (s < o.butt ? o.w0 + (o.w - o.w0) * s / o.butt : s > len - o.tip ? o.w1 + (o.w - o.w1) * (len - s) / o.tip : o.w) / 2;
  const at = (s, side) => [a[0] + ux * s + nx * half(s) * side, a[1] + uy * s + ny * half(s) * side];
  const stations = [0, o.butt];
  for (let s = o.butt + o.bay; s < len - o.tip - 1; s += o.bay) { stations.push(s); }
  stations.push(len - o.tip, len);
  const ch = L.p(''), lace = L.p('d');
  [1, -1].forEach((side) => ch.poly(stations.map((s) => at(s, side))));
  stations.forEach((s, i) => {
    if (i === 0 || i === stations.length - 1) { return; }
    lace.line(at(s, 1)[0], at(s, 1)[1], at(s, -1)[0], at(s, -1)[1]);
    const nxt = stations[i + 1];
    if (i < stations.length - 2) { const m = (s + nxt) / 2; lace.M(at(s, 1)[0], at(s, 1)[1]).L(at(m, -1)[0], at(m, -1)[1]).L(at(nxt, 1)[0], at(nxt, 1)[1]); }
  });
  return { at: at, len: len };
}

/* ══ the scene ═════════════════════════════════════════════════ */
function drawBase(B) {
  const r = rng(1987);          // the year of the plat

  // An object that belongs to a lens is tagged as it is drawn, so its own lines can take the
  // lens's colour. People are Socio-Economic, sensing machines are Cyber-Physical, what grows
  // and what the ground is made of are Bio-Physical, what a code dimensioned is Governance.
  const person = (L, x, y, o) => B.tag('socio-economic', () => K.person(L, x, y, o));
  const sleeper = (L, x, y, d, n) => B.tag('socio-economic', () => K.sleeper(L, x, y, d, n));
  const robot = (L, x, y, d) => B.tag('cyber-physical', () => K.robot(L, x, y, d));
  const grown = (fn) => function () { const a = arguments; return B.tag('bio-physical', () => fn.apply(null, a)); };
  const creosote = grown(K.creosote), fanPalm = grown(K.fanPalm), paloVerde = grown(K.paloVerde),
    ocotillo = grown(K.ocotillo), barrel = grown(K.barrel), agave = grown(K.agave);

  /* ── far: Camelback, the east end of the avenue, wires ──── */
  B.lens = 'bio-physical';
  const far = B.p('f');
  const ridge = [[246, 447], [258, 444.5], [272, 440], [284, 433], [292, 427.5], [299, 424], [305, 425.5], [311, 431], [319, 434], [330, 430.5],
    [344, 421], [357, 411], [369, 403], [381, 398], [391, 399.5], [402, 404.5], [416, 412], [432, 419.5], [449, 426], [468, 432.5], [490, 437.5], [514, 441.5], [548, 445.5]];
  far.poly(ridge);
  // pen hachures down the shaded faces
  const hach = B.p('f');
  for (let i = 3; i < ridge.length - 3; i++) {
    for (let k = 0; k < 3; k++) {
      const t = k / 3, x = ridge[i][0] + (ridge[i + 1][0] - ridge[i][0]) * t, y = ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * t;
      const len = Math.min(446 - y, r.in(6, 15)) * (x < 381 ? 0.75 : 1);
      if (len > 2.5) { hach.line(x, y + 1.2, x + len * 0.42, y + 1.2 + len); }
    }
  }
  B.lens = '';
  // the low city under the mountain
  const city = B.p('f');
  city.line(242, 447, 550, 447);
  let cx = 246;
  while (cx < 540) {
    const w = r.in(7, 19), h = r.in(2.5, 8);
    if (r() < 0.72) { city.M(cx, 447).L(cx, 447 - h).L(cx + w, 447 - h).L(cx + w, 447); if (w > 12) { city.line(cx + 3, 447 - h + 2, cx + w - 3, 447 - h + 2); } }
    else { const ty = 447 - r.in(11, 17); city.line(cx + 3, 447, cx + 3, ty); for (let a = 20; a <= 160; a += 28) { city.line(cx + 3, ty, cx + 3 + Math.cos(rad(a)) * 3.2, ty - Math.sin(rad(a)) * 3.2); } }
    cx += w + r.in(1, 5);
  }
  // across 32nd Street on the north side: a strip of shops and its sign
  const shop = B.p('f');
  shop.M(150, 416).L(206, 416).L(206, 411).L(246, 411).L(246, 447);
  shop.line(150, 420.5, 206, 420.5).line(206, 416, 246, 416);
  for (let x = 156; x < 244; x += 11) { shop.rect(x, 428, 8.6, 19); }
  for (let x = 152; x < 205; x += 3.2) { shop.line(x, 420.5, x - 1.6, 426); }
  shop.line(150, 426, 205, 426);
  shop.line(226, 411, 226, 384).rect(217, 372, 18, 12).line(220, 376, 232, 376).line(220, 379.5, 229, 379.5);
  // across 32nd Street on the south side
  const shop2 = B.p('f');
  shop2.M(553, 447).L(553, 414).L(664, 414).M(553, 419).L(664, 419);
  for (let x = 558; x < 660; x += 12.5) { shop2.rect(x, 427, 9.6, 20).line(x + 4.8, 427, x + 4.8, 447); }
  for (let x = 555; x < 662; x += 3.2) { shop2.line(x, 419, x, 424); }
  shop2.line(553, 424, 664, 424);
  // a timber pole, its transformer, and the wires that run down 32nd Street
  const pole = B.p('f');
  pole.M(570.6, 447).L(571.4, 250).L(573.6, 250).L(574.4, 447);
  pole.rect(560, 258, 25, 2).rect(563, 270, 19, 1.8);
  [561, 566, 579, 584].forEach((x) => pole.line(x, 258, x, 254.6));
  [564.5, 580.5].forEach((x) => pole.line(x, 270, x, 267));
  pole.rrect(575.2, 286, 6.6, 11, 2).line(574.4, 290, 575.2, 290).line(578.5, 286, 578.5, 280);
  const wire = B.p('f');
  [[254.6, 561], [254.6, 566], [254.6, 579], [254.6, 584], [267, 564.5], [267, 580.5]].forEach((w, i) => {
    wire.M(w[1], w[0]).Q(330, w[0] + 34 + i * 0.6, -6, w[0] - 14 + i * 0.5);
    wire.M(w[1], w[0]).Q(620, w[0] + 9, 664, w[0] + 5);
  });

  /* ── the avenue: what is in the intersection ────────────── */
  // a pickup at the eastbound stop line, seen from behind
  pickupRear(B, 519, roadY(519));
  hatchH(B.p('t'), 503, roadY(519) - 2.4, 535, roadY(519) + 0.2, 1.1);
  // the Waymo, waiting to turn left onto Indian School, nobody inside
  hatchH(B.p('t'), 362, roadY(394) - 2.6, 426, roadY(394) + 0.2, 1.1);
  B.tag('cyber-physical', () => car(B, 394, roadY(394) + 0.2, -1, { sensors: true }));
  // someone riding north through the crossing
  const by = roadY(292);
  bike(B, 292, by, -1);
  person(B, 292 + 5.4, by - 18.5 + 15.5, { pose: 'ride', dir: -1, hat: 'hard', pack: true });

  const ped = person(B, 468, roadY(468), { pose: 'walk', dir: -1, hair: 'long' });
  B.p('e').poly([[ped.hand2[0] - 2.8, ped.hand2[1] + 1], [ped.hand2[0] + 2.8, ped.hand2[1] + 1], [ped.hand2[0] + 3.2, ped.hand2[1] + 7.4], [ped.hand2[0] - 3.2, ped.hand2[1] + 7.4]], true);
  B.p('d').M(ped.hand2[0] - 1.8, ped.hand2[1] + 1).Q(ped.hand2[0], ped.hand2[1] - 2.6, ped.hand2[0] + 1.8, ped.hand2[1] + 1);
  const birds = B.p('d');
  [[262, 212, 1], [276, 204, 0.8], [287, 217, 0.7], [452, 236, 0.8], [463, 229, 0.65]].forEach((b) => {
    birds.M(b[0] - 4 * b[2], b[1] - 1.6 * b[2]).Q(b[0] - 1.6 * b[2], b[1] - 2.6 * b[2], b[0], b[1]).Q(b[0] + 1.6 * b[2], b[1] - 2.6 * b[2], b[0] + 4 * b[2], b[1] - 1.2 * b[2]);
  });

  /* ── the signal: pole, mast arm, heads, camera, luminaire ─ */
  tube(B, [[[236, 301], [240, 292], [262, 286.6], [288, 288]]], 1.5);
  B.p('e').poly([[285, 286.4], [299, 286.8], [301.4, 289.6], [298, 291.4], [285, 290.6]], true);
  B.p('b').poly([[238, 334.2], [478, 325], [478, 327], [238, 337.8]], true);
  B.p('b').poly([[233.7, 448], [234.7, 300], [237.3, 300], [238.3, 448]], true);
  // a small cell on the pole top, its canister on a short mast
  B.tag('cyber-physical', () => {
    B.p('b').rect(235.2, 287.6, 1.6, 12.4);
    B.p('b').rrect(232.4, 269.6, 7.2, 18, 1.8);
    B.p('d').line(232.4, 274, 239.6, 274).line(232.4, 283.4, 239.6, 283.4).line(236, 269.6, 236, 266.4);
  });
  B.p('e').rect(231, 447, 10, 5).rect(233, 331.6, 6.2, 8.4).rect(234.3, 437, 3.4, 5.6);
  B.p('d').line(234.7, 300, 237.3, 300).line(233, 335.8, 239.2, 335.8);
  [[318, 333.6], [398, 330.4], [462, 327.9]].forEach((s) => { B.p('d').line(s[0], s[1] - 1, s[0], s[1] + 1.6); signalHead(B, s[0], s[1] + 1.4); });
  // the street name
  B.p('e').rect(246, 340, 36, 6.6);
  B.p('d').line(252, 337.6, 252, 340).line(276, 336.7, 276, 340);
  B.p('t').M(249, 343.4).L(251, 342.2).L(253, 344.4).L(255, 342.2).L(257, 344.4).L(259, 342.2).L(261, 344.4).L(263, 342.2).L(265, 344.4).L(267, 342.2).L(269, 344.4).L(271, 342.2).L(273, 344.4).L(275, 342.2).L(277, 344.4).L(279, 343);
  // the traffic camera on its riser
  B.lens = 'cyber-physical';
  B.p('d').line(300, 331.8, 300, 325.4);
  B.p('e').poly([[295.6, 320.2], [306.6, 322.8], [305.8, 326.4], [294.8, 323.8]], true);
  B.p('d').line(294.6, 319.4, 308.2, 322.6).line(305.8, 326.4, 307.6, 326.8).line(307.6, 326.8, 308.4, 323.2);
  B.lens = '';
  // pedestrian head and push button
  B.p('e').rect(239.4, 403, 6.4, 8.6).rect(238.6, 430, 2.4, 3.4);
  B.p('d').line(239.4, 407.3, 245.8, 407.3).line(238.3, 405, 239.4, 405).line(238.3, 409.6, 239.4, 409.6);

  /* ── the building next door, cut ────────────────────────── */
  B.p('s').rect(-10, 302, 161, 150);
  // ground floor: a coffee bar
  const cafeT = B.p('t');
  hatchV(cafeT, -4, 390, 146, 396.5, 2.4);
  [22, 41, 60].forEach((x) => { B.p('d').rect(x, 400, 16, 11); cafeT.line(x + 2.4, 403, x + 13, 403).line(x + 2.4, 405.6, x + 11, 405.6).line(x + 2.4, 408.2, x + 12.4, 408.2); });
  B.p('d').line(18, 419, 80, 419).line(18, 419, 18, 420.6).line(80, 419, 80, 420.6);
  for (let x = 21; x < 78; x += 4.4) { cafeT.rect(x, 416.4, 2.4, 2.6); }
  person(B, 53, 452, { pose: 'work', dir: 1 });
  // the bar: espresso machine, till, pastry case
  B.p('e').rect(16, 433, 66, 19);
  B.p('c').rect(14.6, 431.8, 68.8, 1.5);
  hatchV(B.p('t'), 17, 436, 81, 451, 3.2);
  B.p('e').rrect(23, 421.6, 15, 10.2, 1.4).rect(44, 426, 7, 5.8).rect(60, 422.6, 19, 9.2);
  B.p('d').line(26, 431.8, 26, 429).line(31, 431.8, 31, 429).line(35, 431.8, 35, 429).line(24.4, 424.6, 36.6, 424.6).line(60, 427.2, 79, 427.2);
  [63, 67.5, 72, 76].forEach((x) => B.p('t').M(x - 1.4, 427.2).Q(x, 424.6, x + 1.4, 427.2).M(x - 1.4, 431.8).Q(x, 429.2, x + 1.4, 431.8));
  [28, 50, 72].forEach((x) => pendant(B, x, 390, 12));
  // two people at a table, one with a laptop
  chair(B, 91, 452, 1); chair(B, 121, 452, -1);
  person(B, 91, 452, { pose: 'sit', dir: 1, hair: 'long' });
  person(B, 121, 452, { pose: 'sit', dir: -1 });
  table(B, 99, 113, 452, 13.4, { pedestal: true });
  B.p('d').M(100.6, 438.6).L(105.4, 438.6).L(107.6, 432.4).M(110, 438.6).L(110, 435.6).L(112.2, 435.6).L(112.2, 438.6);
  potted(B, 137, 452, r, { w: 6, h: 6, leaf: 19, n: 7 });
  // upper floor: an office
  bookshelf(B, 12, 382, 34, 40, 4, r);
  B.p('d').rect(54, 340, 30, 19).line(58, 361, 80, 361);
  B.p('t').M(57, 346).L(63, 344).L(69, 349).L(75, 345).L(81, 350).M(57, 353).L(66, 352).L(72, 355).M(76, 353.5).L(81, 353.5);
  B.p('d').rect(60, 366, 13, 16).line(60, 371.3, 73, 371.3).line(60, 376.6, 73, 376.6).line(65, 368.6, 68, 368.6).line(65, 374, 68, 374).line(65, 379.3, 68, 379.3);
  officeChair(B, 102, 382, 1);
  person(B, 102, 382, { pose: 'sit', dir: 1 });
  table(B, 108, 134, 382, 13.4);
  B.p('').M(128, 368.6).L(128, 365).M(125.4, 365).L(126.4, 355).L(127.6, 355).L(128.6, 365).Z();
  B.p('d').M(112, 368.6).L(117.5, 368.6).L(119.6, 363.4).M(121.5, 368.6).L(121.5, 366).L(123.5, 366).L(123.5, 368.6);
  potted(B, 141, 382, r, { w: 5, h: 5, leaf: 13 });
  [26, 86].forEach((x) => B.p('d').rect(x, 326, 20, 1.8));
  hatchV(B.p('t'), -4, 326, 146, 331, 2.4);
  // roof: the packaged unit, and the weather station
  B.p('b').rect(16, 296, 46, 22);
  B.p('d').line(16, 313.6, 62, 313.6).rect(41, 299, 17, 12).line(49.5, 299, 49.5, 311).rect(64, 306, 9, 12).line(62, 309, 64, 309);
  hatchH(B.p('t'), 19, 299, 38, 311.5, 1.7);
  B.p('e').poly([[24, 296], [26, 291.6], [36, 291.6], [38, 296]], true);
  B.lens = 'cyber-physical';
  B.p('t').line(84, 318, 104, 262).line(124, 318, 104, 262);
  B.p('').line(97, 318, 104, 300).line(111, 318, 104, 300);
  B.p('b').rect(103.1, 244, 1.8, 74);
  B.p('').line(91, 254, 117, 254).line(92, 254, 92, 248.6).line(116, 254, 116, 247.6).line(104, 244, 104, 236);
  B.p('e').circle(88.4, 248.2, 1.7).circle(95.6, 248.2, 1.7).circle(92, 247, 1.7).circle(104, 235.2, 0.9);
  B.p('d').line(90, 248.4, 94, 248.4);
  B.p('').line(109.4, 247.4, 123, 247.4);
  B.p('e').poly([[119.6, 244], [125, 244], [125, 250.8], [119.6, 250.8]], true).poly([[109.4, 245.6], [106.6, 247.4], [109.4, 249.2]], true);
  B.p('d').line(104.9, 272, 112, 272);
  const sh = B.p('e'); [0, 1, 2, 3, 4].forEach((i) => sh.rect(108.4 + (i === 0 ? 1 : 0), 268.6 + i * 2.3, 8.4 - (i === 0 ? 2 : 0), 1.3));
  B.p('e').poly([[92.6, 290.4], [101.4, 283.4], [102.6, 285], [93.8, 292]], true).rect(105.4, 291, 6.2, 8.4).rect(123.6, 310, 5.4, 8);
  B.p('d').line(98, 287.6, 103.1, 291).line(106.8, 293.4, 110.2, 293.4).line(123, 310, 129.6, 310).line(123.6, 313, 129, 313);
  B.lens = '';
  // what the blade cuts: slab, floor, roof, the street wall
  const lc = B.p('c');
  lc.rect(-10, 452, 160, 3).rect(-10, 382, 160, 8).rect(-10, 318, 160, 8);
  lc.rect(146, 304, 4, 34).rect(146, 372, 4, 24).rect(146, 449, 4, 3).rect(144.6, 301.8, 6.8, 2.4);
  glazing(B, 146, 338, 372, { rails: [355] });
  glazing(B, 146, 396, 449, { rails: [412, 441] });
  // the steel canopy over the sidewalk and the sign under it
  B.p('c').rect(150, 394, 34, 2.2);
  B.p('d').line(182, 394, 150, 376).line(150, 398.6, 184, 398.6).line(184, 394, 184, 398.6);
  hatchV(B.p('t'), 151, 396.4, 184, 398.6, 1.8);
  B.p('d').line(171, 398.6, 171, 402).line(179, 398.6, 179, 402);
  B.p('e').rect(168.6, 402, 12.8, 7.2);
  B.p('d').rrect(172.4, 403.8, 4, 3.6, 0.8).M(176.4, 404.6).Q(178.2, 405.6, 176.4, 406.6);

  /* ── the north sidewalk: creosote, the fan palm, the robot, you ─ */
  creosote(B, 181, 452, r, 15);
  K.creosote(new Layer(), 197, 452, r, 11);
  // the signal controller cabinet on its pad
  B.tag('cyber-physical', () => {
    B.p('e').rect(197.4, 449.6, 14.2, 2.4);
    B.p('b').rect(199, 426, 11, 23.6);
    B.p('d').rect(200.4, 427.8, 8.2, 20).line(206.8, 437.4, 206.8, 440.8);
    hatchH(B.p('d'), 201.6, 429.4, 207.4, 435, 1.4);
    B.p('e').rect(198.4, 424.4, 12.2, 1.8);
    B.p('d').line(204.5, 424.4, 204.5, 420);
    B.p('k').circle(204.5, 419.4, 0.8);
  });
  fanPalm(B, 188, 452, 208, r, { lean: 5 });
  robot(B, 168, 452, 1);
  person(B, 215, 452.3, { pose: 'stand', dir: 1 });

  /* ── the south sidewalk and the setback ─────────────────── */
  const walker = person(B, 567, 452, { pose: 'carry', dir: -1, hair: 'long', skirt: true });
  B.p('').line(walker.hand[0], walker.hand[1] + 1, walker.hand[0], walker.hand[1] - 19);
  B.p('e').M(walker.hand[0] - 11.5, walker.hand[1] - 17).Q(walker.hand[0], walker.hand[1] - 27, walker.hand[0] + 11.5, walker.hand[1] - 17).Z();
  B.p('t').M(walker.hand[0] - 4, walker.hand[1] - 17).Q(walker.hand[0] - 2.6, walker.hand[1] - 20.6, walker.hand[0], walker.hand[1] - 21.8).Q(walker.hand[0] + 2.6, walker.hand[1] - 20.6, walker.hand[0] + 4, walker.hand[1] - 17);
  // hydrant
  B.p('e').M(583, 452).L(583, 443.6).Q(585, 439.6, 587, 443.6).L(587, 452).Z().rect(581.2, 444.6, 1.8, 3).rect(587, 444.6, 1.8, 3).rect(582.2, 450.6, 5.6, 1.4);
  B.p('d').line(583, 443.6, 587, 443.6).line(585, 440.8, 585, 439.6);
  // the bus stop. A pole, its flag, the timetable case. The woman with the parasol is waiting.
  B.tag('observable-reality', () => {
    B.p('b').rect(576.8, 399, 1.6, 53);
    B.p('e').rrect(572.4, 400.4, 10.4, 12, 1.2);
    B.p('d').rrect(574.2, 402.6, 6.8, 4.6, 1).line(574, 410.2, 581.2, 410.2);
    B.p('k').circle(575.8, 408.4, 0.7).circle(579.4, 408.4, 0.7);
    B.p('e').rect(575.8, 424, 3.6, 6.4);
    B.p('d').line(576.6, 425.8, 578.6, 425.8).line(576.6, 427.4, 578.6, 427.4).line(576.6, 429, 578.6, 429);
  });
  // desert planting beyond the ramp
  paloVerde(B, 614, 452, r, { len: 21 });
  ocotillo(B, 641, 452, r, 44);
  barrel(B, 606, 452, 7.4, 7.2);
  agave(B, 651, 451, 11.5);
  B.p('e').M(622, 452).Q(622.6, 448.4, 626, 448).Q(630, 448.2, 630.6, 452).Z();
  // the utility meter on its pedestal, at the property line
  B.lens = 'cyber-physical';
  B.p('b').rect(598.4, 436, 3.2, 16);
  B.p('e').rrect(596.2, 422.6, 7.6, 13.4, 1);
  B.p('d').circle(600, 427.6, 2.5).line(598.4, 427.6, 601.6, 427.6).rect(597.6, 431.6, 4.8, 3);
  // the ramp to the entrance, one in twelve, and its rails
  B.lens = 'governance';
  B.p('b').poly([[592, 452], [664, 446], [664, 452]], true);
  const rail = B.p('');
  const ry = (x) => 452 - (x - 592) / 72 * 6;
  rail.M(588, 438).Q(586.4, 436.2, 588, 436).L(592, 436).L(664, 430);
  rail.M(592, 444).L(664, 438);
  [595, 612, 629, 646, 661].forEach((x) => rail.line(x, ry(x), x, ry(x) - 16));

  B.lens = '';

  /* ── the four-story building ────────────────────────────── */
  B.p('s').rect(X.b0, 200, X.b1 - X.b0, 252);
  const tone = B.p('t');
  // the stair shaft and the garage are in shade
  hatchV(tone, 811, 226, 871, 446, 3.4);
  hatchV(tone, 874, 389, 996, 446, 3.4);
  hatchV(tone, 748, 389, 790, 446, 3.4);
  // every ceiling carries a band of shade, as soffits do in a pen section
  LV.forEach((lv, i) => {
    if (i === 0) { hatchV(tone, 668, 389, 745, 392.4, 2.3); return; }
    hatchV(tone, 668, lv.c, 790, lv.c + 3.4, 2.3);
    if (i < 3) { hatchV(tone, 874, lv.c, 996, lv.c + 3.4, 2.3); }
  });

  // 1. lobby: parcel lockers, mailboxes, someone collecting a box
  exitSign(B, 672, 389);
  const lk = B.p('d');
  lk.rect(686, 408, 31, 38).line(696.3, 408, 696.3, 446).line(706.6, 408, 706.6, 446);
  [416, 424, 436].forEach((y) => lk.line(686, y, 696.3, y)); [420, 432, 440].forEach((y) => lk.line(706.6, y, 717, y));
  lk.rect(698, 416, 6.8, 5.4).line(696.3, 428, 706.6, 428).line(696.3, 438, 706.6, 438);
  lk.rect(721, 412, 21, 16);
  [416, 420, 424].forEach((y) => lk.line(721, y, 742, y)); [725.2, 729.4, 733.6, 737.8].forEach((x) => lk.line(x, 412, x, 428));
  [674, 700, 728].forEach((x) => B.p('d').rect(x, 389, 6, 1.4));
  potted(B, 677, 446, r, { w: 6, h: 7, leaf: 17, n: 7 });
  person(B, 727, 446, { pose: 'work', dir: -1, hair: 'long' });
  B.p('e').rect(729.5, 440.4, 7, 5.6).rect(716.4, 424.4, 6.2, 4.6);
  B.p('t').line(729.5, 443, 736.5, 443);
  // store: bicycles on the wall, bins
  bike(B, 748.8, 442, 1, { hang: true });
  bike(B, 789.2, 438, -1, { hang: true });
  [[763.4, 0], [772.6, 1]].forEach((b) => {
    B.p('e').poly([[b[0], 431.6], [b[0] + 8, 431.6], [b[0] + 7.2, 445], [b[0] + 0.8, 445]], true).rect(b[0] - 0.6, 430, 9.2, 1.7);
    B.p('k').circle(b[0] + 1.6, 445.2, 1);
  });
  // parking: a charger, a car, pipes at the ceiling
  B.p('e').rrect(881.6, 420, 6.4, 10.6, 1.2);
  B.p('d').line(883, 423.4, 886.6, 423.4).M(884.8, 430.6).Q(884, 441, 890, 441.4).Q(897, 441.6, 898.5, 432);
  car(B, 941, 446, 1, {});
  B.p('e').rect(984, 443.6, 8, 2.4);
  const pipe = B.p('d');
  pipe.line(876, 393.4, 994, 393.4).line(876, 395.2, 994, 395.2);
  for (let x = 884; x < 994; x += 17) { pipe.line(x, 389, x, 393.4); pipe.line(x + 8, 395.2, x + 8, 397.4).line(x + 6.8, 397.4, x + 9.2, 397.4); }
  B.p('d').rect(925, 389, 18, 1.6);
  exitSign(B, 876.5, 389);

  // 2 north: someone reading by the balcony door, a cat, a kitchen
  let f = LV[1].f, c = LV[1].c;
  bookshelf(B, 679, f, 25, 31, 3, r);
  picture(B, 712, 346, 12, 9, true);
  floorLamp(B, 694, f);
  armchair(B, 706, f, 1);
  const reader = person(B, 706.5, f - 1.4, { pose: 'sit', dir: 1, hair: 'long' });
  B.p('e').poly([[reader.hand[0] + 0.4, reader.hand[1] - 3], [reader.hand[0] + 4.4, reader.hand[1] - 4.4], [reader.hand[0] + 5, reader.hand[1] - 0.6], [reader.hand[0] + 1, reader.hand[1] + 0.8]], true);
  table(B, 722, 737, f, 7);
  B.p('d').rect(726, f - 9.6, 2.6, 2.6).line(731, f - 7.6, 735.4, f - 7.6);
  cat(B, 742, f, -1);
  kitchen(B, 749, f, 26, r, 776.6);
  fan(B, 716, c);
  B.p('t').line(690, f - 0.9, 745, f - 0.9);
  B.p('t').wave(670.4, 344, f, 0.9, 6).wave(672.4, 344, f, 0.9, 5);
  // 2 south: a bedroom, a night worker asleep, blinds down
  bed(B, 880, f, 1, 39);
  sleeper(B, 882, f - 10.6, 1, 31);
  picture(B, 886, 344, 15, 10, true);
  B.p('e').rect(922, f - 10, 8, 10);
  B.p('d').line(922, f - 5, 930, f - 5).line(926, f - 10, 926, f - 13.4);
  B.p('e').poly([[923.6, f - 17.6], [928.4, f - 17.6], [929.6, f - 13.4], [922.4, f - 13.4]], true);
  B.p('d').rect(938, f - 39, 27, 39).line(951.5, f - 39, 951.5, f).line(949.6, f - 22, 949.6, f - 17).line(953.4, f - 22, 953.4, f - 17).line(938, f - 2, 965, f - 2);
  B.p('e').poly([[970, f - 9], [980, f - 9], [978.8, f], [971.2, f]], true);
  B.p('t').M(970.5, f - 9).Q(973, f - 12.4, 975.6, f - 9.6).Q(977.6, f - 11.6, 979.5, f - 9);
  hatchH(B.p('t'), 992.6, 345.6, 995.6, 366.6, 1.6);
  fan(B, 906, c);

  // 3 north: Chris. A sofa, his bicycle, pictures, a lamp, a kitchen. He is on the balcony.
  f = LV[2].f; c = LV[2].c;
  bike(B, 690, f, 1);
  picture(B, 712, 291, 11, 9, true); picture(B, 726, 288, 15, 12, true);
  sofa(B, 710, f, 35);
  cat(B, 737, f - 8.4, -1);
  floorLamp(B, 753, f);
  kitchen(B, 759, f, 17, r, 776.6);
  fan(B, 724, c);
  B.p('t').line(704, f - 0.9, 752, f - 0.9);
  B.p('t').wave(670.4, 290, f, 0.9, 6).wave(672.4, 290, f, 0.9, 5);
  person(B, 650.5, f, { pose: 'lean', dir: -1 });
  potted(B, 660, f, r, { w: 4.6, h: 4.6, leaf: 10 });
  // 3 south: a desk at the window, two screens, an unmade bed, a guitar
  bed(B, 880, f, 1, 39);
  B.p('e').M(888, f - 10.6).Q(893, f - 14.6, 899, f - 11.6).Q(905, f - 14, 911, f - 11).Q(915, f - 12.6, 918, f - 10.6).Z();
  bookshelf(B, 924, f - 16, 24, 21, 2, r);
  potted(B, 941, f - 37, r, { w: 4, h: 3.6, leaf: 8, n: 5 });
  B.p('d').ellipse(955.5, f - 18, 3.1, 4).circle(955.5, f - 18, 1).line(955.5, f - 22, 955.5, f - 35).rect(954.3, f - 38, 2.4, 3);
  officeChair(B, 964, f, 1);
  person(B, 964, f, { pose: 'sit', dir: 1 });
  table(B, 970, 994, f, 13.4);
  B.p('').M(987.4, f - 13.4).L(987.4, f - 16.6).M(985.6, f - 16.6).L(984.4, f - 27).L(985.8, f - 27).L(987, f - 16.6).M(991, f - 13.4).L(991, f - 16).M(989.4, f - 16).L(988.6, f - 25).L(990, f - 25).L(990.8, f - 16);
  B.p('d').M(974, f - 13.4).L(979.8, f - 13.4).M(981.6, f - 13.4).L(981.6, f - 15.6).L(983.2, f - 15.6).L(983.2, f - 13.4);
  fan(B, 912, c);

  // 4 north: not yet let. A painter on a ladder, boxed appliances, a bare bulb.
  f = LV[3].f; c = LV[3].c;
  B.p('').M(713.5, f).L(721, f - 27).L(729, f);
  const lad = B.p('d'); [5, 10.4, 15.8, 21.2].forEach((dy) => lad.line(713.5 + dy * 7.5 / 27, f - dy, 729 - dy * 8 / 27, f - dy));
  const painter = person(B, 716.4, f - 10.4, { pose: 'reach', dir: -1, hat: 'brim' });
  B.p('').line(painter.hand[0], painter.hand[1], painter.hand[0] - 3.4, c + 2.2);
  B.p('c').rect(painter.hand[0] - 6.6, c + 0.6, 6.4, 1.8);
  B.p('e').rect(735, f - 5.6, 4.6, 5.6).rect(741, f - 5.6, 4.6, 5.6);
  B.p('d').M(735, f - 5.6).Q(737.3, f - 9.2, 739.6, f - 5.6).M(741, f - 5.6).Q(743.3, f - 9.2, 745.6, f - 5.6);
  B.p('e').rect(763, f - 32, 15, 32).rect(750, f - 12, 11, 12);
  B.p('d').line(770.5, f - 32, 770.5, f).M(766.6, f - 22).L(768.6, f - 25).L(770.6, f - 22).M(768.6, f - 25).L(768.6, f - 18).line(750, f - 6, 761, f - 6);
  B.p('d').line(696, c, 696, c + 9).circle(696, c + 10.6, 1.6);
  B.p('t').M(684, f - 0.8).Q(700, f - 2.6, 712, f - 0.8).Q(728, f - 2.4, 748, f - 0.8);
  B.p('d').rect(752, f - 39, 26, 13).line(760.6, f - 39, 760.6, f - 26).line(769.3, f - 39, 769.3, f - 26);
  // 4 south: the last bay, open to the sky. A stack of studs, two carpenters, a brace on the wall just stood up.
  B.p('').line(995, f - 40, 956, f).line(995, f - 24, 978, f);
  B.p('e').rect(953, f - 2, 6, 2).rect(975, f - 2, 6, 2);
  const lum = B.p('e'); [0, 1, 2].forEach((i) => lum.rect(884 + i * 0.8, f - 2.6 - i * 2.4, 27 - i * 1.6, 2.4));
  B.p('t').line(889, f - 7.4, 889, f).line(905, f - 7.4, 905, f);
  const carp = person(B, 934, f, { pose: 'reach', dir: -1, hat: 'hard' });
  const nailer = person(B, 962, f, { pose: 'kneel', dir: 1, hat: 'hard' });
  B.p('e').rect(nailer.hand[0], nailer.hand[1] - 2.6, 5, 3.2);
  B.p('d').line(nailer.hand[0] + 2.5, nailer.hand[1] + 0.6, nailer.hand[0] + 2.5, f);

  // the stair: landings, doors, exit signs, someone carrying shopping up
  LV.forEach((lv, i) => {
    liftDoor(B, 794.4, lv.f);
    if (i) { exitSign(B, 796, lv.c); }
  });
  exitSign(B, 796, 389);
  flight(B, 853, 413.5, 811, 381, 11, false);
  flight(B, 811, 446, 853, 413.5, 11, true);
  flight(B, 853, 354, 811, 327, 9, false);
  flight(B, 811, 381, 853, 354, 9, true);
  flight(B, 853, 300, 811, 273, 9, false);
  flight(B, 811, 327, 853, 300, 9, true);
  B.p('c').rect(853, 413.5, 18, 3.4).rect(853, 354, 18, 3.4).rect(853, 300, 18, 3.4);
  const shopper = person(B, 834.5, 381 - 12, { pose: 'climb', dir: 1, pack: true });
  B.p('e').poly([[shopper.hand2[0] - 2.6, shopper.hand2[1] + 1], [shopper.hand2[0] + 2.6, shopper.hand2[1] + 1], [shopper.hand2[0] + 3.2, shopper.hand2[1] + 7.6], [shopper.hand2[0] - 3.2, shopper.hand2[1] + 7.6]], true);
  B.p('d').line(811, 273, 811, 257).line(811, 257, 793, 257).line(811, 265, 793, 265);

  // roof: condensers, the solar array, make-up air, vents, hatch
  [682, 703].forEach((x) => {
    B.p('b').rect(x, 205.4, 15, 13.6);
    hatchH(B.p('t'), x + 1.4, 207, x + 13.6, 217.6, 1.7);
    B.p('d').M(x + 2.4, 205.4).Q(x + 7.5, 201.6, x + 12.6, 205.4).line(x + 15, 215, x + 19, 215).line(x + 19, 215, x + 19, 219);
  });
  [728, 754, 780].forEach((x) => {
    B.p('e').poly([[x, 215.4], [x + 22, 209.4], [x + 22.5, 211], [x + 0.5, 217]], true);
    B.p('d').line(x + 3, 216.4, x + 3, 219).line(x + 19, 212, x + 19, 219).line(x + 19, 219, x + 12, 219).line(x + 7.6, 213.4, x + 8, 215).line(x + 15, 211.4, x + 15.4, 213);
  });
  B.p('b').rect(812, 203, 40, 16);
  B.p('d').line(812, 215.6, 852, 215.6).rect(834, 205.4, 15, 8.6).line(841.5, 205.4, 841.5, 214);
  hatchH(B.p('t'), 814, 205.4, 831, 214.4, 1.7);
  B.p('e').poly([[852, 207], [859, 207], [861, 211.6], [852, 211.6]], true).rect(861, 214.6, 9, 4.4);
  B.p('d').line(802, 219, 802, 212.4).line(800, 212.4, 804, 212.4).line(807, 219, 807, 214.4).line(805.4, 214.4, 808.6, 214.4);

  // what the blade cuts
  const bc = B.p('c');
  bc.rect(X.b0, 446, 336, 3.6).rect(X.b0, 446, 5, 6).rect(995, 446, 5, 6);
  bc.rect(X.b0, 381, 147, 8).rect(871, 381, 129, 8);                       // the podium
  [LV[2].f, LV[3].f].forEach((y) => { bc.rect(X.b0, y, 147, 7).rect(871, y, 129, 7); });
  bc.rect(X.b0, ROOF, 210, 7);
  bc.rect(X.b0, 389, 4, 8);                                               // north wall
  [LV[1].c, LV[2].c, LV[3].c].forEach((y) => bc.rect(X.b0, y, 4, 9));
  bc.rect(X.lobby, 389, 2.6, 57);
  // the core walls, with a door at every landing
  [790, 871].forEach((x) => {
    bc.rect(x, 226, 3, 10).rect(x, 273, 3, 17).rect(x, 327, 3, 17).rect(x, 381, 3, 28);
  });
  bc.rect(871, 211, 3, 15).rect(790, 219, 3, 7);
  // the south wall and its windows; the top panel is the newest
  bc.rect(996, 389, 4, 9).rect(996, 418, 4, 28);
  bc.rect(996, 334, 4, 11).rect(996, 367, 4, 14);
  bc.rect(996, 280, 4, 11).rect(996, 313, 4, 14);
  bc.rect(996, 226, 4, 47);
  hatchH(B.p('d'), 996, 398, 1000, 418, 2.2);
  glazing(B, 996, 345, 367, { rails: [356] });
  glazing(B, 996, 291, 313, { rails: [302] });
  // glazed doors to the balconies, the entrance, and the leaves of the landing doors
  [[343, 381], [289, 327], [235, 273]].forEach((g) => glazing(B, X.b0, g[0], g[1], { rails: [g[0] + 3] }));
  glazing(B, X.b0, 397, 446, { rails: [408] });
  const leaf = B.p('d');
  [[236, 273], [290, 327], [344, 381], [409, 446]].forEach((g) => { leaf.rect(790.8, g[0], 1.4, g[1] - g[0]); leaf.rect(871.8, g[0], 1.4, g[1] - g[0]); });
  // what the zoning dimensioned: the height (the parapet) and each balcony, slab and rail
  B.lens = 'governance';
  B.p('c').rect(X.b0, PARAPET, 4, 16).rect(662.4, 201, 7.2, 2.2);
  [381, 327, 273].forEach((y) => {
    B.p('c').rect(637, y, 27, 4.6);
    const rl = B.p('');
    rl.line(637, y - 19.6, 664, y - 19.6).line(637.6, y, 637.6, y - 19.6).line(650.5, y, 650.5, y - 19.6);
    const bl = B.p('t');
    for (let x = 640.2; x < 663.6; x += 2.6) { if (Math.abs(x - 650.5) > 1) { bl.line(x, y - 2.4, x, y - 19.6); } }
    B.p('d').line(637.6, y - 2.4, 664, y - 2.4);
    hatchV(B.p('t'), 638, y + 4.6, 664, y + 7.4, 1.7);
  });
  B.lens = '';
  // a banner on a bracket at the fourth floor. The unit behind it is not yet let.
  B.tag('socio-economic', () => {
    B.p('').line(664, 229, 644.6, 229);
    B.p('d').line(664, 235.4, 656.4, 229);
    B.p('e').rect(645.6, 229.8, 9.6, 21);
    B.p('d').line(647.4, 233.4, 653.4, 233.4).line(647.4, 236.6, 653.4, 236.6).line(647.4, 239.8, 653.4, 239.8).line(647.4, 243, 651, 243).line(645.6, 248.4, 655.2, 248.4);
  });
  // the entrance canopy is the balcony above; a lamp under it
  B.p('d').line(652, 389.6, 652, 391).rrect(650, 391, 4, 2, 0.8);

  /* ── the scaffold on the south face ─────────────────────── */
  const plasterer = person(B, 1013.5, 338, { pose: 'work', dir: -1, hat: 'hard' });
  B.p('e').rect(plasterer.hand[0] - 4.6, plasterer.hand[1] - 0.6, 4.6, 1.2);
  const sc = B.p('');
  sc.line(1004.5, 452, 1004.5, 262).line(1020, 452, 1020, 262);
  B.p('c').rect(1003, 392, 18.5, 1.9).rect(1003, 338, 18.5, 1.9).rect(1003, 284, 18.5, 1.9).rect(1002.4, 450.4, 4.2, 1.6).rect(1017.9, 450.4, 4.2, 1.6);
  const scd = B.p('d');
  [392, 338, 284].forEach((y) => { scd.line(1004.5, y - 9, 1020, y - 9).line(1004.5, y - 18, 1020, y - 18); scd.line(1000, y + 5, 1004.5, y + 5); });
  scd.line(1004.5, 452, 1020, 393.9).line(1020, 392, 1004.5, 339.9).line(1004.5, 338, 1020, 285.9);
  const ldr = B.p('t');
  ldr.line(1009, 392, 1011, 338).line(1013, 392, 1015, 338);
  for (let y = 388; y > 342; y -= 4.6) { ldr.line(1009 + (392 - y) / 27, y, 1013 + (392 - y) / 27, y); }
  // the permit board on the hoarding
  B.tag('governance', () => {
    B.p('e').rect(1006, 420.6, 12.6, 16);
    B.p('d').rect(1007.4, 422.2, 9.8, 5.6).line(1007.6, 430.2, 1017, 430.2).line(1007.6, 432.2, 1017, 432.2).line(1007.6, 434.2, 1013.6, 434.2);
  });

  /* ── the yard: fence, the trailer with its rack of panels ─ */
  const fence = B.p('f');
  fence.line(1022, 420, 1108, 420).line(1022, 450, 1108, 450);
  for (let x = 1026; x < 1108; x += 20.5) { fence.line(x, 452, x, 418); }
  // the next panels, stacked flat on dunnage and strapped down
  B.lens = 'observable-reality';
  const stack = B.p('e'), studs = B.p('t');
  [0, 1, 2, 3, 4].forEach((i) => {
    const y = 426.4 - i * 4.2, x0 = 1036 + (i % 2), x1 = 1096 - (i % 2 ? 0 : 1.4);
    stack.rect(x0, y, x1 - x0, 2.9);
    for (let x = x0 + 3.4; x < x1 - 1; x += 3.4) { studs.line(x, y, x, y + 2.9); }
    if (i) { B.p('k').rect(1042, y + 2.9, 3, 1.3).rect(1064, y + 2.9, 3, 1.3).rect(1087, y + 2.9, 3, 1.3); }
  });
  B.p('k').rect(1042, 429.3, 3, 0.9).rect(1064, 429.3, 3, 0.9).rect(1087, 429.3, 3, 0.9);
  B.lens = '';
  B.p('d').M(1050, 430).L(1050, 408.6).Q(1050, 407.6, 1051, 407.6).L(1052.6, 407.6).M(1080, 430).L(1080, 408.6);
  B.p('c').rect(1030, 430, 71, 2.6);
  B.p('d').rect(1034, 432.6, 63, 2.4).line(1026, 431.4, 1030, 431.4).line(1038, 435, 1038, 450).line(1035.4, 450.6, 1040.6, 450.6).line(1038, 440, 1044, 435);
  [1081, 1092.5].forEach((x) => { B.p('k').circle(x, 446.6, 5.2); B.p('s').circle(x, 446.6, 2.9); B.p('d').circle(x, 446.6, 2.9).circle(x, 446.6, 0.9); });
  const hand = person(B, 1044, 452, { pose: 'walk', dir: -1, hat: 'hard' });
  B.p('').line(hand.sh[0] - 12, hand.sh[1] - 5.4, hand.sh[0] + 15, hand.sh[1] + 0.6);

  /* ── the crane ──────────────────────────────────────────── */
  const foot = [1142, 403], tip = [916, 70];      // was [916, 44]
  // pendants, gantry, hoist rope
  B.p('d').line(1182, 352, tip[0] + 2, tip[1] - 1).line(1184, 353, tip[0] + 5, tip[1] + 1);
  B.p('').line(1160, 398, 1182, 352).line(1191, 398, 1183.5, 352);
  B.p('d').line(1152, 398, tip[0] + 12, tip[1] - 3);
  const boom = lattice(B, foot, tip, { w0: 4, w: 17, w1: 4.5, butt: 36, tip: 40, bay: 15.2 });
  B.p('e').circle(tip[0], tip[1], 3.3).circle(foot[0], foot[1], 2.6);
  B.p('d').circle(tip[0], tip[1], 1.1);
  // tracks and house
  B.p('b').rrect(1108, 433, 88, 19, 9.5);
  const tr = B.p('d');
  tr.rrect(1112.4, 437.4, 79.2, 10.2, 5.1).circle(1117.6, 442.5, 4.3).circle(1186.4, 442.5, 4.3).circle(1117.6, 442.5, 1.3).circle(1186.4, 442.5, 1.3);
  for (let x = 1127; x < 1180; x += 8.6) { tr.circle(x, 447.4, 2.1); }
  for (let x = 1128; x < 1178; x += 17) { tr.circle(x, 438.6, 1.5); }
  const pads = B.p('t');
  for (let x = 1118; x < 1188; x += 3.2) { pads.line(x, 433, x, 435).line(x, 450, x, 452); }
  B.p('e').rect(1136, 427, 32, 6);
  B.p('b').poly([[1122, 427], [1122, 405], [1130, 398], [1194, 398], [1194, 427]], true);
  const hs = B.p('d');
  hs.line(1146, 398, 1146, 427).line(1164, 398, 1164, 427).line(1178, 404, 1194, 404).line(1178, 398, 1178, 427);
  [409.5, 415, 420.5].forEach((y) => hs.line(1178, y, 1194, y));
  hs.line(1150, 398, 1150, 392.6).line(1192, 398, 1192, 392.6).line(1150, 392.6, 1192, 392.6).line(1171, 398, 1171, 392.6);
  hatchH(B.p('t'), 1148.4, 403, 1161.6, 421, 1.8);
  hs.circle(1136, 414, 5).circle(1136, 414, 1.6);
  B.p('b').poly([[1110, 428], [1110, 409], [1114.6, 402.4], [1127, 402.4], [1127, 428]], true);
  B.p('d').poly([[1112, 418], [1112, 409.6], [1115.6, 404.4], [1125, 404.4], [1125, 418]], true).line(1110, 421, 1127, 421);
  B.p('k').circle(1119.4, 411.4, 2).M(1116, 418).Q(1119.4, 412.4, 1123, 418).Z();
  // hook, slings, and the panel: studs, plates, two window openings
  B.p('').line(tip[0], tip[1] + 3.3, tip[0], 132);
  B.p('e').rrect(tip[0] - 2.8, 132, 5.6, 7, 1.2);
  B.p('').M(tip[0], 139).L(tip[0], 141.6).Q(tip[0] + 3, 145.6, tip[0] - 0.4, 145.8).Q(tip[0] - 2.6, 145.4, tip[0] - 2.4, 143.4);
  B.p('d').line(tip[0], 144.6, 880, 170).line(tip[0], 144.6, 952, 170);
  B.lens = 'observable-reality';
  B.p('b').rect(866, 170, 100, 47);
  const st = B.p('d');
  st.line(866, 172.6, 966, 172.6).line(866, 174.6, 966, 174.6).line(866, 214.4, 966, 214.4);
  for (let x = 866 + 7.14; x < 965; x += 7.14) { st.line(x, 174.6, x, 214.4); }
  B.p('s').rect(880.6, 181, 21, 25).rect(930.4, 181, 21, 25);
  B.p('d').rect(880.6, 181, 21, 25).rect(930.4, 181, 21, 25).line(880.6, 178.6, 901.6, 178.6).line(930.4, 178.6, 951.4, 178.6).line(880.6, 208.2, 901.6, 208.2).line(930.4, 208.2, 951.4, 208.2);
  B.p('e').poly([[878, 170], [880, 166.6], [882, 170]], true).poly([[950, 170], [952, 166.6], [954, 170]], true);
  B.lens = '';
  // the tag line down to the carpenter's hands
  B.p('d').M(966, 217).Q(956, 236, carp.hand[0], carp.hand[1]);

  /* ── below the ground: foundations, and what runs under the avenue ─ */
  B.tag('observable-reality', () => {
    // every foundation comes to rest on the hardpan
    const ft = B.p('e');
    const foot = (x0, y0, x1, y1) => ft.rect(x0, y0, x1 - x0, y1 - y0);
    foot(664, 452, 668, 478); foot(650, 478, 684, calTop(667) + 0.5);
    foot(790, 452, 793, 478); foot(871, 452, 874, 478); foot(778, 478, 886, calTop(832) + 1);
    foot(996, 452, 1000, 478); foot(982, 478, 1016, calTop(999) + 1);
    foot(741.6, 452, 751.4, 459);
    foot(146, 455, 150, 466); foot(138, 466, 158, 471.4);
    ft.M(231.5, 452).L(231.5, 512).Q(236, 517, 240.5, 512).L(240.5, 452).Z();
    foot(1104, 452.6, 1200, 456);
    // gas, fibre, water and its hydrant, sewer and its manhole, storm, power to the meter
    const sv = B.p('d');
    sv.M(664, 469).L(406, 497.6).M(664, 471.6).L(406.4, 500).M(544, 470).L(469.4, 486.8).M(544, 474).L(470, 491.4);
    sv.M(503.8, 476).L(585, 476).L(585, 453).M(576, 467.5).L(600, 467.5).L(600, 452).line(250.7, 462.6, 240.5, 462.6);
    const pipe = B.p('e');
    pipe.M(389, 453.4).L(389, 457).L(385, 463).L(385, 507).L(405, 507).L(405, 463).L(401, 457).L(401, 453.4).Z();
    pipe.rect(382.6, 507, 24.8, 3).rect(544, 456.6, 12, 20).rect(565, 463, 11, 9);
    pipe.circle(270, 471, 1.9).circle(252, 462.6, 1.3).circle(500, 476, 3.8).circle(402, 503, 4.4).circle(464, 490, 6.2);
    B.p('d').circle(500, 476, 2.4).circle(402, 503, 2.9).circle(464, 490, 4.6);
    const duct = B.p('k');
    [567.6, 570.5, 573.4].forEach((x) => duct.circle(x, 465.6, 0.8).circle(x, 469.4, 0.8));
  });

  /* ── the ground, cut ────────────────────────────────────── */
  const gr = B.p('h');
  gr.M(-10, 452).L(X.ramp, 452).L(240, 455.2).L(247, 454.9).L(X.crown, 451.9).L(543, 454.9).L(550, 455.2).L(550, 452).L(X.b0, 452);
  gr.M(X.b1, 452);
  let gx = X.b1;
  while (gx < 1200) { gx += r.in(9, 22); gr.L(Math.min(gx, 1204), 452 + r.in(-0.5, 0.7)); }
  const pv = B.p('d');
  pv.M(150, 454.8).L(X.ramp, 454.8).L(240, 458).L(247, 457.6);
  pv.M(247, 457.3).L(X.crown, 454.3).L(543, 457.3);
  pv.M(553, 454.8).L(592, 454.8);
  [168, 186, 204].forEach((x) => pv.line(x, 452, x, 454.8)); [566, 579].forEach((x) => pv.line(x, 452, x, 454.8));
  const sub = B.p('t');
  sub.M(247, 462).L(X.crown, 459).L(543, 462);
  stipple(sub, r, 330, (rr) => { const x = rr.in(249, 541); const y0 = roadY(x) + 2.9, y1 = roadY(x) + 6.6; return [x, rr.in(y0, y1)]; }, 0.6);
  B.p('c').poly([[543, 454.9], [550, 455.2], [550, 452], [553, 452], [553, 459.4], [543, 459.4]], true).poly([[240, 455.2], [247, 454.9], [247, 459.4], [240, 459.4]], true);
  B.p('c').rect(389, roadY(395) - 0.2, 12, 1.5);
  const mk = B.p('d');
  [302, 364, 426, 488].forEach((x) => mk.M(x - 1.6, roadY(x)).Q(x, roadY(x) - 1.5, x + 1.6, roadY(x)));
  for (let x = 228; x < 240; x += 2.2) { const y = 452 + (x - X.ramp) / 27 * 3.2; mk.line(x, y, x, y - 0.9); }

  // below the hardpan the drawing breaks, and resumes at the water table
  B.tag('bio-physical', () => {
    const brk = B.p('d');
    brk.M(-10, 543.8);
    [290, 480, 880, 1040].forEach((x) => { brk.L(x - 9, 543.8).L(x - 3, 540).L(x + 3, 547.6).L(x + 9, 543.8); });
    brk.L(1210, 543.8);
    const wt = B.p('');
    wt.M(-10, 553.6);
    for (let x = 20, i = 0; x <= 1220; x += 30, i++) { wt.Q(x - 15, 553.6 + (i % 2 ? 0.8 : -0.8), x, 553.6); }
    [330, 760, 990].forEach((x) => {
      B.p('e').poly([[x - 4, 548], [x + 4, 548], [x, 553.4]], true);
      B.p('d').line(x - 3.2, 555.6, x + 3.2, 555.6).line(x - 1.6, 557.4, x + 1.6, 557.4);
    });
  });

  // far overhead and not to scale, two satellites. The book puts a satellite on equal footing with the parcel.
  const satellite = (cx, cy, deg, kind) => {
    const t = rad(deg), tc = Math.cos(t), ts = Math.sin(t);
    const sp = (x, y) => [cx + 1.4 * (x * tc - y * ts), cy + 1.4 * (x * ts + y * tc)];
    const quad = (cls, x0, y0, x1, y1) => B.p(cls).poly([sp(x0, y0), sp(x1, y0), sp(x1, y1), sp(x0, y1)], true);
    const seg = (cls, x0, y0, x1, y1) => { const a = sp(x0, y0), b = sp(x1, y1); B.p(cls).line(a[0], a[1], b[0], b[1]); };
    const span = kind === 'nav' ? 24 : 19;
    [-1, 1].forEach((d) => {
      quad('e', d * 7, -3.2, d * span, 3.2);
      seg('d', d * 4.6, 0, d * 7, 0); seg('d', d * 7, 0, d * span, 0);
      for (let x = 7 + (span - 7) / 4; x < span - 1; x += (span - 7) / 4) { seg('d', d * x, -3.2, d * x, 3.2); }
    });
    if (kind === 'nav') {
      // the one that conducts position and time: a box, a dish, a row of antennas
      quad('b', -4.6, -4, 4.6, 4);
      seg('d', -4.6, -1.2, 4.6, -1.2); seg('d', 0, 4, 0, 7.4);
      const dish = [sp(-3.4, 7), sp(0, 10.6), sp(3.4, 7)];
      B.p('e').M(dish[0][0], dish[0][1]).Q(dish[1][0], dish[1][1], dish[2][0], dish[2][1]).Z();
      [-3, 0, 3].forEach((x) => seg('d', x, -4, x, -6.4));
    } else {
      // the one that reads the surface: a tall body and a telescope pointed down
      quad('b', -4.6, -6, 4.6, 5);
      seg('d', -4.6, -2.6, 4.6, -2.6);
      B.p('e').poly([sp(-3, 5), sp(3, 5), sp(4, 12.6), sp(-4, 12.6)], true);
      seg('d', -4, 12.6, 4, 12.6); seg('d', -3.4, 9, 3.4, 9);
    }
  };
  satellite(312, -117, -16, 'nav');
  satellite(712, -121, 11, 'img');
}

/* ══ assembly ══════════════════════════════════════════════════ */
/* Objects that belong to a lens come out in their own groups (class sc-o, data-l), so the page can
   give them the lens's colour when that lens is the only one on. */
function figure() {
  const base = new Layer(); drawBase(base);
  const svg = ['          <!-- The drawing. Objects that belong to a lens are in their own groups. -->', base.outGroups('          ', 'sc-base')].join('\n');
  return { svg: svg, segments: base.segments(), width: W, height: H };
}

module.exports = { figure, W, H };

if (require.main === module) {
  const fig = figure();
  console.log('The underlay: ' + fig.segments + ' segments, ' + Math.round(fig.svg.length / 1024) + ' KB.');
}
