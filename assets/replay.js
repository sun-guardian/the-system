// Replays: when a page is a scene in the highlights (?show=1&ev=<kind>), the event itself is acted out in its
// view: a comet striking a world, a star exploding, a black hole tearing a star apart, two galaxies merging.
// They are reconstructions, drawn from what the record says happened (which star, which world, which worlds
// were lost), not recordings; the record keeps what happened, not every frame of it.
// Authored by Ryan Yorke.
(function () {
'use strict';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const lerp = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function basis(n) { const a = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], e1 = norm(cross(a, n)); return [e1, cross(n, e1)] }
// the point an angle th away from n on the unit sphere, in the direction ph (measured from e1 towards e2)
function around(n, e1, e2, th, ph) {
  const s = Math.sin(th), c = Math.cos(th), cp = Math.cos(ph) * s, sp = Math.sin(ph) * s;
  return [n[0] * c + e1[0] * cp + e2[0] * sp, n[1] * c + e1[1] * cp + e2[1] * sp, n[2] * c + e1[2] * cp + e2[2] * sp];
}
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * r()) };
const sphere = r => norm([gauss(r), gauss(r), gauss(r)]);
const glow = (p, r, c, a) => ({ p, r, c: [c[0], c[1], c[2], clamp(a, 0, 1)], kind: 1 });
const star = (p, r, c) => ({ p, r, c: [c[0], c[1], c[2], 1], kind: 3 });

// The replay's own clock. In the highlights it starts as the scene comes into view (they call window.__show);
// opened on its own, a moment after the page first draws. It plays again every `loop` seconds.
function timer(loop) {
  let start = null, inShow = false;
  try { inShow = window.parent !== window && !!window.parent.__v2cache } catch (e) {}
  window.__show = () => { start = performance.now() };
  return now => {
    if (start == null && window.__drawn && (!inShow || now - window.__drawn > 25000)) start = now + 800;
    if (start == null || now < start) return -1;
    return ((now - start) / 1000) % loop;
  };
}
// the camera glides towards where a replay wants it, rather than jumping (and is already there when the scene
// is first seen, since scenes load behind the one showing)
function glide(cam, dist, k) { cam.dist = Math.exp(lerp(Math.log(cam.dist), Math.log(dist), k == null ? .06 : k)) }

// a set of points rewritten every frame: sparks, gas, debris
function cloud(view, n) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 4), Z = new Float32Array(n), o = view.points({ p: P, c: C, s: Z });
  return {
    n,
    put(i, p, c, a, s) { P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; C[i * 4] = c[0]; C[i * 4 + 1] = c[1]; C[i * 4 + 2] = c[2]; C[i * 4 + 3] = clamp(a, 0, 1); Z[i] = s },
    off(i) { C[i * 4 + 3] = 0; Z[i] = 0 },
    draw(u) { o.update('p', P); o.update('c', C); o.update('s', Z); view.drawPoints(o, Object.assign({ k: 1, minS: .8, maxS: 24 }, u)) },
  };
}

// ======================================================================== a star system
// X: { view, S, CV, far, planetPos(p), colour(p) }. Each frame returns what the page should change:
//   star: undefined (draw the star as it is now), null (none), or { r, c, glow, ga } (draw this one instead)
//   remnant: how much of what the star is now to show (0-1); planetScale(p): a world's size (0 hides it);
//   quiet: leave out orbits, belts and the habitable band; bb: billboards to add
function system(kind, X) {
  const { view, S, CV } = X, st = S.star, R = rng(hash(S.id + kind)), far = X.far, T = timer(34);
  const O = [0, 0, 0], lostBy = why => S.planets.filter(p => why.includes(p.gone)).sort((a, b) => a.a - b.a);
  const mainColour = m => m < .8 ? [1, .72, .48] : m < 1.6 ? [1, .94, .82] : m < 3 ? [.92, .94, 1] : [.75, .84, 1];
  let draw = () => {}, frame;

  if (kind === 'supernova') {
    // a supergiant, its core collapses, and the blast sweeps out through its worlds; what is left glows at the centre
    const R0 = st.m >= 30 ? 4.6 : 5.6, c0 = st.m >= 30 ? [.72, .82, 1] : [1, .52, .32], lost = lostBy(['destroyed', 'flung']);
    const N = 3400, shell = cloud(view, N), dir = [], spd = [], col = [], siz = [];
    const clumps = Array.from({ length: 48 }, () => sphere(R)), PAL = [[1, .42, .3], [1, .66, .36], [.42, 1, .72], [1, .3, .5], [.7, .82, 1]];
    // most of the light is in a thin front racing outwards; behind it, slower knots and filaments of glowing gas
    for (let i = 0; i < N; i++) {
      const front = R() < .55;
      dir.push(front || R() < .15 ? sphere(R) : norm(add(clumps[Math.floor(R() * clumps.length)], sc(sphere(R), .16))));
      spd.push(front ? .96 + .07 * R() : .3 + .6 * R()); col.push(front ? (R() < .6 ? [.55, .78, 1] : [1, .82, .6]) : PAL[Math.floor(R() * 4)]); siz.push(front ? .3 + .3 * R() : .7 + .9 * R());
    }
    const DEB = 70, deb = cloud(view, DEB * Math.max(1, lost.length)), debDir = Array.from({ length: DEB * Math.max(1, lost.length) }, () => [sphere(R), .4 + R()]);
    const front = tau => far * 1.25 * (1 - Math.exp(-tau / 3.2));
    const hits = new Map();
    frame = now => {
      const t = T(now), fx = { bb: [], remnant: 0 }, E = 4.6, tau = t - E;
      glide(view.cam, t < E ? Math.max(R0 * 9, 32) : far * 2.4, t < E ? .08 : .025);
      if (t < 0 || tau < 0) {
        hits.clear();
        const tt = Math.max(0, t), pre = sm(2.6, E, tt), shrink = 1 - .5 * sm(E - .35, E, tt), pulse = 1 + .04 * Math.sin(tt * 2.2) + pre * .07 * Math.sin(tt * 27);
        fx.star = { r: R0 * pulse * shrink, c: mixc(c0, [1, .92, .85], pre * .45), glow: 3.4 + pre * 2.5, ga: .5 + .35 * pre };
        for (const p of lost) fx.bb.push({ p: X.planetPos(p), r: CV.planetRadius(p), c: X.colour(p).concat(1), kind: 0 });
        draw = () => {};
        return fx;
      }
      fx.star = null; fx.remnant = sm(3, 9, tau);
      fx.bb.push(glow(O, 8 + 70 * sm(0, .4, tau), [1, .97, .92], 1 - sm(.2, 3.4, tau)));
      fx.bb.push(glow(O, far * 9, [1, 1, 1], .8 * (1 - sm(0, 1, tau))));
      const F = front(tau);
      fx.bb.push({ p: O, r: F * 1.08, c: [.72, .86, 1, .2 * (1 - sm(1, 7, tau))], kind: 4 });
      fx.bb.push(glow(O, F * 1.1, [.55, .45, .75], .14 * sm(1, 4, tau)));
      for (let i = 0; i < N; i++) {
        const fr = spd[i] > .9, r = F * spd[i], a = (tau < .3 ? tau / .3 : 1) * (fr ? .3 + 1.1 * Math.exp(-tau / 5) : .4 + .9 * Math.exp(-tau / 6));
        shell.put(i, sc(dir[i], r), col[i], a, siz[i] * (.8 + .1 * tau));
      }
      // the worlds it destroyed, and the ones it flung away
      lost.forEach((p, k) => {
        let h = hits.get(p);
        if (!h) { const pos = X.planetPos(p); if (len(pos) > F) { fx.bb.push({ p: pos, r: CV.planetRadius(p), c: X.colour(p).concat(1), kind: 0 }); return } h = { t: tau, pos }; hits.set(p, h) }
        const dt = tau - h.t, out = norm(h.pos);
        if (p.gone === 'destroyed') {
          fx.bb.push(glow(h.pos, 1.2 + 3 * sm(0, .5, dt), [1, .75, .45], 1 - sm(.3, 2, dt)));
          for (let j = 0; j < DEB; j++) { const q = debDir[k * DEB + j]; deb.put(k * DEB + j, add(h.pos, add(sc(q[0], q[1] * 2.2 * Math.sqrt(dt)), sc(out, dt * 1.8))), mixc([1, .8, .5], [.8, .25, .15], sm(0, 3, dt)), .9 * (1 - sm(1, 5, dt)), .22) }
        } else {
          const pos = add(h.pos, sc(out, far * .22 * Math.pow(dt, 1.35)));
          if (len(pos) < far * 3) { fx.bb.push({ p: pos, r: CV.planetRadius(p), c: X.colour(p).concat(1), kind: 0 }); fx.bb.push(glow(sc(pos, .995), CV.planetRadius(p) * 2.2, [1, .6, .35], .4 * (1 - sm(0, 3, dt)))) }
        }
      });
      draw = () => { shell.draw({ maxS: 26 }); if (lost.length) deb.draw() };
      return fx;
    };
  } else if (kind === 'giant') {
    // the star swells as it ages; worlds too close spiral into it, those further out are scorched
    const Rg = CV.starRadius({ m: st.m, st: 'giant' }), cg = CV.starColor({ m: st.m, st: 'giant' }), Rm = CV.starRadius({ m: st.m, st: 'main' }), cm = mainColour(st.m), lost = lostBy(['swallowed']);
    const reach = Math.max(Rg * 7, 26, ...lost.map(p => CV.disp(p.a) * 2.6)), NW = 900, wind = cloud(view, NW), wd = [], wt = [];
    for (let i = 0; i < NW; i++) { wd.push(sphere(R)); wt.push(R() * 6) }
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], remnant: 0 }, g = sm(2, 12, t), r = lerp(Rm, Rg, g) * (1 + .025 * Math.sin(t * 1.6));
      glide(view.cam, reach, .05);
      fx.star = { r, c: mixc(cm, cg, sm(3, 11, t)), glow: lerp(4.5, 3, g), ga: .55 };
      lost.forEach((p, k) => {
        const te = Math.min(11.5, 5 + k * 2), pos0 = X.planetPos(p), d0 = len(pos0) || 1;
        if (t >= te) { fx.bb.push(glow(sc(norm(pos0), r), 2.5 * (1 - sm(te, te + 1.6, t)) + .01, [1, .8, .5], 1 - sm(te, te + 1.6, t))); return }
        const k2 = lerp(1, r * .92 / d0, sm(te - 3.5, te, t)), pos = sc(pos0, k2);
        fx.bb.push({ p: pos, r: CV.planetRadius(p), c: X.colour(p).concat(1), kind: 0 });
        fx.bb.push(glow(pos, CV.planetRadius(p) * 2.5, [1, .55, .3], .5 * sm(te - 2, te, t)));
      });
      for (let i = 0; i < NW; i++) { const age = (t + wt[i]) % 6, on = sm(4, 8, t); if (on <= 0) { wind.off(i); continue } wind.put(i, sc(wd[i], r * (1.02 + .55 * age)), [1, .5, .32], on * .45 * (1 - age / 6), r * .1) }
      draw = () => wind.draw({ maxS: 14 });
      return fx;
    };
  } else if (kind === 'nebula') {
    // a red giant puffs its outer layers off as glowing shells; its core is left as a small hot white dwarf
    const N = 2700, gas = cloud(view, N), shells = [3, 5.3, 7.6], who = [], dir = [], v = [], SHC = [[1, .36, .42], [.4, 1, .68], [.45, .75, 1]];
    for (let i = 0; i < N; i++) {
      const k = i % 3; who.push(k);
      if (R() < .55) { const a = R() * 6.2832; dir.push(norm([Math.cos(a), gauss(R) * .1, Math.sin(a)])); v.push(.9 + .2 * R()) }
      else { dir.push(norm([gauss(R) * .38, R() < .5 ? 1 : -1, gauss(R) * .38])); v.push(1.1 + .5 * R()) }
    }
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], remnant: 0 }, s = sm(3, 9.5, t);
      glide(view.cam, 46, .05);
      fx.star = { r: lerp(4, .14, s), c: mixc([1, .45, .26], [.86, .92, 1], s), glow: lerp(3.2, 9, s), ga: lerp(.5, .8, s) };
      for (let i = 0; i < N; i++) {
        const te = shells[who[i]], d = t - te;
        if (d <= 0) { gas.off(i); continue }
        const r = 4 + v[i] * 2.6 * Math.pow(d, .8) * (1 + .25 * (2 - who[i]));
        gas.put(i, sc(dir[i], r), SHC[who[i]], (d < .6 ? d / .6 : 1) * (.22 + .5 * Math.exp(-d / 7)), .5 + .06 * d);
      }
      draw = () => gas.draw({ maxS: 20 });
      return fx;
    };
  } else if (kind === 'ignite') {
    // a cloud of gas falls in on itself and flattens into a spinning disk; its heart heats up until the star
    // ignites, its first light clears the disk, and its worlds are left in the clearing
    const N = 2800, gas = cloud(view, N), r0 = [], a0 = [], y0 = [], sr = CV.starRadius(st), scol = CV.starColor(st), J = 700, jet = cloud(view, J), ju = [], js = [];
    for (let i = 0; i < N; i++) { r0.push(far * (.12 + .95 * Math.sqrt(R()))); a0.push(R() * 6.2832); y0.push(gauss(R) * far * .22) }
    for (let i = 0; i < J; i++) { ju.push(R()); js.push(i % 2 ? 1 : -1) }
    const pl = S.planets.filter(p => !p.gone).sort((a, b) => a.a - b.a);
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], remnant: 0, quiet: t < 10 }, c = sm(0, 7, t), lit = 6.5;
      glide(view.cam, far * 1.9, .05);
      fx.star = t < lit ? null : { r: sr * sm(lit - .1, lit + .7, t), c: scol, glow: 4.5, ga: .55 };
      if (t < lit) fx.bb.push(glow(O, far * (.04 + .1 * c), [1, .45, .25], .25 + .5 * sm(2, lit, t)));
      fx.bb.push(glow(O, far * (.1 + .9 * sm(lit, lit + .5, t)), [1, .95, .85], 1 - sm(lit + .2, lit + 2.6, t)));
      for (let i = 0; i < N; i++) {
        const r = r0[i] * (1 - .8 * c), ang = a0[i] + t * .12 * (1 + 4 * c) * Math.pow(far * .5 / (r + far * .05), .8), y = y0[i] * (1 - .93 * sm(1, 7, t));
        const hot = sm(3.5, 7, t) * clamp(1 - r / (far * .35), 0, 1), cleared = sm(lit, lit + 2, t) * clamp(1 - r / (far * .25), 0, 1);
        const a = (.16 + .3 * hot) * (1 - cleared) * (1 - sm(9, 14, t));
        if (a <= .002) { gas.off(i); continue }
        gas.put(i, [r * Math.cos(ang), y, r * Math.sin(ang)], mixc([.55, .3, .25], [1, .62, .34], hot), a, far * (.035 + .02 * (1 - c)));
      }
      for (let i = 0; i < J; i++) {
        const on = sm(lit, lit + .4, t) * (1 - sm(lit + 3, lit + 6, t)), y = js[i] * ((ju[i] + t * .5) % 1) * far * .9;
        if (on <= 0) { jet.off(i); continue }
        jet.put(i, [Math.sin(i) * Math.abs(y) * .09, y, Math.cos(i * 1.7) * Math.abs(y) * .09], [.75, .86, 1], .7 * on * (1 - Math.abs(y) / (far * .9)), far * .03);
      }
      fx.planetScale = p => { const k = pl.indexOf(p); return sm(9 + k * .35, 12 + k * .35, t) };
      draw = () => { gas.draw({ maxS: 30 }); jet.draw() };
      return fx;
    };
  } else return null;
  return { frame, draw: () => draw() };
}

// ======================================================================== a galaxy
// X: { view, G, rd, data (the galaxy's points), model() }. Each frame returns { amul (how bright the galaxy's
// own stars are drawn), hideCore (leave out its central black hole), hideMarks (leave out its star systems), bb }
function galaxy(kind, X) {
  const { view, G, rd } = X, R = rng(hash(G.id + kind)), O = [0, 0, 0], cam = view.cam;
  let T, draw = () => {}, frame;
  const hole = (Rb, rim) => ({ p: O, r: Rb, c: (rim || [1, .7, .42]).concat(1), kind: 2 });
  // an accretion disk: hot and blue-white near the hole, cooler and orange further out, inner parts going round faster
  function diskOf(Rb, n, tilt) {
    const pts = cloud(view, n), rr = [], aa = [], yy = [], [e1, e2] = basis(tilt || [0, 1, 0]), nrm = tilt || [0, 1, 0];
    for (let i = 0; i < n; i++) { rr.push(Rb * (1.7 + 6 * Math.pow(R(), 1.7))); aa.push(R() * 6.2832); yy.push(gauss(R)) }
    return {
      update(t, bright) {
        for (let i = 0; i < n; i++) {
          const r = rr[i], a = aa[i] + t * 1.5 * Math.pow(2 * Rb / r, 1.5), c = Math.cos(a), s = Math.sin(a), h = yy[i] * r * .035;
          pts.put(i, [e1[0] * c * r + e2[0] * s * r + nrm[0] * h, e1[1] * c * r + e2[1] * s * r + nrm[1] * h, e1[2] * c * r + e2[2] * s * r + nrm[2] * h], mixc([.95, .92, 1], [1, .48, .22], clamp((r / Rb - 1.7) / 6, 0, 1)), bright * Math.sqrt(2 * Rb / r), Rb * .5);
        }
      },
      draw: () => pts.draw({ maxS: 16 }),
    };
  }
  if (kind === 'tde') {
    // a star on a long orbit dives past the hole and is torn into a stream; half of it is flung away, half
    // falls back, wraps around the hole and heats up, and the hole flares as it feeds
    T = timer(30);
    const Rb = rd * .006, rp = Rb * 3.2, nrm = norm([.3, 1, .2]), [e1, e2] = basis(nrm), kb = 1.65, D = diskOf(Rb, 500, nrm);
    const at = sig => { const w = 1.5 * sig + Math.sqrt(1 + 2.25 * sig * sig), Dd = Math.cbrt(w) - 1 / Math.cbrt(w), f = 2 * Math.atan(Dd), r = 2 * rp / (1 + Math.cos(f)); return add(sc(e1, Math.cos(f) * r), sc(e2, Math.sin(f) * r)) };
    const N = 1700, str = cloud(view, N), del = [], jit = [], ring = [];
    for (let i = 0; i < N; i++) { del.push(clamp(gauss(R), -2.6, 2.6)); jit.push(sphere(R)); ring.push([Rb * (1.8 + 2.6 * R()), R() * 6.2832, 9 + 1.6 * R()]) }
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], hideCore: true, hideMarks: true, maxS: 2.5, amul: .5 };
      cam.target = O.slice(); glide(cam, Rb * lerp(46, 34, sm(0, 20, t)), .06);
      const sig = (t - 5) * kb, flare = sm(8.5, 10.5, t) * (t < 10.5 ? 1 : Math.pow(1 + (t - 10.5) * .5, -1.4));
      fx.bb.push(glow(O, Rb * (3 + 16 * flare), [.82, .9, 1], .25 + .75 * flare));
      fx.bb.push(hole(Rb));
      const ps = at(sig), whole = 1 - sm(4.6, 5.3, t);
      if (whole > 0) { fx.bb.push(glow(ps, Rb * 1.6, [1, .85, .6], .6 * whole)); fx.bb.push(star(ps, Rb * .5 * (1 + .6 * sm(4, 5.2, t)), [1, .92, .75])) }
      const g = 1.2 * sm(4.4, 9, t) + .25 * Math.max(0, t - 9);
      for (let i = 0; i < N; i++) {
        if (t < 4.6) { str.off(i); continue }
        let p = add(at(sig + del[i] * g), sc(jit[i], Rb * .12 * (1 + .4 * Math.abs(del[i] * g)))), c = [1, .76, .46], a = .75;
        if (del[i] < 0) {
          const [rr, a0, tf] = ring[i], k = sm(tf, tf + 2.5, t);
          if (k > 0) { const ang = a0 + (t - tf) * 2.2 * Math.pow(2.5 * Rb / rr, 1.5), q = add(sc(e1, Math.cos(ang) * rr), sc(e2, Math.sin(ang) * rr)); p = add(sc(p, 1 - k), sc(q, k)); c = mixc(c, [.78, .86, 1], k); a = .75 + .25 * k }
        } else a = .75 * (1 - sm(Rb * 20, Rb * 45, len(p)));
        str.put(i, p, c, a * (1 - sm(22, 30, t)), Rb * .3);
      }
      D.update(t, .4 + 1.6 * flare);
      draw = () => { D.draw(); str.draw({ maxS: 14 }) };
      return fx;
    };
  } else if (kind === 'swallowstar') {
    // a hole so big that a star falls in whole: it spirals down, reddens and fades at the edge, without a flash
    T = timer(24);
    const Rb = rd * .01, a0 = R() * 6.2832;
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], hideCore: true, hideMarks: true, maxS: 2.5, amul: .5 }, u = sm(0, 11.5, t);
      cam.target = O.slice(); glide(cam, Rb * lerp(34, 24, sm(0, 14, t)), .06);
      fx.bb.push({ p: O, r: Rb * 1.55, c: [1, .78, .5, .45], kind: 4 });
      fx.bb.push(glow(O, Rb * 4, [1, .6, .35], .25));
      fx.bb.push(hole(Rb));
      const at = tt => { const uu = sm(0, 11.5, tt), r = Rb * (1.02 + 15 * Math.pow(1 - uu, 1.5)), ang = a0 + tt * .5 + 7 * uu * uu; return [Math.cos(ang) * r, Math.sin(ang * .5) * r * .15, Math.sin(ang) * r] };
      const p = at(t), fade = 1 - sm(8.5, 11.8, t), col = mixc([1, .93, .8], [1, .28, .14], sm(6.5, 11, t));
      if (fade > 0) {
        for (let j = 8; j >= 1; j--) fx.bb.push(glow(at(t - j * .1), Rb * .5, col, .18 * fade * (1 - j / 9)));
        fx.bb.push(glow(p, Rb * 1.4 * fade, col, .55 * fade)); fx.bb.push({ p, r: Rb * .45 * (1 - .5 * sm(8, 11.5, t)), c: [col[0] * fade, col[1] * fade, col[2] * fade, 1], kind: 3 });
      }
      return fx;
    };
  } else if (kind === 'quasar') {
    // the black hole feeds so fast that it outshines its galaxy, firing jets far out above and below the disk
    T = timer(30);
    const J = 1600, jet = cloud(view, J), ju = [], js = [], jo = [];
    for (let i = 0; i < J; i++) { ju.push(R()); js.push(i % 2 ? 1 : -1); jo.push([gauss(R), gauss(R)]) }
    frame = now => {
      const t = Math.max(0, T(now)), f = sm(1.5, 6, t), Lj = rd * 2.8 * sm(2, 9, t), fx = { bb: [], hideCore: true, amul: 1 - .55 * f };
      cam.target = O.slice(); glide(cam, rd * lerp(1.2, 6.5, sm(2, 16, t)), .05);
      fx.bb.push(glow(O, rd * (.05 + 1.1 * f), [.86, .9, 1], .9 * f));
      fx.bb.push(glow(O, rd * (.02 + .1 * f), [1, 1, 1], .6 + .4 * f));
      if (Lj > 0) for (const sgn of [1, -1]) fx.bb.push(glow([0, sgn * Lj * 1.05, 0], rd * .35 * f, [.75, .55, 1], .35 * f));
      for (let i = 0; i < J; i++) {
        const y = ((ju[i] + t * .22) % 1) * Lj, w = rd * .015 + y * .05, knot = .6 + .4 * Math.sin(y / rd * 11 - t * 3);
        if (Lj <= 0) { jet.off(i); continue }
        jet.put(i, [jo[i][0] * w, js[i] * y, jo[i][1] * w], [.62, .78, 1], .8 * f * knot * Math.sqrt(1 - y / Math.max(Lj, 1e-9)), rd * .03);
      }
      draw = () => jet.draw({ maxS: 18 });
      return fx;
    };
  } else if (kind === 'flare') {
    // the black hole flares and its blast drives the galaxy's gas out into the dark; with no gas, few new stars
    T = timer(30);
    const N = 2600, gas = cloud(view, N), p0 = [], up = [], ts = [];
    for (let i = 0; i < N; i++) { const r = rd * (.08 - Math.log(1 - R() * .95) * .7), a = R() * 6.2832; p0.push([r * Math.cos(a), gauss(R) * rd * .04, r * Math.sin(a)]); up.push((R() < .5 ? 1 : -1) * (.3 + R())); ts.push(2.4 + r / rd * .9) }
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], hideCore: true, amul: 1 - .45 * sm(5, 16, t) };
      cam.target = O.slice(); glide(cam, rd * lerp(4.5, 6.5, sm(0, 18, t)), .05);
      fx.bb.push(glow(O, rd * (.04 + .7 * sm(2, 2.7, t)), [1, .86, .7], (1 - sm(3, 8, t)) + .15));
      fx.bb.push({ p: O, r: rd * 2.6 * sm(2.3, 13, t), c: [1, .7, .6, .35 * (1 - sm(9, 17, t))], kind: 4 });
      for (let i = 0; i < N; i++) {
        const k = sm(ts[i], ts[i] + 9, t), p = add(sc(p0[i], 1 + 2.2 * k), [0, up[i] * rd * 1.1 * k * k, 0]);
        gas.put(i, p, [1, .45, .55], (.35 + .25 * (1 - k)) * (1 - sm(14, 24, t)) + .04, rd * .06);
      }
      draw = () => gas.draw({ maxS: 20 });
      return fx;
    };
  } else if (kind === 'bhmerge') {
    // two black holes, each from a galaxy that merged, circle ever faster and closer until they become one;
    // the shudder of it runs out through space
    T = timer(30);
    const Rb = rd * .006, a0 = Rb * 10, Tm = 11, w0 = 1.1, full = w0 * Tm * 1.6;
    const phase = t => full * (1 - Math.pow(1 - Math.min(t / Tm, .9995), .625));
    const ripples = []; for (let k = 1; k < 40; k++) { const q = 1 - k * Math.PI / full; if (q <= 0) break; ripples.push(Tm * (1 - Math.pow(q, 1.6))) }
    for (let k = 0; k < 4; k++) ripples.push(Tm + k * .35);
    const RN = 260, rip = cloud(view, RN * 12);
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], hideCore: true, hideMarks: true, maxS: 2.5, amul: .5 };
      cam.target = O.slice(); glide(cam, Rb * lerp(60, 48, sm(0, 20, t)), .06);
      let slot = 0;
      for (const tk of ripples) {
        const d = t - tk; if (d <= 0 || d >= 7 || slot >= 12) continue;
        const r = Rb * (2 + 9 * d), a = (tk >= Tm ? .55 : .15 + .35 * tk / Tm) * (1 - d / 7);
        for (let i = 0; i < RN; i++) { const ang = i / RN * 6.2832; rip.put(slot * RN + i, [Math.cos(ang) * r, 0, Math.sin(ang) * r], [.7, .84, 1], a, Rb * .45) }
        slot++;
      }
      for (let i = slot * RN; i < RN * 12; i++) rip.off(i);
      draw = () => rip.draw({ maxS: 6 });
      if (t < Tm) {
        const x = Math.min(t / Tm, .9995), a = Math.max(Rb * 1.5, a0 * Math.pow(1 - x, .25)), ph = phase(t), p1 = [Math.cos(ph) * a / 2, 0, Math.sin(ph) * a / 2];
        for (const p of [p1, sc(p1, -1)]) { fx.bb.push(glow(p, Rb * 2.4, [1, .65, .4], .45)); fx.bb.push({ p, r: Rb * .8, c: [1, .7, .42, 1], kind: 2 }) }
      } else {
        const d = t - Tm;
        fx.bb.push(glow(O, Rb * (4 + 26 * sm(0, .4, d)), [.95, .96, 1], 1 - sm(.3, 3, d)));
        fx.bb.push(glow(O, Rb * 3, [1, .62, .38], .4));
        fx.bb.push(hole(Rb * 1.15));
      }
      return fx;
    };
  } else if (kind === 'merger' || kind === 'swallow') {
    // a smaller galaxy falls in, is stretched into long tails as it comes, and sinks into the bigger one; the
    // crash of gas sets off a storm of new stars
    T = timer(32);
    const major = kind === 'merger', CV = X.CV, mass = Math.max(1e8, (X.mass || 1e10) * (major ? .5 : .08));
    const fake = { shape: { kind: major ? 'spiral' : 'dwarf', seed: hash(G.id + 'visitor'), arms: 2, spin: 1, pitch: .4, bulge: .25, bar: 0, ell: .8 }, coh: [[0, mass, .01, 0, 0, 0]], gas: mass * .15, sfr: 2 };
    const g = CV.galaxyNear(fake, major ? 5200 : 3200), n = g.p.length / 3, d = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = g.p[i * 3], z = g.p[i * 3 + 2]; d[i * 3] = x * 2.6 + Math.sign(x) * g.rd * 1.4 * R(); d[i * 3 + 1] = 0; d[i * 3 + 2] = z * .3 + x * .8 }
    const vis = view.points({ p: g.p, d, c: g.c, s: g.s });
    const knots = []; for (let k = 0; k < 60; k++) { const r = rd * (.2 + 1.3 * R()), a = R() * 6.2832; knots.push([[r * Math.cos(a), gauss(R) * rd * .03, r * Math.sin(a)], 11 + 9 * R(), .7 + .6 * R()]) }
    const th0 = R() * 6.2832;
    const where = t => { const u = sm(0, 17, t), Rp = rd * (4.6 * Math.pow(1 - u, 1.1) + .05), th = th0 + 2.1 * Math.PI * Math.pow(u, .9); return [Rp * Math.cos(th), rd * 1.4 * (1 - sm(0, 14, t)), Rp * Math.sin(th)] };
    let model = null, amul = 0, Ssc = 1, Dd = 0;
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], amul: 1 }, M = X.model();
      cam.target = O.slice(); glide(cam, rd * lerp(8.5, 6, sm(0, 22, t)), .05);
      const c = where(t), xax = norm(sc(c, -1)), yax0 = [0, 1, 0], zax = norm(cross(xax, yax0)), yax = cross(zax, xax);
      Ssc = 1 - .75 * sm(14, 20, t); Dd = sm(4, 14, t); amul = 1.1 * (1 - sm(16, 22, t));
      model = new Float32Array([xax[0], xax[1], xax[2], 0, yax[0], yax[1], yax[2], 0, zax[0], zax[1], zax[2], 0, c[0], c[1], c[2], 1]);
      for (const [p, tk, sz] of knots) {
        const a = sm(tk, tk + 1, t) * (1 - sm(tk + 3, tk + 7, t)); if (a <= 0) continue;
        const q = [M[0] * p[0] + M[8] * p[2], p[1], M[2] * p[0] + M[10] * p[2]];
        fx.bb.push(glow(q, rd * .05 * sz, mixc([.62, .8, 1], [1, .55, .75], sz - .7), .8 * a));
      }
      fx.bb.push(glow(c, g.rd * .5 * Ssc, [1, .85, .65], .3 * amul));
      fx.bb.push(glow(O, rd * .3, [1, .8, .55], .35 * sm(17, 21, t) * (1 - sm(24, 30, t))));
      return fx;
    };
    draw = () => { if (amul > .002) view.drawPoints(vis, { model, k: 1, minS: 1, maxS: 14, amul, D: Dd, S: Ssc }) };
    return { frame, draw: () => draw() };
  } else if (kind === 'heart') {
    // down into the heart of the galaxy: the black hole, the disk of gas feeding it, and the stars that whip
    // round it on tight, fast orbits
    T = timer(32);
    const Rb = rd * .008, tilt = norm([.55, 1, .3]), D = diskOf(Rb, 2600, tilt), feed = clamp((G.acc || 0) * 4, .25, 1), stars = [];
    for (let k = 0; k < 10; k++) {
      const A = Rb * (9 + 16 * R()), e = .3 + .55 * R(), n = sphere(R), [b1, b2] = basis(n), w = R() * 6.2832, P = 5 * Math.pow(A / (Rb * 12), 1.5);
      stars.push({ A, e, b1, b2, w, P, ph: R() * P, c: mixc([.7, .8, 1], [1, .95, .85], R()) });
    }
    const pos = (s, t) => { const M = 2 * Math.PI * ((t + s.ph) / s.P % 1); let E = M; for (let k = 0; k < 6; k++) E = M + s.e * Math.sin(E); const x = s.A * (Math.cos(E) - s.e), y = s.A * Math.sqrt(1 - s.e * s.e) * Math.sin(E), c = Math.cos(s.w), sn = Math.sin(s.w); return add(sc(s.b1, x * c - y * sn), sc(s.b2, x * sn + y * c)) };
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], hideCore: true, hideMarks: t > 4, amul: lerp(1, .6, sm(0, 12, t)), maxS: lerp(14, 2.5, sm(3, 11, t)) };
      cam.target = O.slice(); glide(cam, Math.exp(lerp(Math.log(rd * 1.8), Math.log(Rb * 40), sm(0, 15, t))), .08);
      fx.bb.push(glow(O, Rb * 7, [1, .62, .35], .35 * feed));
      fx.bb.push({ p: O, r: Rb * 1.6, c: [1, .8, .52, .7], kind: 4 });
      fx.bb.push(hole(Rb));
      for (const s of stars) { for (let j = 3; j >= 1; j--) fx.bb.push(glow(pos(s, t - j * .12), Rb * .35, s.c, .15 * (1 - j / 4))); fx.bb.push(star(pos(s, t), Rb * .22, s.c)) }
      D.update(t, feed);
      draw = () => D.draw();
      return fx;
    };
  } else if (kind === 'sfr') {
    // new stars lighting up, all through the arms where gas is gathering
    T = timer(30);
    const dat = X.data, n = dat.p.length / 3, cand = [];
    for (let i = 0; i < n; i++) if (dat.c[i * 4 + 2] > dat.c[i * 4] + .05 || (dat.c[i * 4] > .9 && dat.c[i * 4 + 1] < .65)) cand.push(i);
    const sp = []; for (let k = 0; k < 220; k++) { const i = cand.length ? cand[Math.floor(R() * cand.length)] : Math.floor(R() * n); sp.push([i, 3.5 + 5 * R(), R() * 9]) }
    frame = now => {
      const t = Math.max(0, T(now)), fx = { bb: [], amul: 1 }, M = X.model();
      cam.target = O.slice(); glide(cam, rd * 4.2, .05);
      for (const [i, P, ph] of sp) {
        const u = (t + ph) % P, a = u < .35 ? u / .35 : Math.exp(-(u - .35) / 1.1); if (a < .02) continue;
        const p = [dat.p[i * 3], dat.p[i * 3 + 1], dat.p[i * 3 + 2]], q = [M[0] * p[0] + M[8] * p[2], p[1], M[2] * p[0] + M[10] * p[2]];
        fx.bb.push(glow(q, rd * (.04 + .1 * a), [.78, .88, 1], a)); fx.bb.push(glow(q, rd * .012, [1, 1, 1], a));
      }
      return fx;
    };
  } else return null;
  return { frame, draw: () => draw() };
}

// ======================================================================== a world
// X: { view, model(), sun() (towards the star), lookAt(local direction, distance, when), giant, kind of impactor }
function planet(kind, X) {
  if (kind !== 'impact') return null;
  const { view } = X, R = rng(hash((X.id || '') + kind)), T = timer(32), comet = X.what === 'comet', cam = view.cam;
  const lat = (R() - .5) * 1.1, lon = R() * 6.2832, local = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  let ready = false, yaw0 = 0, pitch0 = 0;
  const NE = 900, ej = cloud(view, NE), eph = [], ev = [];
  for (let i = 0; i < NE; i++) { eph.push(R() * 6.2832); ev.push(Math.pow(R(), .7)) }
  const NR = 420, ring = cloud(view, NR * 2), NDu = 900, dust = cloud(view, NDu), dTh = [], dPh = [], dH = [];
  for (let i = 0; i < NDu; i++) { dTh.push(.95 * Math.pow(R(), .6)); dPh.push(R() * 6.2832); dH.push(R()) }
  let draw = () => {};
  function frame(now) {
    // (the spot a little above and right of centre, clear of the caption in the lower left)
    if (!ready) { X.lookAt(local, 2.6, 'dusk'); yaw0 = cam.yaw - .3; pitch0 = clamp(cam.pitch - .17, -1.4, 1.4); ready = true }
    const t = Math.max(0, T(now)), M = X.model(), L = X.sun(), bb = [];
    const n = norm([M[0] * local[0] + M[4] * local[1] + M[8] * local[2], M[1] * local[0] + M[5] * local[1] + M[9] * local[2], M[2] * local[0] + M[6] * local[1] + M[10] * local[2]]), [e1, e2] = basis(n);
    // the camera: a slow push in, and a shudder at the moment of impact
    const ti = 4, tau = t - ti, shake = tau > 0 ? .012 * Math.exp(-tau * 2.2) : 0;
    cam.yaw = yaw0 + shake * Math.sin(tau * 61); cam.pitch = pitch0 + shake * Math.cos(tau * 53); glide(cam, lerp(2.6, 2.15, sm(0, 22, t)), .2);
    // the way in: from above, at a slant, from the upper left of the view
    const right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)], up = norm(cross(n, right)), inn = norm(add(sc(n, .35), add(sc(up, .42), sc(right, -.84))));
    if (tau < 0) {
      const P = add(n, sc(inn, 2.4 * (1 - Math.pow(t / ti, 1.3)))), h = len(P) - 1, ent = clamp((.4 - h) / .4, 0, 1);
      if (comet) { bb.push(glow(P, .18, [.75, .88, 1], .35)); bb.push(glow(P, .06, [.9, .96, 1], .95)); for (let k = 1; k <= 10; k++) bb.push(glow(add(P, sc(L, -k * .09)), .05 + k * .022, [.6, .8, 1], .32 * (1 - k / 11) * (1 - ent))) }
      else { bb.push(glow(P, .1, [.9, .82, .72], .25)); bb.push({ p: P, r: .035, c: [.5, .45, .4, 1], kind: 0 }) }
      if (ent > 0) { bb.push(glow(P, .04 + .12 * ent, [1, .72, .38], ent)); for (let j = 1; j <= 14; j++) bb.push(glow(add(P, sc(inn, j * .03 * (1 + 2 * ent))), (.035 + .06 * ent) * (1 - j / 16), [1, .55, .25], .7 * ent * (1 - j / 15))) }
      draw = () => {};
    } else {
      const site = sc(n, 1.01);
      bb.push(glow(site, .25 + 1.3 * sm(0, .25, tau), [1, .97, .9], 1 - sm(.1, 2, tau)));
      bb.push(glow(n, 2.6, [1, .95, .85], .45 * (1 - sm(0, .8, tau))));
      // the fireball rising, cooling from white to a dull red
      for (let j = 0; j < 6; j++) { const hgt = (.015 + .028 * j) * sm(0, 2.2, tau) + .006 * tau * j; bb.push(glow(sc(n, 1 + hgt), (.04 + .028 * j) * (.5 + .5 * sm(0, 2, tau)) * (1 - .4 * sm(4, 10, tau)), mixc(comet ? [.95, .97, 1] : [1, .86, .55], [.6, .2, .08], sm(1, 6, tau)), .85 * (1 - sm(2.5, 8, tau)))) }
      // the crater, glowing as it cools (on a giant, a dark scar in the clouds instead)
      if (X.giant) bb.push({ p: sc(n, 1.002), r: .09 * sm(0, 3, tau), c: [.05, .03, .02, .8 * sm(1, 3, tau)], kind: 5 });
      else bb.push(glow(sc(n, 1.003), .045 + .025 * sm(0, 1, tau), [1, .42, .14], .25 + .65 * (1 - sm(4, 22, tau))));
      // the blast wave racing out across the ground, and the faster pulse through the air
      const th1 = .58 * (1 - Math.exp(-tau / 2.2)), th2 = 1.4 * (1 - Math.exp(-tau / 3.4));
      for (let i = 0; i < NR; i++) {
        const ph = i / NR * 6.2832, w = 1 + .004 * Math.sin(i * 7.3);
        ring.put(i, sc(around(n, e1, e2, th1, ph), 1.004 * w), mixc([1, .92, .78], [1, .55, .3], sm(0, 6, tau)), .8 * (1 - sm(1, 9, tau)), .016);
        ring.put(NR + i, sc(around(n, e1, e2, th2, ph), 1.016), [.82, .9, 1], .25 * (1 - sm(2, 11, tau)), .012);
      }
      // rock thrown up on arcs, glowing as it falls back in fires across the land
      for (let i = 0; i < NE; i++) {
        const v = ev[i], Ti = 1.2 + 3.6 * v, u = tau / Ti;
        if (u < 1) { const p = sc(around(n, e1, e2, (.04 + .55 * v * v) * u, eph[i]), 1 + (.015 + .17 * v * v) * 4 * u * (1 - u)); ej.put(i, p, mixc([1, .86, .58], [1, .36, .12], u), 1 - .4 * u, .014) }
        else { const a = .75 * Math.exp(-(tau - Ti) / 2.4); if (a < .01 || X.giant) { ej.off(i); continue } ej.put(i, sc(around(n, e1, e2, .04 + .55 * v * v, eph[i]), 1.002), [1, .45, .15], a, .009) }
      }
      // then a pall of dust and smoke spreading out over a great part of the world
      for (let i = 0; i < NDu; i++) {
        const th = .07 + dTh[i] * Math.pow(sm(1.5, 15, tau), .7), a = .4 * sm(2, 5, tau) * (1 - .45 * sm(12, 26, tau)) * (1 - dTh[i] / 1.15);
        dust.put(i, sc(around(n, e1, e2, th, dPh[i]), 1.008 + .012 * dH[i]), X.giant ? [.12, .08, .06] : [.33, .28, .23], a, .05);
      }
      draw = () => { dust.draw({ depth: true, over: true, maxS: 40 }); ring.draw({ depth: true }); ej.draw({ depth: true }) };
    }
    view.drawBillboards(bb);
  }
  return { draw(now) { frame(now); draw() } };
}

window.Replay = { system, galaxy, planet };
})();
