/* Colour arithmetic for the tests. Zero dependencies.

   The lens colours are checked by computation, not by eye: contrast against the
   page (WCAG 2), difference between two colours (Euclidean distance in OKLab,
   times 100), and the same difference as it appears with the two common forms
   of colour blindness (Machado, Oliveira and Fernandes 2009, severity 1). */

'use strict';

function rgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h;
  return [0, 2, 4].map(function (i) { return parseInt(full.slice(i, i + 2), 16) / 255; });
}
const toLinear = function (c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const toGamma = function (c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
const linear = function (hex) { return rgb(hex).map(toLinear); };

function oklab(lin) {
  const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
  const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
  const s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}

function oklch(hex) {
  const lab = oklab(linear(hex));
  return { L: lab[0], C: Math.hypot(lab[1], lab[2]), h: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360 };
}

/* OKLCH to hex, or null when the colour cannot be shown in sRGB */
function fromOklch(L, C, h) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  if (lin.some(function (c) { return c < -0.0005 || c > 1.0005; })) { return null; }
  return '#' + lin.map(function (c) {
    return Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, '0');
  }).join('');
}

const SIM = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]
};
function simulate(lin, kind) {
  return SIM[kind].map(function (row) { return Math.min(1, Math.max(0, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])); });
}

/* how far apart two colours are, for a reader with full colour vision */
function deltaE(a, b) {
  const x = oklab(linear(a)), y = oklab(linear(b));
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
/* and for a reader with protanopia or deuteranopia, whichever is worse */
function deltaECvd(a, b) {
  return Math.min.apply(null, ['protan', 'deutan'].map(function (kind) {
    const x = oklab(simulate(linear(a), kind)), y = oklab(simulate(linear(b), kind));
    return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  }));
}

function contrast(a, b) {
  const lum = function (hex) { const l = linear(hex); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

module.exports = { oklch, fromOklch, deltaE, deltaECvd, contrast };
