/* The System, reimagined: the cosmos.
   Created by Ryan Yorke.

   The first stage of the new engine: the big bang, the cosmic web, galaxies that form, live, collide
   and merge, generations of stars, black holes, star systems with their planets, moons, belts and
   comets, and the recycling of matter between stars, galaxies and the space between them.
   It runs in Node (the updates) and in browsers (the pages). Nothing here touches the live multiverse.

   Units: years for time (Gyr where noted), solar masses for mass, millions of light-years (Mly) for
   positions in a universe, thousands of light-years (kly) inside a galaxy, AU inside a star system. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Cosmos = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

// ---------------------------------------------------------------- randomness
// Everything random comes from seeded streams, so a universe can be rebuilt from its seed and the
// pages can redraw exactly what the engine made.
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 } return h >>> 0 }
function RNG(seed) { this.s = seed >>> 0 }
RNG.prototype.next = function () { const a = this.s = (this.s + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
RNG.prototype.gauss = function () { let u = 0; while (u === 0) u = this.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307179586 * this.next()) };
RNG.prototype.range = function (a, b) { return a + (b - a) * this.next() };
RNG.prototype.int = function (a, b) { return a + Math.floor((b - a + 1) * this.next()) };
RNG.prototype.pick = function (a) { return a[Math.floor(this.next() * a.length)] };
RNG.prototype.chance = function (p) { return this.next() < p };
RNG.prototype.poisson = function (l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= this.next() } while (p > L && k < 60); return k - 1 };
const rngFor = (...a) => new RNG(hashStr(a.join('|')));
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sig = (x, n) => x === 0 || !isFinite(x) ? 0 : Number(x.toPrecision(n || 4));
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
const GYR = 1e9;

// ---------------------------------------------------------------- the clock
// Time runs fastest while the cosmos forms, slower once life appears, and at the normal pace
// (36 years a minute) once minds exist. While a One lives anywhere, it slows to a year every ten real
// minutes, so a One's life can be followed as it happens; then it returns to the normal pace.
// Rates are years per real second.
// other parts of the simulation (life) plug in here: each gives make(api) -> { world, pack, unpack, summary }
const PLUGINS = [];
function use(plugin) { if (!PLUGINS.includes(plugin)) PLUGINS.push(plugin); return plugin }
// the longest step the engine takes in each stage of the clock
const STEP = [5e6, 5e6, 1000, 1];
const STAGES = [
  { id: 'cosmic', label: 'The cosmos forms', rate: 1e9 / 3600 },      // a billion years an hour
  { id: 'life', label: 'Life builds up', rate: 1e9 / (3600 * 6) },    // a billion years every six hours
  { id: 'minds', label: 'Minds', rate: 36 / 60 },                     // 36 years a minute
  { id: 'one', label: 'A One lives', rate: 1 / 600 },                 // a year every ten minutes
];
// real seconds from the launch to a year, through the stages of the clock: the first life and the first minds
// slow it for good; after that it moves between the pace of minds and the pace of a One's life (meta.shifts:
// [year, stage] pairs, in order). Shared by the engine, the preview and the pages.
function realSeconds(meta, years) {
  const marks = [[0, 0]];
  if (meta.firstLife) marks.push([meta.firstLife.year, 1]);
  if (meta.firstMinds) marks.push([meta.firstMinds.year, 2]);
  for (const sh of meta.shifts || []) marks.push(sh);
  let s = 0;
  for (let i = 0; i < marks.length && marks[i][0] < years; i++) { const end = i + 1 < marks.length ? Math.min(years, marks[i + 1][0]) : years; s += (end - marks[i][0]) / STAGES[marks[i][1]].rate }
  return s;
}

// ---------------------------------------------------------------- names
const ON = ['b', 'br', 'c', 'd', 'dr', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 'sh', 't', 'th', 'v', 'vr', 'z', 'q', 'kh', 'sel', 'or', 'an', 'el'];
const NU = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o', 'i', 'a', 'ae', 'ai', 'ei', 'ia', 'y'];
const CO = ['', '', '', 'n', 'r', 'l', 's', 'th', 'm', 'x', 'nd', 'rn', 'st', 'v', 'k', 'sh', 'ld', 'n', 'r'];
// names built from syllables, between four and ten letters, without pile-ups of vowels or consonants
function properName(rng) {
  for (let tries = 0; tries < 20; tries++) {
    const n = rng.chance(.6) ? 2 : rng.chance(.75) ? 3 : 1;
    let w = '';
    for (let i = 0; i < n; i++) w += (i && rng.chance(.25) ? '' : rng.pick(ON)) + rng.pick(NU) + (i === n - 1 || rng.chance(.3) ? rng.pick(CO) : '');
    if (w.length < 4 || w.length > 10 || /[aeiouy]{3}|[^aeiouy]{4}|(.)\1\1/.test(w)) continue;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  return 'Ama' + rng.pick(['r', 'l', 'th', 'n']);
}
const ADJ = ['Silver', 'Ember', 'Hollow', 'Amber', 'Quiet', 'Burning', 'Pale', 'Deep', 'Glass', 'Woven', 'Endless', 'Distant', 'Golden', 'Iron', 'Sleeping', 'Wandering'];
const NOUN = ['Expanse', 'Veil', 'Reach', 'Bloom', 'Spiral', 'Garden', 'Light', 'Sea', 'Weave', 'Crown', 'Ember', 'Choir', 'Harbor', 'Field', 'Dawn'];
const universeName = rng => { let a = rng.pick(ADJ), n = rng.pick(NOUN); if (a === n) n = 'Dawn'; return `The ${a} ${n}` };

// ---------------------------------------------------------------- the primordial field
// A seeded random field shaped like the early universe's ripples. The cosmic web is the field's
// displacement (the Zel'dovich picture): matter streams out of voids into sheets, filaments and knots.
function fft1(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inv ? 2 : -2) * Math.PI / len, half = len >> 1;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
      for (let i = k; i < n; i += len) { const b = i + half, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr; re[b] = re[i] - xr; im[b] = im[i] - xi; re[i] += xr; im[i] += xi }
    }
  }
}
function fft3(re, im, N, inv) {
  const tr = new Float64Array(N), ti = new Float64Array(N);
  for (let axis = 0; axis < 3; axis++) {
    const st = axis === 0 ? N * N : axis === 1 ? N : 1;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const base = axis === 0 ? a * N + b : axis === 1 ? a * N * N + b : a * N * N + b * N;
      for (let k = 0; k < N; k++) { tr[k] = re[base + k * st]; ti[k] = im[base + k * st] }
      fft1(tr, ti, inv);
      for (let k = 0; k < N; k++) { re[base + k * st] = tr[k]; im[base + k * st] = ti[k] }
    }
  }
  if (inv) { const s = 1 / (N * N * N); for (let i = 0; i < re.length; i++) { re[i] *= s; im[i] *= s } }
}
const FIELD_N = 32;
function makeField(seed) {
  const N = FIELD_N, n3 = N * N * N, rng = rngFor('field', seed);
  const re = new Float64Array(n3), im = new Float64Array(n3);
  for (let i = 0; i < n3; i++) re[i] = rng.gauss();
  fft3(re, im, N, false);
  const kf = i => (i <= N / 2 ? i : i - N) * 2 * Math.PI / N, slope = -1.6, kc = Math.PI * .55;
  const dr = new Float64Array(n3), di = new Float64Array(n3), sr = new Float64Array(n3), si = new Float64Array(n3);
  const p = [0, 1, 2].map(() => [new Float64Array(n3), new Float64Array(n3)]);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    const i = (x * N + y) * N + z, kx = kf(x), ky = kf(y), kz = kf(z), k2 = kx * kx + ky * ky + kz * kz;
    if (k2 === 0) continue;
    const amp = Math.pow(k2, slope / 4) * Math.exp(-k2 / (2 * kc * kc)), a = re[i] * amp, b = im[i] * amp;
    dr[i] = a; di[i] = b;
    const sm = Math.exp(-k2 * .5); sr[i] = a * sm; si[i] = b * sm;               // smoothed over a cell, for galaxy seeds
    const ks = [kx, ky, kz];
    for (let j = 0; j < 3; j++) { p[j][0][i] = -ks[j] * b / k2; p[j][1][i] = ks[j] * a / k2 }   // psi = i k delta / k^2
  }
  fft3(dr, di, N, true); fft3(sr, si, N, true); for (const q of p) fft3(q[0], q[1], N, true);
  const sd = a => { let m = 0, v = 0; for (const x of a) m += x; m /= a.length; for (const x of a) v += (x - m) * (x - m); return Math.sqrt(v / a.length) || 1 };
  const s1 = sd(dr), s2 = sd(sr);
  const f32 = (a, s) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / s; return o };
  const px = f32(p[0][0], s1), py = f32(p[1][0], s1), pz = f32(p[2][0], s1);
  let pm = 0; for (let i = 0; i < n3; i++) pm += px[i] * px[i] + py[i] * py[i] + pz[i] * pz[i];
  return { N, delta: f32(dr, s1), smooth: f32(sr, s2), px, py, pz, psd: Math.sqrt(pm / n3) };
}
// trilinear sample of a periodic grid at grid coordinates
function sample(a, N, gx, gy, gz) {
  const fx = Math.floor(gx), fy = Math.floor(gy), fz = Math.floor(gz), tx = gx - fx, ty = gy - fy, tz = gz - fz;
  let v = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    const x = ((fx + dx) % N + N) % N, y = ((fy + dy) % N + N) % N, z = ((fz + dz) % N + N) % N;
    v += a[(x * N + y) * N + z] * (dx ? tx : 1 - tx) * (dy ? ty : 1 - ty) * (dz ? tz : 1 - tz);
  }
  return v;
}

// ---------------------------------------------------------------- universe geometry and growth
const UL = 96;          // the universe's cube, Mly; the universe itself is the sphere inside it
const UR = 45;          // radius of the universe, Mly
const CELL = UL / FIELD_N;
// How far structure has grown: rises like t^(2/3), then eases off once the web has formed, so the
// web settles instead of over-collapsing.
function growth(U, years) {
  const D = Math.pow(Math.max(0, years) / (U.tnl * GYR), 2 / 3);
  return D < 1.4 ? D : 1.4 + .6 * (1 - Math.exp(-(D - 1.4) / .6));
}
// where a piece of matter that started at q (Mly) has streamed to by a time
function webPos(U, F, q, years, out) {
  const g = (c) => (c + UL / 2) / CELL - .5, gx = g(q[0]), gy = g(q[1]), gz = g(q[2]), D = growth(U, years) * U.A;
  out = out || [0, 0, 0];
  out[0] = q[0] + D * sample(F.px, F.N, gx, gy, gz);
  out[1] = q[1] + D * sample(F.py, F.N, gx, gy, gz);
  out[2] = q[2] + D * sample(F.pz, F.N, gx, gy, gz);
  return out;
}
// the scale of space early on, for showing the universe expand out of the big bang
function expansion(years) { return Math.min(1, Math.pow(Math.max(years, 1e5) / 1.2e9, 2 / 3)) }

// ---------------------------------------------------------------- laws of physics
// Set by chance at a big bang (or by a One when a One makes a universe). They don't drift on their own.
const LAWS = {
  gravity: { name: 'Gravity', more: 'stronger', less: 'weaker', what: 'how quickly matter gathers and galaxies fall together' },
  starLife: { name: 'Starlight', more: 'longer-lived stars', less: 'shorter-lived stars', what: 'how long stars burn' },
  sfe: { name: 'Star birth', more: 'more eager', less: 'more reluctant', what: 'how readily gas turns into stars' },
  yield: { name: 'Forging', more: 'richer', less: 'poorer', what: 'how much heavy matter dying stars forge' },
  spark: { name: 'Spark', more: 'more readily', less: 'less readily', what: 'how readily life sparks where it can' },
};
function rollLaws(rng) {
  const l = n => r3(Math.exp(n * rng.gauss()));
  return { gravity: l(.1), starLife: l(.15), sfe: l(.2), yield: l(.15), spark: l(.3) };
}

// ---------------------------------------------------------------- stars
// Main-sequence luminosity (Suns), surface temperature (K) and lifetime (years) for a mass in Suns.
function lum(m) { return m < .43 ? .23 * Math.pow(m, 2.3) : m < 2 ? Math.pow(m, 4) : m < 55 ? 1.4 * Math.pow(m, 3.5) : 32000 * m }
function teff(m) { return 5778 * Math.pow(m, m < 1 ? .58 : .52) }
function lifeOf(m, laws) { return 1e10 * Math.pow(m, -2.5) * (laws ? laws.starLife : 1) }
function spectral(T) { return T > 30000 ? 'O' : T > 10000 ? 'B' : T > 7500 ? 'A' : T > 6000 ? 'F' : T > 5200 ? 'G' : T > 3700 ? 'K' : 'M' }
// colour of light at a temperature, for the pages
function starRGB(T) {
  const t = clamp(T, 1800, 40000) / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -.1332); g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -.0755); b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  return [clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255];
}
// Stars born together, by kind: share of the number born, lifetime in Gyr (for a Sun-like law), and what's left when they die.
const KINDS = [
  ['O', .0015, .008, 'ns'], ['B', .012, .1, 'wd'], ['A', .035, 1, 'wd'], ['F', .05, 3, 'wd'], ['G', .07, 10, 'wd'], ['K', .12, 25, 'wd'], ['M', .7115, 200, ''],
];
const STARS_PER_SUN = 1.8;  // stars born for every solar mass of new stars
// What a generation of stars gives back over its life, as a share of the mass it was born with.
// Massive stars return gas and forge heavy elements within millions of years; lighter ones over billions.
const RET = a => .1 * (1 - Math.exp(-a / .03)) + .35 * (1 - Math.exp(-a / 3));     // gas returned
const REM = a => .02 * (1 - Math.exp(-a / .03)) + .1 * (1 - Math.exp(-a / 3));     // left as white dwarfs, neutron stars, black holes
const FORGE = a => .015 * (1 - Math.exp(-a / .03)) + .004 * (1 - Math.exp(-a / 1.5)); // new heavy elements in what's returned
const Z_SUN = .014, Z_ROCK = .0014;  // heavy elements: the Sun's share, and the least that rocky planets need

// star counts by kind, alive and dead, from a galaxy's generations of stars
function censusOf(laws, t, G) {
  const out = { alive: 0, kinds: {}, wd: 0, ns: 0, sbh: 0, sn: 0 };
  for (const k of KINDS) out.kinds[k[0]] = 0;
  for (const c of G.coh) {
    const a = Math.max(0, (t - c[0]) / GYR), n = c[1] * STARS_PER_SUN;
    for (const k of KINDS) {
      const life = k[2] * laws.starLife, frac = clamp((life - a) / (.15 * life) + .5, 0, 1), born = n * k[1];
      out.kinds[k[0]] += born * frac; out.alive += born * frac;
      const dead = born * (1 - frac);
      if (k[3] === 'wd') out.wd += dead; else if (k[3] === 'ns') { out.ns += dead * .6; out.sbh += dead * .4; out.sn += dead * .85 }
    }
  }
  return out;
}

// ---------------------------------------------------------------- climate, shared with the pages
// Temperature falls from equator to poles (or, on a world locked facing its star, from the day side to
// the night side); ice covers wherever it's below about -10 C. The pages draw their maps from these
// same formulas, so the ice on a globe matches the ice the engine counts.
const ICE_T = 263;
const spread = tilt => 50 * (1 - .6 * Math.min(Math.abs(tilt), 90) / 90);
function localTemp(T, tilt, locked, lat, lon) {
  if (locked) return T + 60 * Math.cos(lat) * Math.cos(lon || 0);
  const s = Math.sin(lat); return T + spread(tilt) * (1 / 3 - s * s);
}
function iceShare(T, tilt, locked) {
  if (locked) return clamp(((ICE_T - T) / 60 + 1) / 2, 0, 1);
  const s2 = 1 / 3 - (ICE_T - T) / spread(tilt);
  return s2 >= 1 ? 0 : s2 <= 0 ? 1 : 1 - Math.sqrt(s2);
}
// how much of a world its seas cover, from how much water it has
const oceanShare = w => clamp(1 - Math.exp(-w / .012), 0, .97);
// how alive a world's geology is: big worlds stay restless for longer
const volcanism = (mass, ageGyr) => { const q = Math.sqrt(Math.max(.01, mass)); return clamp(1.2 * q * Math.exp(-Math.max(0, ageGyr) / (6 * q)), 0, 1) };
const GREEN = { thin: [2, 25], thick: [10, 80], crushing: [60, 160], deep: [0, 0] };   // greenhouse range by air, K

// ---------------------------------------------------------------- the engine
// (only: the names of the plugged-in parts to run with, for a world grown on its own: see others.js)
function create(only) {
  const M = { v: 1, era: 2, cycle: 1, stage: 0, year: 0, launched: 0, savedAt: 0, universes: [], chron: [], marks: [], firstLife: null, firstMinds: null, shifts: [] };
  const univ = {};       // id -> universe
  const fields = {};     // universe id -> its primordial field (rebuilt from the seed, never saved)
  const F = U => fields[U.id] || (fields[U.id] = makeField(U.seed));

  // ---- chronicles
  const realAt = years => M.launched + realSince(years);   // when, in real time, a year was reached
  // real milliseconds from the launch to a year, through the stages so far
  const realSince = years => realSeconds(M, years) * 1000;
  function mlog(t, kind, U) { M.chron.unshift({ y: Math.round(M.year), t, k: kind || '' }); if (M.chron.length > 200) M.chron.pop(); if (kind) M.marks.push({ y: Math.round(M.year), real: Math.round(realAt(M.year)), k: kind, t, u: U ? U.id : '' }) }
  // a smaller mark on the timeline, for the turning points of a world: placed at its own moment (which can be partway
  // through a step), kept out of the great chronicle, and only so many remembered
  const SMALL = 400;
  function mark(t, kind, U, y) {
    y += curY - curT; const m = { y: Math.round(y), real: Math.round(realAt(y)), k: kind, t, u: U.id, s: 1 };
    let i = M.marks.length; while (i > 0 && M.marks[i - 1].real > m.real) i--;
    M.marks.splice(i, 0, m);
    if (M.marks.filter(x => x.s).length > SMALL) M.marks.splice(M.marks.findIndex(x => x.s), 1);
  }
  function ulog(U, t, kind) { U.chron.unshift({ y: Math.round(U.t), t, k: kind || '' }); if (U.chron.length > 300) U.chron.pop() }
  function glog(U, G, t) { G.chron.unshift({ y: Math.round(U.t), t }); if (G.chron.length > 30) G.chron.pop() }
  function slog(U, S, t) { S.chron.unshift({ y: Math.round(U.t), t }); if (S.chron.length > 20) S.chron.pop() }
  let curT = 0;   // the year of the universe being stepped, for planets' own chronicles
  let curY = 0;   // the year of the multiverse at the end of the step being taken
  function plog(p, t) { if (!p.chron) p.chron = []; p.chron.unshift({ y: Math.round(curT), t }); if (p.chron.length > 12) p.chron.pop() }
  function first(U, key, t, kind, toM) { if (U.firsts[key]) return false; U.firsts[key] = Math.round(U.t) || 1; ulog(U, t, kind || key); if (toM) mlog(t, kind || key, U); return true }

  // ---- the big bang
  function bigBang(opts) {
    opts = opts || {};
    const seed = (opts.seed >>> 0) || (Math.floor(Math.random() * 4294967295) >>> 0) || 1;
    const rng = new RNG(hashStr('universe|' + seed));
    const laws = opts.laws || rollLaws(rng);
    const U = {
      v: 1, id: opts.id || 'u1', name: opts.name || universeName(rng), kind: opts.kind || 'anchor', seed, laws,
      born: M.year, cycle: M.cycle, t: 0, rs: 0, tnl: r3(.7 / Math.sqrt(laws.gravity)), A: 0,
      igm: { gas: 0, met: 0 }, seeds: [], next: 0, galaxies: [], merged: {}, chron: [], firsts: {}, hist: [], nid: 1, sn: 0,
    };
    univ[U.id] = U; M.universes.push(U.id);
    const field = F(U);
    U.A = r3(1.1 * CELL / field.psd);
    // galaxy seeds: the highest peaks of the smoothed field inside the universe's sphere
    const N = field.N, peaks = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
      const q = [(x + .5) * CELL - UL / 2, (y + .5) * CELL - UL / 2, (z + .5) * CELL - UL / 2];
      if (Math.hypot(q[0], q[1], q[2]) > UR - CELL) continue;
      const v = field.smooth[(x * N + y) * N + z]; let top = true;
      for (let dx = -1; dx <= 1 && top; dx++) for (let dy = -1; dy <= 1 && top; dy++) for (let dz = -1; dz <= 1 && top; dz++) {
        if (!dx && !dy && !dz) continue;
        if (field.smooth[(((x + dx + N) % N) * N + (y + dy + N) % N) * N + (z + dz + N) % N] >= v) top = false;
      }
      if (top) peaks.push({ q, v });
    }
    peaks.sort((a, b) => b.v - a.v);
    const want = rng.int(120, 300), sg = Math.sqrt(laws.gravity);
    const tFirst = rng.range(.22, .35) / sg, tLast = rng.range(2.5, 4) / sg;
    const jit = () => (rng.next() - .5) * CELL * .6;
    // big galaxies gather at the highest peaks of the web
    const mains = Math.min(peaks.length, Math.max(12, Math.round(want * rng.range(.2, .32))));
    for (let i = 0; i < mains; i++) {
      const u = mains > 1 ? i / (mains - 1) : 0, P = peaks[i];
      const t = tFirst * Math.pow(tLast / tFirst, Math.pow(u, .8)) * Math.exp(.1 * rng.gauss());
      const m = clamp(9.3 + 2 * Math.pow(1 - u, 1.5) + .15 * rng.gauss(), 9.1, 11.5);
      U.seeds.push([r2(P.q[0] + jit()), r2(P.q[1] + jit()), r2(P.q[2] + jit()), Math.round(t * GYR), r2(m)]);
    }
    // small ones: satellites around the big galaxies, and dwarfs strung along the web where it's dense
    const smoothAt = q => sample(field.smooth, N, (q[0] + UL / 2) / CELL - .5, (q[1] + UL / 2) / CELL - .5, (q[2] + UL / 2) / CELL - .5);
    const host = () => { let tot = 0; for (let i = 0; i < mains; i++) tot += Math.pow(10, U.seeds[i][4] - 9); let r = rng.next() * tot; for (let i = 0; i < mains; i++) { r -= Math.pow(10, U.seeds[i][4] - 9); if (r <= 0) return U.seeds[i] } return U.seeds[0] };
    for (let tries = 0; U.seeds.length < want && tries < 200000; tries++) {
      let q;
      if (rng.chance(.45)) { const h = host(), d = rng.range(1.5, 5), v = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...v) || 1; q = [h[0] + v[0] / l * d, h[1] + v[1] / l * d, h[2] + v[2] / l * d] }
      else { q = [(rng.next() - .5) * 2 * UR, (rng.next() - .5) * 2 * UR, (rng.next() - .5) * 2 * UR]; if (!rng.chance(clamp(Math.exp(1.3 * (smoothAt(q) - 1.5)), 0, 1))) continue }
      if (Math.hypot(...q) > UR - 1) continue;
      const t = Math.exp(Math.log(tFirst * .8) + rng.next() * Math.log(tLast * 1.15 / (tFirst * .8)));
      const m = clamp(7.6 + 1.6 * Math.pow(rng.next(), 1.6), 7.5, 9.3);
      U.seeds.push([r2(q[0]), r2(q[1]), r2(q[2]), Math.round(t * GYR), r2(m)]);
    }
    U.seeds.sort((a, b) => a[3] - b[3]);
    // every bit of ordinary matter starts out as gas between the galaxies-to-be
    U.igm.gas = 2 * U.seeds.reduce((a, s) => a + Math.pow(10, s[4]), 0);
    U.rs = rng.s;
    ulog(U, 'The big bang. Nothing exists but raw, chaotic code and the matter it makes.', 'bang');
    if (!M.universes.length || U.id === M.universes[0]) mlog(`The big bang. ${U.name} began.`, 'bang', U);
    return U;
  }

  // ---- a galaxy forms
  const MERGE_R = G => .5 * Math.cbrt(G.mh / 1e12);                 // Mly; where two galaxies' halos merge
  function shapeFor(rng, m, kind) {
    const n = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...n) || 1;
    return {
      kind, arms: kind === 'spiral' ? rng.pick([2, 2, 3, 4]) : 0, pitch: r3(rng.range(.2, .42)), bar: kind === 'spiral' && rng.chance(.35) ? 1 : 0,
      bulge: r3(kind === 'elliptical' ? 1 : kind === 'spiral' ? rng.range(.12, .35) : rng.range(0, .1)),
      n: n.map(x => r3(x / l)), spin: rng.chance(.5) ? 1 : -1, ell: r3(rng.range(.55, 1)), seed: Math.floor(rng.next() * 1e9),
    };
  }
  function formGalaxy(U, s, rng) {
    const fld = F(U), q = [s[0], s[1], s[2]], pos = webPos(U, fld, q, s[3]);
    const g = c => (c + UL / 2) / CELL - .5, gx = g(q[0]), gy = g(q[1]), gz = g(q[2]);
    const dD = (2 / 3) * growth(U, s[3]) / (s[3] / GYR) * U.A * .05;   // a little of the web's own flow
    let mb = Math.pow(10, s[4]);
    mb = Math.min(mb, U.igm.gas * .5);
    const Zi = U.igm.gas > 0 ? U.igm.met / U.igm.gas : 0;
    U.igm.gas -= mb; U.igm.met -= mb * Zi;
    const kind = s[4] < 9.3 ? (rng.chance(.6) ? 'dwarf' : 'irregular') : s[4] > 10.8 && rng.chance(.3) ? 'elliptical' : s[4] < 10 && rng.chance(.3) ? 'irregular' : 'spiral';
    const G = {
      id: 'g' + (U.nid++), name: properName(rng), born: Math.round(U.t), x: pos[0], y: pos[1], z: pos[2],
      vx: dD * sample(fld.px, fld.N, gx, gy, gz), vy: dD * sample(fld.py, fld.N, gx, gy, gz), vz: dD * sample(fld.pz, fld.N, gx, gy, gz),
      mb, mh: mb * 8, gas: mb, zg: mb * Zi, coh: [], rem: 0, bh: 0, acc: 0, burst: 0, bf: 1, quasar: 0,
      shape: shapeFor(rng, s[4], kind), sq: [s[0], s[1], s[2]], mergers: 0, systems: [], rogues: 0, rogueList: [], chron: [], sfr: 0, met: 0,
    };
    // the first black hole: the collapse of the very first giant stars
    G.bh = Math.min(G.gas * 1e-4, Math.pow(10, 4 + .4 * rng.gauss())); G.gas -= G.bh; G.zg -= G.bh * Zi;
    // a small galaxy near a bigger one starts out orbiting it, rather than falling straight in
    let host = null, hd = 6;
    for (const O of U.galaxies) { const d = Math.hypot(O.x - G.x, O.y - G.y, O.z - G.z); if (O.mh > G.mh * 2 && d < hd && d > .3) { hd = d; host = O } }
    if (host) {
      const dx = (G.x - host.x) / hd, dy = (G.y - host.y) / hd, dz = (G.z - host.z) / hd, r = [rng.gauss(), rng.gauss(), rng.gauss()];
      const dot = r[0] * dx + r[1] * dy + r[2] * dz; let tx = r[0] - dot * dx, ty = r[1] - dot * dy, tz = r[2] - dot * dz; const tl = Math.hypot(tx, ty, tz) || 1;
      const vc = Math.sqrt(G_EFF * U.laws.gravity * host.mh / hd) * rng.range(.8, 1.05);
      G.vx = host.vx + tx / tl * vc; G.vy = host.vy + ty / tl * vc; G.vz = host.vz + tz / tl * vc; G.host = host.id;
    }
    U.galaxies.push(G);
    glog(U, G, `${G.name} gathered out of the dark: a ${kind} galaxy in the making.`);
    first(U, 'galaxy', `The first galaxy formed: ${G.name}.`, 'galaxy', true);
    const n = U.galaxies.length;
    if (n === 10 || n === 50 || n === 100 || n === 200) ulog(U, `${n} galaxies have formed.`, 'count');
    if (U.next >= U.seeds.length && !U.firsts.allGalaxies) first(U, 'allGalaxies', `All ${n + Object.keys(U.merged).length} galaxies have formed.`, 'galaxies', true);
    return G;
  }

  // ---- stars in a galaxy, generation by generation
  const living = G => { let s = 0; for (const c of G.coh) s += c[1] - c[3] - c[4]; return s };
  const zOf = G => G.gas > 0 ? clamp(G.zg / G.gas, 0, .1) : 0;
  function addStars(U, G, dm, Z, tAt) {
    const bin = U.t < 3 * GYR ? .05 * GYR : .2 * GYR, last = G.coh[G.coh.length - 1];
    if (last && tAt - last[0] < bin) {
      const m = last[1] + dm; last[0] = (last[0] * last[1] + tAt * dm) / m; last[2] = (last[2] * last[1] + Z * dm) / m; last[1] = m;
    } else G.coh.push([tAt, dm, Z, 0, 0, 0]);   // [born, mass born, heavy share, returned, left as remnants, forged]
    if (G.coh.length > 48) {
      // fold the two oldest generations together; nothing is lost, the books stay exact
      const a = G.coh[0], b = G.coh[1], m = a[1] + b[1];
      G.coh.splice(0, 2, [(a[0] * a[1] + b[0] * b[1]) / m, m, (a[2] * a[1] + b[2] * b[1]) / m, a[3] + b[3], a[4] + b[4], a[5] + b[5]]);
    }
  }
  function stepGalaxy(U, G, dt, rng) {
    const t = U.t, L = U.laws, gy = dt / GYR;
    // 1. dying stars give back gas, forged heavy elements and remnants
    for (const c of G.coh) {
      const a = Math.max(0, (t - c[0]) / GYR) / L.starLife;
      const ret = Math.max(0, c[1] * RET(a) - c[3]), rem = Math.max(0, Math.min(c[1] * REM(a) - c[4], c[1] - c[3] - c[4] - ret)), frg = Math.max(0, Math.min(c[1] * FORGE(a) * L.yield - c[5], ret * .9));
      c[3] += ret; c[4] += rem; c[5] += frg;
      G.gas += ret; G.zg += Math.min(ret, ret * c[2] + frg); G.rem += rem;
    }
    // 2. gas falls in from the web; it never runs dry, because outflows feed the web again
    const age = (t - G.born) / GYR, Zi = U.igm.gas > 0 ? U.igm.met / U.igm.gas : 0;
    // an elliptical's hot halo, kept hot by its black hole, lets little gas fall in
    let inflow = (G.mb * .4 * Math.exp(-age / 3) / 3 + G.mb * .02) * gy * (G.shape.kind === 'elliptical' ? .15 : 1);
    inflow = Math.min(inflow, U.igm.gas * .002 * Math.max(1, gy * 50));
    G.gas += inflow; G.zg += inflow * Zi; U.igm.gas -= inflow; U.igm.met -= inflow * Zi;
    // an elliptical burns bright early, then its black hole blows most of its gas away and it goes quiet
    if (G.shape.kind === 'elliptical' && !G.quenched && age > 1) {
      G.quenched = Math.round(t); const Zq = zOf(G), out = G.gas * .7; G.gas -= out; G.zg -= out * Zq; U.igm.gas += out; U.igm.met += out * Zq;
      glog(U, G, `The black hole at the heart of ${G.name} flared and drove most of its gas out into the dark. Few new stars will be born here now.`);
    }
    // 3. new stars
    const Z = zOf(G), dwarf = G.shape.kind === 'dwarf' || G.shape.kind === 'irregular';
    const sfe = L.sfe * (G.shape.kind === 'elliptical' ? (G.quenched ? .015 : .06) : dwarf ? .25 : .45) * (G.burst > 0 ? G.bf : 1);
    const dm = G.gas * (1 - Math.exp(-sfe * gy));
    if (dm > 0) { G.gas -= dm; G.zg -= dm * Z; addStars(U, G, dm, Z, t) }
    G.sfr = dm / Math.max(1, dt);
    // 4. the central black hole feeds
    const dbh = Math.min(G.gas * .02, .003 * dm * (G.burst > 0 ? 4 : 1));
    G.gas -= dbh; G.zg -= dbh * Z; G.bh += dbh; G.acc = dbh / Math.max(1, dt);
    // 5. winds carry gas and heavy elements back out into the web
    const ms = living(G), eta = clamp(1.5 * Math.pow(1e9 / Math.max(1e6, ms), .35), .1, 6), out = Math.min(G.gas * .3, eta * dm * .5);
    G.gas -= out; G.zg -= out * Z; U.igm.gas += out; U.igm.met += out * Z;
    if (G.zg < 0) G.zg = 0; if (G.zg > G.gas) G.zg = G.gas;
    if (G.burst > 0) G.burst = Math.max(0, G.burst - dt);
    G.met = zOf(G);
    // a quasar: the central black hole feeding fast enough to outshine its galaxy
    if (G.acc > .5 && G.bh > 1e6 && t - G.quasar > .5 * GYR) {
      G.quasar = t; glog(U, G, `The black hole at the heart of ${G.name} blazed as a quasar, outshining every star around it.`);
      first(U, 'quasar', `The first quasar blazed at the heart of ${G.name}.`, 'quasar', true);
    }
    // now and then a star strays too close to the central black hole. Below a hundred million Suns the hole tears it
    // apart and flares as it feeds; a bigger one swallows it whole. Drawn from its own random numbers, so the rest
    // of the universe goes on exactly as it would have
    if (G.bh > 1e5 && dt >= 1e5) {
      const r = rngFor('star-eaten', U.seed, G.id, Math.round(t));
      if (r.next() < Math.min(.5, dt / (1.2 * GYR))) glog(U, G, G.bh < 1e8 ? `The black hole at the heart of ${G.name} tore apart a star that strayed too close, and flared as it fed on the wreckage.` : `The black hole at the heart of ${G.name} swallowed a passing star whole, without a flicker.`);
    }
    // enrichment milestones
    if (Z >= Z_ROCK && !G.rocky) { G.rocky = Math.round(t); glog(U, G, `Enough heavy elements have built up in ${G.name} for rocky worlds to form.`) }
  }
  const census = (U, G) => censusOf(U.laws, U.t, G);

  // ---- galaxies move, pass, collide and merge
  const G_EFF = 6e-12;   // gravity, Mly^3 / (Msun Gyr^2): stronger than ours, so a small universe still has encounters
  function moveGalaxies(U, dt) {
    const gs = U.galaxies, n = gs.length; if (!n) return;
    const tg = Math.max(.05, U.t / GYR), H = (2 / 3) / tg, Gc = G_EFF * U.laws.gravity, steps = Math.max(1, Math.ceil(dt / (5e6)));
    const h = dt / GYR / steps, eps2 = .25;
    const ax = new Float64Array(n), ay = new Float64Array(n), az = new Float64Array(n);
    for (let s = 0; s < steps; s++) {
      ax.fill(0); ay.fill(0); az.fill(0);
      for (let i = 0; i < n; i++) {
        const a = gs[i];
        for (let j = i + 1; j < n; j++) {
          const b = gs[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz + eps2, inv = 1 / (d2 * Math.sqrt(d2));
          ax[i] += Gc * b.mh * inv * dx; ay[i] += Gc * b.mh * inv * dy; az[i] += Gc * b.mh * inv * dz;
          ax[j] -= Gc * a.mh * inv * dx; ay[j] -= Gc * a.mh * inv * dy; az[j] -= Gc * a.mh * inv * dz;
          // close passes lose speed to each other's halos (dynamical friction), so they can merge
          // the smaller the lighter galaxy, the longer it takes to spiral in (from 1 Gyr for equals to tens for tiny ones)
          const reach = 2.5 * (MERGE_R(a) + MERGE_R(b));
          if (d2 < reach * reach) {
            const k = 1 - Math.exp(-h / (.8 * Math.sqrt(Math.max(a.mh, b.mh) / Math.min(a.mh, b.mh)))), mt = a.mh + b.mh, rvx = b.vx - a.vx, rvy = b.vy - a.vy, rvz = b.vz - a.vz;
            a.vx += rvx * k * b.mh / mt; a.vy += rvy * k * b.mh / mt; a.vz += rvz * k * b.mh / mt;
            b.vx -= rvx * k * a.mh / mt; b.vy -= rvy * k * a.mh / mt; b.vz -= rvz * k * a.mh / mt;
          }
        }
      }
      // early on, the expansion of space calms the web's first streaming motions
      const damp = tg < 1.5 ? Math.exp(-H * h) : 1;
      for (let i = 0; i < n; i++) {
        const g = gs[i];
        g.vx = (g.vx + ax[i] * h) * damp; g.vy = (g.vy + ay[i] * h) * damp; g.vz = (g.vz + az[i] * h) * damp;
        const sp = Math.hypot(g.vx, g.vy, g.vz); if (sp > 6) { g.vx *= 6 / sp; g.vy *= 6 / sp; g.vz *= 6 / sp }
        g.x += g.vx * h; g.y += g.vy * h; g.z += g.vz * h;
        const r = Math.hypot(g.x, g.y, g.z);
        if (r > UR) { const k = UR / r; g.x *= k; g.y *= k; g.z *= k; const vr = (g.vx * g.x + g.vy * g.y + g.vz * g.z) / UR; if (vr > 0) { g.vx -= vr * g.x / UR; g.vy -= vr * g.y / UR; g.vz -= vr * g.z / UR } }
      }
    }
  }
  function mergeGalaxies(U, rng) {
    const gs = U.galaxies;
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (d > .8 * (MERGE_R(a) + MERGE_R(b))) continue;
      const big = a.mh >= b.mh ? a : b, small = big === a ? b : a, ratio = small.mh / big.mh, mt = big.mh + small.mh;
      big.x = (big.x * big.mh + small.x * small.mh) / mt; big.y = (big.y * big.mh + small.y * small.mh) / mt; big.z = (big.z * big.mh + small.z * small.mh) / mt;
      big.vx = (big.vx * big.mh + small.vx * small.mh) / mt; big.vy = (big.vy * big.mh + small.vy * small.mh) / mt; big.vz = (big.vz * big.mh + small.vz * small.mh) / mt;
      big.mb += small.mb; big.mh = mt; big.gas += small.gas; big.zg += small.zg; big.rem += small.rem;
      const hadBH = big.bh > 1e3 && small.bh > 1e3; big.bh += small.bh;
      big.coh = big.coh.concat(small.coh).sort((p, q) => p[0] - q[0]);
      while (big.coh.length > 48) { const x = big.coh[0], y = big.coh[1], m = x[1] + y[1]; big.coh.splice(0, 2, [(x[0] * x[1] + y[0] * y[1]) / m, m, (x[2] * x[1] + y[2] * y[1]) / m, x[3] + y[3], x[4] + y[4], x[5] + y[5]]) }
      for (const S of small.systems) { S.g = big.id; S.pos = placeInGalaxy(big, rngFor(S.id, 'moved', U.t)); big.systems.push(S) }
      big.rogues += small.rogues; big.rogueList = big.rogueList.concat(small.rogueList).slice(0, 4);
      big.mergers++; big.burst = .3 * GYR; big.bf = ratio > .3 ? 5 : 2;
      const major = ratio > .3;
      if (major && big.shape.kind !== 'elliptical' && big.shape.kind !== 'dwarf') { big.shape.kind = 'elliptical'; big.shape.arms = 0; big.shape.bulge = 1 }
      // the merged black hole flares and blows most of the gas out into the web: the galaxy goes quiet
      if (major && big.shape.kind === 'elliptical') { const Z = big.gas > 0 ? big.zg / big.gas : 0, out = big.gas * .7; big.gas -= out; big.zg -= out * Z; U.igm.gas += out; U.igm.met += out * Z; big.quenched = Math.round(U.t) }
      if (big.shape.kind === 'dwarf' && living(big) > 3e9) { big.shape.kind = 'spiral'; big.shape.arms = 2; big.shape.bulge = .2 }
      const text = major ? `${big.name} and ${small.name} collided and became one galaxy. The collision set off a storm of new stars.` : `${big.name} swallowed the smaller galaxy ${small.name}.`;
      glog(U, big, text); ulog(U, text, major ? 'merger' : 'swallow');
      if (hadBH) { glog(U, big, `The black holes at the hearts of ${big.name} and ${small.name} spiralled together and merged, shaking space itself.`); first(U, 'bhmerge', `For the first time, two giant black holes merged, in ${big.name}.`, 'bhmerge', true) }
      first(U, 'merger', `For the first time, two galaxies collided: ${big.name} and ${small.name}.`, 'merger', true);
      U.merged[small.id] = big.id;
      gs.splice(gs.indexOf(small), 1);
      return mergeGalaxies(U, rng);   // positions changed; look again
    }
  }

  // ---- star systems: full detail only where something matters
  function placeInGalaxy(G, rng) {
    const sh = G.shape, rd = diskScale(G);
    if (sh.kind === 'elliptical') return [r2(rng.gauss() * rd * .8), r2(rng.gauss() * rd * .8 * sh.ell), r2(rng.gauss() * rd * .6)];
    // detailed systems are spread across the whole disk, not packed into the crowded centre
    let r = rd * (.5 + 2.6 * Math.pow(rng.next(), .8));
    if (sh.kind === 'spiral') {
      const arm = rng.int(0, sh.arms - 1), th = arm * 2 * Math.PI / sh.arms + sh.spin * Math.log(r / rd) / Math.tan(sh.pitch) + .22 * rng.gauss();
      return [r2(r * Math.cos(th)), r2(r * Math.sin(th)), r2(rng.gauss() * rd * .05)];
    }
    const th = rng.next() * 6.2832; return [r2(r * Math.cos(th) * 1.2), r2(r * Math.sin(th) * .8), r2(rng.gauss() * rd * .15)];
  }
  const diskScale = G => r2(clamp(3.5 * Math.pow(Math.max(1e6, living(G) + G.gas) / 1e10, .33), .3, 30));   // kly
  function systemTarget(G) { const m = living(G); return m < 1e6 ? 0 : clamp(Math.round(1 + 2.2 * Math.log10(m / 1e7)), 1, 14) }
  function makeSystem(U, G, rng) {
    const Z = zOf(G), roll = rng.next();
    let m;
    if (roll < .12) m = rng.range(8, 40);           // massive: brief, bright, and bound to explode
    else if (roll < .2) m = rng.range(1.6, 8);
    else if (roll < .3) m = rng.range(1.2, 1.6);
    else if (roll < .8) m = rng.range(.6, 1.2);
    else m = rng.range(.15, .6);
    m = r3(m);
    const star = { m, L: sig(lum(m), 4), T: Math.round(teff(m)), life: Math.round(lifeOf(m, U.laws)), cls: spectral(teff(m)), st: 'main' };
    let comp = null;
    if (rng.chance(m > 8 ? .5 : .3)) {
      const cm = r3(clamp(m * rng.range(.1, 1), .1, 40));
      comp = { m: cm, L: sig(lum(cm), 4), T: Math.round(teff(cm)), life: Math.round(lifeOf(cm, U.laws)), cls: spectral(teff(cm)), a: r3(rng.chance(.3) ? rng.range(.05, .4) : rng.range(8, 300)), st: 'main' };
    }
    const S = { id: 's' + (U.nid++), name: properName(rng), g: G.id, born: Math.round(U.t), Z: sig(Z, 3), pos: placeInGalaxy(G, rng), star, comp, planets: [], belts: [], comets: 0, chron: [], dead: 0 };
    makePlanets(U, G, S, rng);
    const kinds = { O: 'a blue-white giant', B: 'a blue giant', A: 'a white star', F: 'a yellow-white star', G: 'a yellow star', K: 'an orange star', M: 'a red dwarf' };
    slog(U, S, `${S.name} ignited: ${kinds[star.cls]}${comp ? ', with a companion star' : ''}${S.planets.length ? `, with ${S.planets.length} planet${S.planets.length > 1 ? 's' : ''}` : ''}.`);
    return S;
  }
  function makePlanets(U, G, S, rng) {
    const st = S.star, zf = S.Z / Z_SUN, Lz = st.L;
    const snow = 2.7 * Math.sqrt(Lz), hzIn = .95 * Math.sqrt(Lz), hzOut = 1.67 * Math.sqrt(Lz);
    S.hz = [r3(hzIn), r3(hzOut)]; S.snow = r3(snow);
    let n;
    if (st.m > 8) n = rng.poisson(.4);
    else if (S.Z < Z_ROCK) n = rng.chance(.3) ? rng.int(1, 2) : 0;    // first-generation stars: gas giants at most
    else n = Math.min(10, rng.poisson(1.2 + 4.5 * Math.pow(Math.min(1.5, zf), .7)));
    if (S.comp && S.comp.a < 1) n = Math.max(0, n - 1);
    let a = (.05 + .25 * rng.next()) * Math.sqrt(st.m);
    if (S.comp && S.comp.a < 1) a = Math.max(a, S.comp.a * 3);
    const limit = S.comp && S.comp.a >= 1 ? S.comp.a / 3 : 80;
    const planets = [];
    for (let i = 0; i < n && a < limit; i++) {
      let type, mass;
      if (S.Z < Z_ROCK) { type = 'gas'; mass = rng.range(60, 900); a = Math.max(a, snow * rng.range(.8, 3)) }
      else if (a < snow) { type = 'rock'; mass = clamp(Math.exp(Math.log(.6 * Math.pow(zf, .3)) + .9 * rng.gauss()), .03, 9) }
      else if (rng.chance(clamp(.4 * zf, .08, .8))) { type = rng.chance(.65) ? 'gas' : 'icegiant'; mass = type === 'gas' ? rng.range(40, 1500) : rng.range(9, 30) }
      else { type = 'icy'; mass = clamp(Math.exp(Math.log(.3) + .8 * rng.gauss()), .02, 4) }
      planets.push({ a: r3(a), type, mass: r3(mass) });
      a *= rng.range(1.45, 2.1);
    }
    // a giant that wanders inward clears the rocky worlds in its way
    const giant = planets.find(p => p.type === 'gas');
    if (giant && rng.chance(.05)) { const to = r3(rng.range(.03, .1)); for (let i = planets.length - 1; i >= 0; i--) if (planets[i] !== giant && planets[i].a < giant.a && planets[i].type === 'rock') planets.splice(i, 1); giant.a = to; giant.hot = 1; planets.sort((p, q) => p.a - q.a) }
    // two giants can fling a world out of the system entirely
    const giants = planets.filter(p => p.type === 'gas' || p.type === 'icegiant');
    if (giants.length >= 2 && rng.chance(.15)) { const lost = rng.pick(planets.filter(p => !p.hot)); if (lost) { planets.splice(planets.indexOf(lost), 1); makeRogue(U, G, S, lost, rng, 'flung out by its system\'s giants') } }
    for (const p of planets) finishPlanet(U, S, p, rng);
    S.planets = planets;
    // belts and comets
    const lastRock = planets.filter(p => p.type === 'rock').pop(), firstGiant = planets.find(p => p.type === 'gas' || p.type === 'icegiant');
    if (lastRock && firstGiant && firstGiant.a / lastRock.a > 2.2) S.belts.push({ kind: 'asteroids', a0: r3(lastRock.a * 1.3), a1: r3(firstGiant.a * .75), mass: sig(Math.exp(Math.log(.002) + 1.2 * rng.gauss()), 2) });
    if (S.Z >= Z_ROCK && rng.chance(.7)) { const out = (planets.length ? planets[planets.length - 1].a : snow) * 1.5; S.belts.push({ kind: 'comets', a0: r3(out), a1: r3(out * 1.8), mass: sig(Math.exp(Math.log(.05) + rng.gauss()), 2) }); S.comets = rng.int(1, 4) }
  }
  function finishPlanet(U, S, p, rng) {
    p.id = 'p' + (U.nid++); p.name = properName(rng);
    p.e = r3(Math.abs(rng.gauss()) * .04); p.inc = r2(Math.abs(rng.gauss()) * 1.5); p.ph = r3(rng.next() * 6.2832);
    p.tilt = r2(Math.abs(rng.gauss()) * 22); p.day = r2(p.type === 'rock' ? rng.range(8, 60) : rng.range(9, 18));
    p.water = r3(p.type === 'rock' ? (p.a < S.snow ? rng.range(.0005, .02) : .3) : p.type === 'icy' ? rng.range(.3, .5) : 0);
    p.atm = p.type === 'rock' ? (p.mass < .25 ? 'thin' : p.mass > 4 ? 'crushing' : 'thick') : p.type === 'icy' ? 'thin' : 'deep';
    if (p.type === 'rock') { const roll = rng.next(); p.moons = roll < .3 ? [{ name: properName(rng), r: r3(rng.range(.15, .3)) }] : roll < .45 ? [{ name: properName(rng), r: .05 }, { name: properName(rng), r: .04 }] : [] }
    else if (p.type === 'gas' || p.type === 'icegiant') {
      const big = rng.int(2, p.type === 'gas' ? 6 : 4); p.moons = [];
      for (let i = 0; i < big; i++) p.moons.push({ name: properName(rng), r: r3(rng.range(.1, .4)), ocean: rng.chance(.2) ? 1 : 0 });
      p.small = rng.int(5, p.type === 'gas' ? 80 : 25); if (rng.chance(p.type === 'gas' ? .35 : .5)) p.rings = r3(rng.range(.3, 1));
    } else p.moons = rng.chance(.3) ? [{ name: properName(rng), r: .1 }] : [];
    p.g = (GREEN[p.atm] || [0, 0])[0] + (p.atm === 'thick' ? 15 : p.atm === 'crushing' ? 30 : 0); p.ice = 0; p.volc = r3(volcanism(p.mass, 0)); p.locked = 0; p.chron = [];
    classify(S, p);
    // a rocky world born too close to its star never holds seas at all
    if (p.type === 'rock' && p.water >= .004 && p.T > 340) { p.runaway = 1; p.water = .0005; if (p.mass >= .5) { p.atm = 'crushing'; p.g = 300 } classify(S, p) }
  }
  // ---- climate: a world's warmth, ice, air and water, and how they change over its life
  // The star's light warms it, ice reflects that light away, and its air holds heat in. On a world with
  // liquid water and living geology, rain and rock slowly pull the greenhouse toward a mild climate;
  // a world pushed past what that can fix freezes over, or boils.
  const wet = p => p.water >= .004 && !p.runaway;
  function eqTemp(S, p, ice) {
    const A = p.type === 'rock' ? (wet(p) ? .25 : .18) + .35 * ice + (p.atm === 'crushing' ? .35 : 0) : p.type === 'icy' ? .55 : .3;
    return 278 * Math.pow(starLight(S), .25) / Math.sqrt(p.a) * Math.pow(Math.max(.05, 1 - A) / .7, .25);
  }
  // let temperature and ice settle together (ice reflects light, which cools, which spreads ice)
  function settle(S, p) {
    const solid = p.type === 'rock' || p.type === 'icy';
    let ice = p.ice || 0, T = 0;
    for (let i = 0; i < 6; i++) {
      T = eqTemp(S, p, ice) + (solid ? (p.g || 0) + (p.eraG || 0) + (p.lifeG || 0) + (p.civG || 0) : 0);
      const want = p.type === 'icy' ? (T > 273 ? 0 : 1) : p.type === 'rock' && wet(p) ? iceShare(T, p.tilt, p.locked) : 0;
      ice += (want - ice) * .5;
    }
    p.T = Math.round(T); p.ice = r3(ice);
  }
  // what a world is like now, from its warmth, its air and its water
  function classify(S, p) {
    settle(S, p);
    if (p.gone) { p.hab = 0; return }
    const T = p.T;
    if (p.type === 'gas') p.climate = 'gas';
    else if (p.type === 'icegiant') p.climate = 'icegiant';
    else if (p.type === 'icy') p.climate = T > 273 ? 'ocean' : 'ice';
    else if (T > 700) p.climate = 'molten';
    else if (!wet(p)) p.climate = T > 380 ? 'scorched' : T >= 263 ? 'desert' : 'barren';
    else if (T > (p.locked ? 330 : 325)) p.climate = 'hot';
    else if (p.ice >= .9) p.climate = 'ice';
    else p.climate = oceanShare(p.water) > .9 ? 'ocean' : 'temperate';
    p.hab = p.type === 'rock' && wet(p) && p.ice < .9 && p.atm !== 'thin' && p.mass >= .25 && p.mass <= 6 && S.star.st !== 'remnant' && (p.locked ? T >= 235 && T <= 330 : T >= 258 && T <= 325) ? 1 : 0;
  }
  // how bright the star is for its planets right now: main-sequence stars brighten slowly as they age,
  // swell enormously as giants, and fade to almost nothing as remnants
  function starLight(S) {
    const st = S.star; if (st.st === 'remnant') return st.rem === 'wd' ? .002 : .0001;
    if (st.st === 'giant') return st.L * (st.m > 8 ? 10 : 400);
    return st.L * (1 + .65 * clamp(((S.age || 0)) / st.life, 0, 1.2));
  }
  function climateStep(U, G, S, p, dt, rng, wasHab) {
    if (p.gone || (p.type !== 'rock' && p.type !== 'icy')) { if (!p.gone) classify(S, p); return }
    const age = (U.t - S.born) / GYR, say = (t, big) => { plog(p, t); if (big) slog(U, S, t) }, wasLocked = p.locked;
    p.volc = r3(volcanism(p.mass, age) * (p.type === 'icy' ? .3 : 1));
    // close to a star, tides slow a world's spin until one side always faces it
    if (!p.locked && S.star.st !== 'remnant' && p.a < .35 * Math.cbrt(S.star.m) * Math.pow(Math.max(.01, age), 1 / 6)) {
      p.locked = 1; p.tilt = r2(p.tilt * .05); say(`${p.name} slowed until one side always faced ${S.name}: endless day on one half, endless night on the other.`, wet(p));
      first(U, 'locked', `For the first time, a world became locked facing its star: ${p.name}, in ${G.name}.`, '', false);
    }
    if (p.type === 'rock') {
      const [gmin, gmax] = GREEN[p.atm] || [0, 0];
      if (wet(p) && p.ice < .95 && p.volc > .12) { const target = clamp(288 - eqTemp(S, p, p.ice) - (p.lifeG || 0), gmin, gmax); p.g += (target - p.g) * (1 - Math.exp(-dt / (.4 * GYR))) }
      else if (wet(p) && p.ice >= .95) p.g = Math.min(gmax, p.g + 25 * p.volc * dt / 1e8);      // frozen: rain stops scrubbing the air, volcanoes keep breathing
      else p.g += (gmin - p.g) * (1 - Math.exp(-dt / (2 * GYR)));
      // volcanic eras: floods of lava and gas that warm a world for tens of millions of years
      if (p.era && U.t > p.era) { p.era = 0; p.eraG = 0 }
      if (!p.era && p.volc > .05 && rng.chance(1 - Math.exp(-dt / GYR * .4 * p.volc))) { p.era = Math.round(U.t + rng.range(2e7, 8e7)); p.eraG = r2(rng.range(8, 25)); if (wet(p)) say(`A great volcanic era began on ${p.name}. Lava and gas poured out, and the world warmed.`, false) }
      // a small world's geology dies, and its air drifts away into space
      if (p.mass < .3 && p.atm === 'thick' && p.volc < .1 && rng.chance(1 - Math.exp(-dt / (1.5 * GYR)))) { p.atm = 'thin'; say(`${p.name}'s geology died, and most of its air drifted away into space.`, true) }
      if (p.atm === 'thin' && p.water >= .004) { p.water *= Math.exp(-dt / (3 * GYR)); if (p.water < .004) say(`The last seas of ${p.name} dried away.`, true) }
    }
    const wasIce = p.ice, lockedNow = p.locked && !wasLocked;
    classify(S, p);
    if (p.type === 'rock' && wet(p)) {
      if (p.ice >= .95 && !p.snow) { p.snow = 1; say(`${p.name} froze over from pole to pole.`, true); first(U, 'snowball', `For the first time, a world froze over completely: ${p.name}, in ${G.name}.`, '', false) }
      else if (p.snow && p.ice < .9) {
        p.snow = 0; p.iceAge = p.ice >= .4 ? 1 : 0;
        say(lockedNow ? `With one side now always facing ${S.name}, the ice on its day side melted: ${p.name} thawed.`
          : p.eraG > 0 ? `A great volcanic era warmed ${p.name} enough to thaw it.`
          : p.volc > .12 ? `Volcanoes breathed enough warmth back into the air: ${p.name} thawed.`
          : `${S.name} had brightened enough to thaw ${p.name}.`, true);
      }
      else if (!p.snow && !p.iceAge && wasIce < .4 && p.ice >= .4) { p.iceAge = 1; say(`An ice age began on ${p.name}. ${p.locked ? 'Ice crept out from its night side toward the light.' : 'Ice crept down from the poles.'}`, false) }
      else if (p.iceAge && p.ice < .25) { p.iceAge = 0; say(`The ice age on ${p.name} ended.`, false) }
      // a world that grows too hot for too long loses its oceans for good
      if (p.T > 340) { p.hotFor = (p.hotFor || 0) + dt; if (p.hotFor > 2e8) {
        // a big world keeps the steam and the gas it frees as a crushing sky; a small one lets them drift into space
        const heavy = p.mass >= .5; p.runaway = 1; p.water = .0005; p.hotFor = 0; if (heavy) { p.atm = 'crushing'; p.g = 400 } classify(S, p);
        say(`${S.name} had grown too bright for ${p.name}. ${heavy ? 'Its oceans boiled away into a crushing, scorching sky.' : 'Its oceans boiled away, and the steam drifted off into space.'}`, true); first(U, 'runaway', `For the first time, a world's oceans boiled away: ${p.name}, in ${G.name}.`, '', false) } }
      else p.hotFor = 0;
    }
    if (p.chron && wasHab !== undefined && !p.hab !== !wasHab) plog(p, p.hab ? `${p.name} became a world where life could begin.` : `${p.name} is no longer a world where life could begin.`);
    // a short history of each world that has ever had water
    if (p.type === 'rock' && (p.hab || p.hist)) {
      p.hist = p.hist || [];
      const last = p.hist[p.hist.length - 1], step = p.hist.length < 24 ? .25 : .5;
      if (!last || age - last[0] >= step) { p.hist.push([r2(age), p.T, r2(p.ice)]); if (p.hist.length > 32) p.hist = p.hist.filter((h, i) => i % 2 === 0 || i === p.hist.length - 1) }
    }
  }
  function makeRogue(U, G, S, p, rng, why) {
    G.rogues++;
    const r = { id: 'r' + (U.nid++), name: p.name || properName(rng), type: p.type, mass: p.mass, from: S ? S.name : '', born: Math.round(U.t), why };
    if (G.rogueList.length < 4) G.rogueList.push(r);
    first(U, 'rogue', `For the first time, a world was flung loose to drift between the stars of ${G.name}.`, 'rogue', false);
    return r;
  }
  function stepSystems(U, G, dt, rng) {
    const want = systemTarget(G);
    // new detail where stars are being born
    if (G.systems.length < want && G.sfr > 0 && rng.chance(1 - Math.exp(-dt / (.12 * GYR)))) G.systems.push(makeSystem(U, G, rng));
    for (let i = G.systems.length - 1; i >= 0; i--) {
      const S = G.systems[i], st = S.star, age = U.t - S.born, habWas = S.planets.map(p => p.hab);
      S.age = age;
      // a star's life: it ages, swells into a giant, then dies
      if (st.st === 'main' && age > st.life) {
        st.st = 'giant';
        const R = st.m > 8 ? 4 : clamp(Math.pow(st.m, .7), .5, 2.5);
        let lost = 0, burnt = 0;
        for (const p of S.planets) { if (p.gone) continue; if (p.a < R) { p.gone = 'swallowed'; lost++ } else { classify(S, p); if (p.climate === 'molten' || p.climate === 'scorched') burnt++; if (p.type === 'icy' && p.climate === 'ocean') plog(p, `As ${S.name} swelled, the ice of ${p.name} melted into a deep ocean.`) } }
        slog(U, S, `${S.name} swelled into a ${st.m > 8 ? 'supergiant' : 'red giant'}${lost ? `, swallowing ${lost} of its planets` : ''}${burnt ? `${lost ? ' and' : ','} scorching ${burnt} more` : ''}.`);
        if (st.m <= 8) first(U, 'giant', `For the first time, a star grew old and swelled into a red giant: ${S.name} in ${G.name}.`, 'giant', false);
      }
      if (st.st === 'giant' && age > st.life * 1.1) {
        st.st = 'remnant';
        if (st.m > 8) {
          st.rem = st.m > 20 ? 'bh' : 'ns'; U.sn++;
          for (const p of S.planets) if (!p.gone) { if (p.a < 60 || rng.chance(.5)) p.gone = 'destroyed'; else { p.gone = 'flung'; makeRogue(U, G, S, p, rng, 'thrown out when its star exploded') } }
          slog(U, S, `${S.name} exploded as a supernova, scattering heavy elements across ${G.name}, and collapsed into a ${st.rem === 'bh' ? 'black hole' : 'neutron star'}.`);
          glog(U, G, `A supernova lit up ${G.name}: ${S.name} exploded and left a ${st.rem === 'bh' ? 'black hole' : 'neutron star'}.`);
          // its blast reaches the nearest worlds
          for (const O of G.systems) if (O !== S && Math.hypot(O.pos[0] - S.pos[0], O.pos[1] - S.pos[1], O.pos[2] - S.pos[2]) < .05) { O.blast = Math.round(U.t); slog(U, O, `The blast of the supernova ${S.name} swept over ${O.name}.`) }
        } else {
          st.rem = 'wd';
          slog(U, S, `${S.name} shed its outer layers into a glowing cloud and shrank to a white dwarf.`);
        }
        for (const p of S.planets) if (!p.gone) classify(S, p);
        S.dead = Math.round(U.t);
      }
      // impacts: heavy early on, rare later
      if (st.st !== 'remnant' || S.planets.some(p => !p.gone)) {
        const youth = Math.exp(-age / (.25 * GYR)), belts = 1 + S.belts.length * .5;
        for (const p of S.planets) {
          if (p.gone || p.type !== 'rock') continue;
          const rate = (.3 + 10 * youth) * belts * dt / GYR;
          if (rng.chance(1 - Math.exp(-rate))) {
            p.hits = (p.hits || 0) + 1;
            // young worlds gain water from comets, unless their air is too thin to hold seas at all
            if (youth > .05 && p.a < S.snow && !p.runaway) { const gain = rng.range(.001, .006); if (!(p.atm === 'thin' && p.water < .004)) { p.water = r3(Math.min(.4, p.water + gain)); classify(S, p) } }
            if (!youth || youth < .05) { slog(U, S, `A ${rng.chance(.5) ? 'comet' : 'great asteroid'} struck ${p.name}.`); if (p.hab) first(U, 'impact', `A great impact shook a world that could one day hold life: ${p.name}, in ${G.name}.`, '', false) }
          }
        }
      }
      // each world's climate, and the band where water can stay liquid as the star brightens
      S.planets.forEach((p, k) => { climateStep(U, G, S, p, dt, rng, habWas[k]); for (const pl of plugins) if (pl.world) pl.world(U, G, S, p, dt) });
      const Ln = starLight(S); st.Ln = sig(Ln, 4); if (st.st !== 'remnant') S.hz = [r3(.95 * Math.sqrt(Ln)), r3(1.67 * Math.sqrt(Ln))];
      // milestones for worlds
      for (const p of S.planets) {
        if (p.gone) continue;
        if (p.type === 'rock') first(U, 'rocky', `The first rocky world formed: ${p.name}, around ${S.name} in ${G.name}.`, 'rocky', true);
        if (p.hab) first(U, 'hab', `The first world where life could one day begin: ${p.name}, around ${S.name} in ${G.name}. It has ${p.climate === 'ocean' ? 'oceans' : 'water'} and a mild sky.`, 'hab', true);
        if (p.climate === 'ocean') first(U, 'ocean', `The first ocean world: ${p.name}, around ${S.name} in ${G.name}.`, 'ocean', false);
      }
      // the Source doesn't keep detail it no longer needs: a dead star with no worlds is let go
      if (st.st === 'remnant' && !S.planets.some(p => !p.gone) && U.t - S.dead > .5 * GYR) G.systems.splice(i, 1);
    }
  }

  // ---- one step of a universe
  function stepUniverse(U, dt) {
    const rng = new RNG(U.rs);
    const t0 = U.t; U.t += dt; curT = U.t;
    // the first stars ignite in the densest knot of the web, before any galaxy has gathered
    if (!U.firsts.stars && U.seeds.length && U.t >= U.seeds[0][3] * .45) first(U, 'stars', 'The first stars ignited in the densest knot of the young web. Light came into the universe.', 'stars', true);
    if (U.firsts.stars && !U.firsts.sn && U.t >= U.firsts.stars + 3e6) { first(U, 'sn', 'The first stars died in great explosions, forging the first heavy elements and scattering them into space.', 'sn', true); first(U, 'bh', 'The first black hole formed, from the collapse of one of the first giant stars.', 'bh', true) }
    // galaxies gather where the web is densest
    while (U.next < U.seeds.length && U.seeds[U.next][3] <= U.t) { const s = U.seeds[U.next]; const save = U.t; U.t = Math.max(t0, s[3]); U.next++; formGalaxy(U, s, rng); U.t = save }
    for (const G of U.galaxies) { stepGalaxy(U, G, dt, rng); stepSystems(U, G, dt, rng) }
    moveGalaxies(U, dt);
    mergeGalaxies(U, rng);
    // what runs a universe as a whole (its Source, and those who resist it)
    for (const pl of plugins) if (pl.universe) pl.universe(U, dt);
    // the universe's history, every 100 million years
    const last = U.hist[U.hist.length - 1];
    if (!last || U.t - last[0] * GYR >= 1e8 - 1) U.hist.push(histRow(U));
    U.rs = rng.s;
  }
  function totals(U) {
    let gas = 0, stars = 0, rem = 0, bh = 0, met = 0, sfr = 0, alive = 0, wd = 0, ns = 0, sbh = 0, sn = 0;
    for (const G of U.galaxies) {
      gas += G.gas; met += G.zg; stars += living(G); rem += G.rem; bh += G.bh; sfr += G.sfr;
      for (const c of G.coh) met += (c[1] - c[3] - c[4]) * c[2];
      const c = census(U, G); alive += c.alive; wd += c.wd; ns += c.ns; sbh += c.sbh; sn += c.sn;
    }
    return { gas, stars, rem, bh, igm: U.igm.gas, met: met + U.igm.met, sfr, alive, wd, ns, sbh, sn, all: gas + stars + rem + bh + U.igm.gas };
  }
  function histRow(U) { const T = totals(U); return [r3(U.t / GYR), U.galaxies.length, sig(T.stars, 3), sig(T.sfr, 3), sig(T.gas, 3), sig(T.igm, 3), sig(T.met, 3), sig(T.bh, 3), sig(T.alive, 3)] }

  // ---- advancing time on the real clock
  // Steps of at most 5 million years; when a stage ends partway through (life appears, minds appear),
  // the rest of the real time runs at the new rate.
  function advance(realMs) {
    let left = Math.max(0, realMs) / 1000;
    while (left > 1e-9) {
      const st = STAGES[M.stage], yrs = left * st.rate, dt = Math.min(yrs, STEP[M.stage]);
      curY = M.year + dt;
      for (const id of M.universes) stepUniverse(univ[id], dt);
      M.year += dt; left -= dt / st.rate;
    }
  }
  // fast-forward a fixed number of years, whatever the clock's stage (tests and previews)
  function advanceYears(years) {
    let left = Math.max(0, years);
    while (left > 1e-9) {
      const dt = Math.min(left, STEP[M.stage]);
      curY = M.year + dt;
      for (const id of M.universes) stepUniverse(univ[id], dt);
      M.year += dt; left -= dt;
    }
  }
  // the clock slows when life first appears (stage 1) and again when the first minds do (stage 2)
  function slowClock(stage, info) {
    if (M.stage >= stage) return false;
    M.stage = stage; const at = { year: Math.round(curY), ...info };
    if (stage === 1) M.firstLife = at; else M.firstMinds = at;
    return true;
  }
  // after the first minds, the clock moves between the pace of minds (2) and the pace of a One's life (3),
  // from the end of the step being taken
  function setPace(stage) {
    if (M.stage < 2 || stage < 2 || stage === M.stage) return false;
    M.stage = stage; M.shifts = M.shifts || []; M.shifts.push([curY, stage]);
    return true;
  }

  // ---- the record
  function packGalaxy(G) {
    return {
      id: G.id, name: G.name, born: G.born, x: r2(G.x), y: r2(G.y), z: r2(G.z), vx: r3(G.vx), vy: r3(G.vy), vz: r3(G.vz),
      mb: sig(G.mb), mh: sig(G.mh), gas: sig(G.gas, 6), zg: sig(G.zg, 6), rem: sig(G.rem, 6), bh: sig(G.bh, 6), acc: sig(G.acc), burst: Math.round(G.burst), bf: G.bf, quasar: Math.round(G.quasar),
      coh: G.coh.map(c => [Math.round(c[0]), sig(c[1], 6), sig(c[2], 4), sig(c[3], 6), sig(c[4], 6), sig(c[5], 6)]),
      shape: G.shape, sq: G.sq, mergers: G.mergers, rogues: G.rogues, rogueList: G.rogueList, chron: G.chron, sfr: sig(G.sfr), met: sig(G.met, 3), rocky: G.rocky || 0, quenched: G.quenched || 0,
      systems: G.systems.map(S => ({ ...S, planets: S.planets.map(p => ({ ...p, g: r3(p.g || 0), water: sig(p.water, 4), ice: r3(p.ice || 0) })) })),
    };
  }
  function pack() {
    const out = { meta: { ...M, savedAt: Date.now(), stages: STAGES.map(s => ({ id: s.id, label: s.label, rate: s.rate })) }, universes: {} };
    for (const id of M.universes) {
      const U = univ[id];
      out.universes[id] = { ...U, igm: { gas: sig(U.igm.gas, 6), met: sig(U.igm.met, 6) }, galaxies: U.galaxies.map(packGalaxy) };
    }
    for (const pl of plugins) if (pl.pack) pl.pack(out);
    out.meta.savedAt = Date.now();
    return out;
  }
  function unpack(rec) {
    for (const k of Object.keys(univ)) delete univ[k];
    Object.assign(M, rec.meta); delete M.stages;
    for (const id of M.universes) { const U = JSON.parse(JSON.stringify(rec.universes[id])); univ[id] = U; for (const G of U.galaxies) { G.systems = G.systems || []; G.chron = G.chron || [] } }
    for (const pl of plugins) if (pl.unpack) pl.unpack(rec);
  }
  // a summary of a universe for the multiverse index
  function summary(U) {
    const T = totals(U); let systems = 0, planets = 0, hab = 0;
    for (const G of U.galaxies) for (const S of G.systems) { systems++; for (const p of S.planets) if (!p.gone) { planets++; if (p.hab) hab++ } }
    const out = { id: U.id, name: U.name, kind: U.kind, born: U.born, cycle: U.cycle, parent: U.parent || null, by: U.by || null, copyOf: U.copyOf || null, galaxies: U.galaxies.length, forming: U.seeds.length - U.next, stars: sig(T.alive, 3), sfr: sig(T.sfr, 3), bh: sig(T.bh, 3), systems, planets, hab, seed: U.seed };
    for (const pl of plugins) if (pl.summary) Object.assign(out, pl.summary(U));
    return out;
  }

  // what the plugged-in parts of the simulation may use
  // a new universe, made by a One with its Source: from a fresh big bang, or as a copy of one that exists
  function makeUniverse(opts) {
    const id = 'u' + (Math.max(0, ...M.universes.map(x => +x.slice(1) || 0), ...(M.gone || []).map(x => +x.slice(1) || 0)) + 1);
    if (opts.copy) {
      const src = univ[opts.copy], U = JSON.parse(JSON.stringify(src));
      Object.assign(U, { id, name: opts.name || universeName(new RNG(hashStr('name|' + id + '|' + M.year))), kind: 'made', born: M.year, cycle: 1, parent: src.id, copyOf: src.id, by: opts.by || null, chron: [] });
      if (opts.laws) U.laws = opts.laws;
      univ[id] = U; M.universes.push(id); fields[id] = F(src);
      return U;
    }
    const U = bigBang({ seed: opts.seed, laws: opts.laws, id, name: opts.name, kind: 'made' });
    U.parent = opts.parent || null; U.by = opts.by || null;
    return U;
  }
  // a universe ended: only ever by its Source and a One together
  function endUniverse(id) {
    const i = M.universes.indexOf(id); if (i < 0 || M.universes.length < 2) return false;
    M.universes.splice(i, 1); M.gone = (M.gone || []).concat([id]); univ[id].ended = Math.round(curY);
    M.ended = (M.ended || []).concat([{ id, name: univ[id].name, born: univ[id].born, ended: Math.round(curY) }]);
    delete univ[id]; delete fields[id];
    return true;
  }
  const api = { M, univ, plog, slog, glog, ulog, mlog, mark, first, classify, slowClock, setPace, realAt, wet, makeUniverse, endUniverse, now: () => curY, time: () => curT, peer: name => plugins.find(pl => pl.name === name) };
  const plugins = PLUGINS.filter(pl => !only || only.includes(pl.id)).map(pl => pl.make(api));
  return {
    // one star and its worlds, stepped by themselves
    grow: { system: (U, G, rng) => { univ[U.id] = U; curT = curY = M.year = U.t; return makeSystem(U, G, rng) }, step: (U, G, dt, rng) => { U.t += dt; curT = curY = M.year = U.t; stepSystems(U, G, dt, rng) } },
    M, univ, bigBang, advance, advanceYears, pack, unpack, summary, totals, census, living, field: F, mlog, ulog, plugins,
    start(opts) { M.launched = (opts && opts.launched) || Date.now(); M.year = 0; return bigBang(opts) },
  };
}

return {
  create, use, STEP, realSeconds, makeField, webPos, growth, expansion, sample, hashStr, RNG, rngFor, properName, universeName,
  censusOf, localTemp, iceShare, oceanShare, volcanism, ICE_T, STAGES, LAWS, KINDS, UL, UR, CELL, FIELD_N, GYR, Z_SUN, Z_ROCK, lum, teff, lifeOf, spectral, starRGB, clamp,
};
});
