/* The shapes the 3D views draw: the cosmic web, galaxies seen from afar and up close, and star
   systems. Everything is drawn from the record and the universe's seed, so every viewer sees the same
   universe. Authored by Ryan Yorke. */
(function () {
'use strict';
const C = window.Cosmos;
const clamp = C.clamp;

// a basis for a disk with a given normal: two vectors in its plane
function basis(n) {
  const a = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
  let u = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; const l = Math.hypot(...u) || 1; u = u.map(x => x / l);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  return [u, v];
}
const living = G => G.coh.reduce((a, c) => a + c[1] - c[3] - c[4], 0);
// how young a galaxy's light is: 0 old and golden, 1 young and blue
function youth(G) { const m = living(G); return clamp(Math.log10(Math.max(1e-6, G.sfr * 1e9 / Math.max(1, m))) / 1.2 + .6, 0, 1) }
const OLD = [1, .78, .52], YOUNG = [.62, .76, 1], PINK = [1, .45, .62], WHITE = [1, .96, .9];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- the cosmic web: matter streaming out of the voids into filaments and knots
function web(U, F, n) {
  const rng = C.rngFor('web', U.seed), p = new Float32Array(n * 3), d = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n);
  const R = C.UR, L = C.UL, cell = C.CELL, g = x => (x + L / 2) / cell - .5;
  for (let i = 0; i < n; i++) {
    let q; do { q = [(rng.next() - .5) * 2 * R, (rng.next() - .5) * 2 * R, (rng.next() - .5) * 2 * R] } while (Math.hypot(q[0], q[1], q[2]) > R);
    const gx = g(q[0]), gy = g(q[1]), gz = g(q[2]);
    p.set(q, i * 3);
    d[i * 3] = U.A * C.sample(F.px, F.N, gx, gy, gz); d[i * 3 + 1] = U.A * C.sample(F.py, F.N, gx, gy, gz); d[i * 3 + 2] = U.A * C.sample(F.pz, F.N, gx, gy, gz);
    // matter that ends up in dense knots glows brighter
    const den = C.sample(F.smooth, F.N, gx, gy, gz), b = clamp(Math.exp(1.4 * (den - .6)) / 3, .03, 1);
    const col = mix([.3, .38, .9], [.86, .78, 1], clamp(den / 2.2, 0, 1));
    c.set([col[0], col[1], col[2], b * .55], i * 4);
    s[i] = .6 + .6 * rng.next();
  }
  return { p, d, c, s };
}

// ---------- galaxies seen from afar (the universe view): a small cloud of stars for each
const EXAG = 40;   // galaxies are drawn 40 times their true size, or they'd be invisible specks
function galaxySmall(G, out, forming) {
  const sh = G.shape, rng = C.rngFor('far', sh.seed), m = living(G) + (G.gas || 0), y = youth(G);
  const n = forming ? 40 : Math.round(clamp(40 + 55 * Math.log10(Math.max(1, m / 1e7)), 30, 420));
  const rd = clamp(3.5 * Math.pow(Math.max(1e6, m) / 1e10, .33), .3, 30) / 1000 * EXAG, [u, v] = basis(sh.n);
  for (let i = 0; i < n; i++) {
    let x, yy, z, col, size = rd * .45, a = .8;
    if (sh.kind === 'elliptical') { x = rng.gauss() * rd * 1.4; yy = rng.gauss() * rd * 1.4 * sh.ell; z = rng.gauss() * rd; col = OLD }
    else if (sh.kind === 'spiral' && rng.next() > sh.bulge) {
      const r = rd * (.3 - Math.log(1 - rng.next() * .95) * .9), arm = Math.floor(rng.next() * sh.arms), th = arm * 2 * Math.PI / sh.arms + sh.spin * Math.log(r / rd) / Math.tan(sh.pitch) + rng.gauss() * .3;
      x = r * Math.cos(th); yy = r * Math.sin(th); z = rng.gauss() * rd * .06; col = mix(OLD, YOUNG, clamp(y * 1.2 * (r / rd) / 2, 0, 1));
    } else if (sh.kind === 'spiral') { x = rng.gauss() * rd * .4; yy = rng.gauss() * rd * .4; z = rng.gauss() * rd * .3; col = OLD; a = .8 }
    else { x = rng.gauss() * rd; yy = rng.gauss() * rd * .7; z = rng.gauss() * rd * .4; col = mix(OLD, YOUNG, y) }
    out.p.push(G.x + u[0] * x + v[0] * yy + sh.n[0] * z, G.y + u[1] * x + v[1] * yy + sh.n[1] * z, G.z + u[2] * x + v[2] * yy + sh.n[2] * z);
    out.c.push(col[0], col[1], col[2], forming ? a * .35 : a); out.s.push(size * (.6 + rng.next()));
  }
  // the bright heart
  out.p.push(G.x, G.y, G.z); const core = sh.kind === 'elliptical' || sh.kind === 'spiral' ? OLD : mix(OLD, YOUNG, y);
  out.c.push(core[0], core[1], core[2], forming ? .4 : 1); out.s.push(rd * (forming ? 1.8 : 2.8));
  return rd;
}

// ---------- a galaxy up close (the galaxy view), in thousands of light-years, with its disk flat in x-z
function galaxyNear(G, n, census) {
  const sh = G.shape, rng = C.rngFor('near', sh.seed), m = living(G) + G.gas, rd = clamp(3.5 * Math.pow(Math.max(1e6, m) / 1e10, .33), .3, 30), y = youth(G);
  const p = [], c = [], s = [];
  const young = census ? clamp((census.kinds.O * 40 + census.kinds.B * 6 + census.kinds.A) / Math.max(1, census.alive) * 60, 0, 1) : y;
  const add = (x, h, z, col, a, size) => { p.push(x, h, z); c.push(col[0], col[1], col[2], a); s.push(size) };
  const base = rd * .022;
  if (sh.kind === 'elliptical') {
    // light piles up towards the centre, as in real ellipticals
    for (let i = 0; i < n; i++) {
      const r = rd * .45 * Math.pow(-Math.log(1 - rng.next() * .999), 1.6), v = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...v) || 1;
      add(v[0] / l * r, v[1] / l * r * sh.ell, v[2] / l * r * (.6 + .4 * sh.ell), mix(OLD, WHITE, rng.next() * .3), .35 + .4 * Math.exp(-r / rd), base * (.6 + rng.next()));
    }
  } else if (sh.kind === 'spiral') {
    const nb = Math.round(n * sh.bulge * .7), nh = Math.round(n * .04), nbar = sh.bar ? Math.round(n * .06) : 0, nd = n - nb - nh - nbar;
    for (let i = 0; i < nb; i++) add(rng.gauss() * rd * .35, rng.gauss() * rd * .22, rng.gauss() * rd * .35, mix(OLD, WHITE, rng.next() * .25), .75, base * (.7 + rng.next()));
    for (let i = 0; i < nbar; i++) { const x = (rng.next() - .5) * rd * 2.2; add(x, rng.gauss() * rd * .05, rng.gauss() * rd * .14, OLD, .7, base) }
    for (let i = 0; i < nh; i++) add(rng.gauss() * rd * 2.2, rng.gauss() * rd * 1.6, rng.gauss() * rd * 2.2, OLD, .25, base * .8);
    for (let i = 0; i < nd; i++) {
      const r = rd * (.15 - Math.log(1 - rng.next() * .985)), onArm = rng.next() < .68;
      let th = onArm ? Math.floor(rng.next() * sh.arms) * 2 * Math.PI / sh.arms + sh.spin * Math.log(r / rd) / Math.tan(sh.pitch) + rng.gauss() * (.18 + .08 * r / rd) : rng.next() * 6.2832;
      const youngHere = onArm ? young : young * .25, col = mix(mix(OLD, WHITE, .3), YOUNG, clamp(youngHere * (.6 + rng.next() * .6), 0, 1));
      add(r * Math.cos(th), rng.gauss() * rd * .035, r * Math.sin(th), col, onArm ? .6 : .35, base * (onArm ? .8 + rng.next() * .9 : .7));
      // glowing nebulae where new stars are being born
      if (onArm && rng.next() < .025 * (young + .1)) for (let k = 0; k < 6; k++) add(r * Math.cos(th) + rng.gauss() * rd * .03, rng.gauss() * rd * .01, r * Math.sin(th) + rng.gauss() * rd * .03, PINK, .45, base * 2.2);
    }
  } else {
    // dwarfs and irregulars: a few lumpy clouds of stars
    const lumps = sh.kind === 'dwarf' ? rng.int(1, 2) : rng.int(3, 6), ctr = [];
    for (let k = 0; k < lumps; k++) ctr.push([rng.gauss() * rd * .6, rng.gauss() * rd * .2, rng.gauss() * rd * .6, rd * (.3 + rng.next() * .5)]);
    for (let i = 0; i < n; i++) { const L = ctr[Math.floor(rng.next() * lumps)]; add(L[0] + rng.gauss() * L[3], L[1] + rng.gauss() * L[3] * .5, L[2] + rng.gauss() * L[3], mix(OLD, YOUNG, clamp(young * (.4 + rng.next()), 0, 1)), .55, base * (.7 + rng.next())) }
    for (let i = 0; i < n * .03 * (young + .1); i++) { const L = ctr[Math.floor(rng.next() * lumps)]; add(L[0] + rng.gauss() * L[3] * .5, L[1], L[2] + rng.gauss() * L[3] * .5, PINK, .45, base * 2) }
  }
  return { p: new Float32Array(p), c: new Float32Array(c), s: new Float32Array(s), rd };
}
// a star system's place in its galaxy view (kly, disk in x-z)
const sysPos = S => [S.pos[0], S.pos[2], S.pos[1]];

// ---------- a star system up close: distances squeezed so inner and outer worlds both fit
const disp = a => 10 * Math.sqrt(a);
function planetRadius(p) { return clamp(p.type === 'gas' ? 1.1 + .45 * Math.log10(p.mass / 100) : p.type === 'icegiant' ? .85 : .32 + .22 * Math.cbrt(p.mass), .2, 1.8) }
function starRadius(st) {
  if (st.st === 'remnant') return st.rem === 'wd' ? .12 : st.rem === 'ns' ? .07 : .45;
  if (st.st === 'giant') return st.m > 8 ? 6 : 4;
  return clamp(.75 * Math.pow(st.m, .7), .35, 4);
}
function starColor(st) {
  if (st.st === 'remnant') return st.rem === 'wd' ? [.85, .9, 1] : st.rem === 'ns' ? [.7, .8, 1] : [0, 0, 0];
  if (st.st === 'giant') return st.m > 8 ? [1, .55, .35] : [1, .45, .25];
  return C.starRGB(st.T);
}
// a point along an orbit (display units), for a planet at a given angle
function orbitAt(p, ang) {
  const a = disp(p.a), b = a * Math.sqrt(1 - p.e * p.e), x = a * Math.cos(ang) - a * p.e, z = b * Math.sin(ang), i = p.inc * Math.PI / 180, w = p.ph;
  const X = x * Math.cos(w) - z * Math.sin(w), Z = x * Math.sin(w) + z * Math.cos(w);
  return [X, Z * Math.sin(i), Z * Math.cos(i)];
}
// how fast worlds go round in the view: inner ones faster, all of them sped up so you can see it
const period = (p, st) => Math.sqrt(Math.pow(p.a, 3) / Math.max(.08, st.m));
const angSpeed = (p, st) => 2 * Math.PI / (6 * Math.sqrt(period(p, st)));

window.CosmosView = { web, galaxySmall, galaxyNear, sysPos, disp, planetRadius, starRadius, starColor, orbitAt, period, angSpeed, basis, living, youth, EXAG, mix, OLD, YOUNG, PINK };
})();
