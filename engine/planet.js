/* The System, reimagined: the geography of worlds.
   Authored by Ryan Yorke.

   Every rocky world has tectonic plates that drift while its geology lives. Where plates collide,
   mountains rise and trenches sink; where they pull apart, rifts open on land and ridges rise at sea.
   Its water fills the lowest ground, rain gathers into rivers that run to the sea, and ice covers what
   is cold. Nothing here is stored: a world's geography is rebuilt the same way, every time, from its
   name in the record and its age, so the engine and every viewer see the same continents.

   Directions: latitude from +90 (north) to -90, longitude from -180 to 180; a direction on the globe
   is (cos lat cos lon, sin lat, -cos lat sin lon), so longitude 0 faces +x. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'));
  else root.Planet = factory(root.Cosmos);
})(typeof self !== 'undefined' ? self : this, function (C) {
'use strict';
const clamp = C.clamp;

// ---------- noise: gradient noise from a seeded table
function Noise(seed) {
  const rng = new C.RNG(seed), perm = new Uint8Array(512), a = [];
  for (let i = 0; i < 256; i++) a.push(i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t }
  for (let i = 0; i < 512; i++) perm[i] = a[i & 255];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (t, a, b) => a + t * (b - a);
  const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v) };
  function n3(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return lerp(w, lerp(v, lerp(u, grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z)), lerp(u, grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z))),
      lerp(v, lerp(u, grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1)), lerp(u, grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1))));
  }
  function fbm(x, y, z, oct) { let s = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { s += a * n3(x * f, y * f, z * f); f *= 2.03; a *= .5 } return s }
  function ridged(x, y, z, oct) { let s = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(n3(x * f, y * f, z * f)); s += a * n * n; f *= 2.1; a *= .5 } return s }
  return { n3, fbm, ridged };
}

// ---------- a world's seed, size and shape
const seedOf = p => C.hashStr('world|' + p.id);
// radius in Earth radii
function radiusOf(p) { return p.type === 'gas' ? 9 + 2.5 * Math.min(1, p.mass / 300) : p.type === 'icegiant' ? 3.6 + p.mass / 30 : p.type === 'icy' ? 1.1 * Math.pow(p.mass, .3) : Math.pow(p.mass, .27) }
const EARTH_KM = 6371, NUDGE = 10, LAPSE = { thin: 2, thick: 6.5, crushing: 8 };   // the largest warming or cooling a map may use to match the climate's ice
// how far the plates have travelled: drift slows as a world's geology winds down
function driftOf(p, ageGyr) { let d = 0; const n = 40, h = Math.max(0, ageGyr) / n; for (let i = 0; i < n; i++) d += Math.min(1, C.volcanism(p.mass, (i + .5) * h) / 1.2 / Math.sqrt(Math.max(.01, p.mass)) * 1.2) * h; return d }
function rotate(v, k, th) {   // Rodrigues: v turned by th about the unit axis k
  const c = Math.cos(th), s = Math.sin(th), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d * (1 - c), v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d * (1 - c), v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d * (1 - c)];
}
const unit = rng => { const v = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...v) || 1; return v.map(x => x / l) };
function plates(p, ageGyr) {
  const rng = new C.RNG(seedOf(p) ^ 0x51a7e5), n = clamp(Math.round(6 + 5 * Math.sqrt(p.mass)) + rng.int(0, 4), 5, 22), cont = rng.range(.22, .42), out = [];
  const drift = driftOf(p, ageGyr);
  for (let i = 0; i < n; i++) { const c = unit(rng), axis = unit(rng), w = rng.range(.15, .6); out.push({ c0: c, axis, w, cont: false, c: rotate(c, axis, w * drift) }) }
  // continental crust on a share of the plates
  const order = out.map((_, i) => i).sort(() => rng.next() - .5); let k = 0;
  for (const i of order) { if (k / n >= cont) break; out[i].cont = true; k++ }
  return out;
}
// height of the ground (in rough units, sea level decided later) in a direction
function sampler(p, ageGyr) {
  const pl = plates(p, ageGyr), N = Noise(seedOf(p)), M = Noise(seedOf(p) ^ 0xbeef);
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  return function (x0, y0, z0) {
    // plate borders are bent by a slow, large warp, so they wander like real ones instead of running
    // along great circles
    let x = x0 + .16 * M.n3(x0 * 2.2 + 3, y0 * 2.2, z0 * 2.2) + .06 * M.n3(x0 * 6, y0 * 6 + 3, z0 * 6), y = y0 + .16 * M.n3(x0 * 2.2, y0 * 2.2 + 3, z0 * 2.2) + .06 * M.n3(x0 * 6 + 3, y0 * 6, z0 * 6), z = z0 + .16 * M.n3(x0 * 2.2, y0 * 2.2, z0 * 2.2 + 3) + .06 * M.n3(x0 * 6, y0 * 6, z0 * 6 + 3);
    const wl = Math.hypot(x, y, z) || 1; x /= wl; y /= wl; z /= wl;
    let b1 = -3, b2 = -3, i1 = 0, i2 = 0;
    for (let i = 0; i < pl.length; i++) { const c = pl[i].c, d = c[0] * x + c[1] * y + c[2] * z; if (d > b1) { b2 = b1; i2 = i1; b1 = d; i1 = i } else if (d > b2) { b2 = d; i2 = i } }
    // a wobble on the borders, so plates aren't perfect cells
    const wob = .03 * N.n3(x * 3.1 + 11, y * 3.1, z * 3.1), edge = Math.max(0, b1 - b2 + wob), P = pl[i1], Q = pl[i2];
    const base = c => c ? .45 : -.55, t = sm(edge / .12);
    let h = base(Q.cont) + (base(P.cont) - base(Q.cont)) * (.5 + .5 * t);
    // where the plates meet: are they pushing together or pulling apart?
    const near = Math.exp(-edge / .035);
    if (near > .02) {
      const v = (pp) => [pp.w * (pp.axis[1] * z - pp.axis[2] * y), pp.w * (pp.axis[2] * x - pp.axis[0] * z), pp.w * (pp.axis[0] * y - pp.axis[1] * x)];
      const v1 = v(P), v2 = v(Q); let n = [Q.c[0] - P.c[0], Q.c[1] - P.c[1], Q.c[2] - P.c[2]]; const nd = n[0] * x + n[1] * y + n[2] * z; n = [n[0] - nd * x, n[1] - nd * y, n[2] - nd * z]; const nl = Math.hypot(...n) || 1;
      const conv = clamp(((v1[0] - v2[0]) * n[0] + (v1[1] - v2[1]) * n[1] + (v1[2] - v2[2]) * n[2]) / nl / .6, -1, 1);
      const ridge = .6 + .4 * M.ridged(x * 6, y * 6, z * 6, 3);
      if (conv > 0) {
        if (P.cont && Q.cont) h += 1.15 * near * conv * ridge;          // continents collide: great ranges
        else if (P.cont) h += .8 * near * conv * ridge;                  // ocean slides under land: coastal ranges
        else if (Q.cont) h -= .6 * near * conv;                          // ...and a trench offshore
        else h += .4 * near * conv * ridge;                              // two oceans: arcs of volcanic islands
      } else h += (P.cont ? -.25 : .22) * near * -conv;                  // rifts on land, ridges at sea
    }
    // hills, basins and ranges at every scale
    const wx = x0 + .3 * M.n3(x0 * 1.6 + 7, y0 * 1.6, z0 * 1.6), wy = y0 + .3 * M.n3(x0 * 1.6, y0 * 1.6 + 7, z0 * 1.6), wz = z0 + .3 * M.n3(x0 * 1.6, y0 * 1.6, z0 * 1.6 + 7);
    h += .34 * N.fbm(wx * 2.3, wy * 2.3, wz * 2.3, 6) + .18 * N.ridged(wx * 4, wy * 4, wz * 4, 4) * t;
    return h;
  };
}
const dirOf = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)];
// the latitude and longitude of a direction (the reverse of dirOf)
const latLonOf = d => [Math.asin(clamp(d[1], -1, 1)), Math.atan2(-d[2], d[0])];

// ---------- detail finer than a world's map holds, for a close look at one part of it
// The map is drawn from the terrain at a few hundred points around the world; a close look samples the same
// terrain much more finely and adds rougher ground at each smaller scale (strongest in the mountains), as
// many scales as the look can show. Octave o has features about R/(128·2^o) across.
function detailer(p) {
  const N = Noise(seedOf(p) ^ 0x51ab);
  return function (x, y, z, octaves, rugged) {
    let s = 0, a = .011, f = 128;
    for (let o = 0; o < octaves; o++) {
      const n = N.n3(x * f + o * 7.1, y * f, z * f);
      s += a * (n * (1 - rugged) + rugged * 1.6 * (.35 - Math.abs(n)));
      a *= .55; f *= 2;
    }
    return s;
  };
}
// a terrain value as a height in km, placed exactly the way the map places its own points
function kmOf(m, h) {
  if (m.share > 0 && (m.share >= .999 || h <= m.sea)) return -(m.sea - h) / Math.max(1e-6, m.sea - m.hmin) * m.deepKm;
  const x = (h - m.sea) / m.rise; return x * x * m.peakKm;
}
// the temperature at a point, the way the map works it out (before and after its nudge)
function tempAt(m, lat, lon, km) { return C.localTemp(m.T, m.tilt, m.locked, lat, lon) - m.lapse * (Math.max(0, km) - m.ref) + m.nudge }

// ---------- a map of the world: height, sea, ice, temperature, rivers and lakes on a latitude-longitude grid
function map(p, S, ageGyr, W, H) {
  W = W || 512; H = H || 256;
  const n = W * H, h = new Float32Array(n), lat = new Float32Array(H), area = new Float32Array(H);
  const f = sampler(p, ageGyr);
  for (let j = 0; j < H; j++) { lat[j] = (90 - (j + .5) * 180 / H) * Math.PI / 180; area[j] = Math.cos(lat[j]) }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const lon = (-180 + (i + .5) * 360 / W) * Math.PI / 180, d = dirOf(lat[j], lon); h[j * W + i] = f(d[0], d[1], d[2]) }
  // the sea fills the lowest ground until it holds the world's water
  const wet = p.type === 'rock' && p.water >= .004 && !p.runaway, share = wet ? C.oceanShare(p.water) : p.type === 'icy' ? 1 : 0;
  const idx = Array.from({ length: n }, (_, k) => k).sort((a, b) => h[a] - h[b]);
  let tot = 0; for (let j = 0; j < H; j++) tot += area[j] * W;
  let acc = 0, sea = h[idx[0]] - 1e-6;
  if (share > 0) for (const k of idx) { acc += area[(k / W) | 0]; if (acc / tot >= share) { sea = h[k]; break } }
  if (share >= .999) sea = h[idx[n - 1]] + 1e-6;
  let hmax = -1e9, hmin = 1e9; for (let k = 0; k < n; k++) { if (h[k] > hmax) hmax = h[k]; if (h[k] < hmin) hmin = h[k] }
  // heights in kilometres: smaller worlds can hold up taller mountains. Most land lies low and only the
  // mountains rise high (as on Earth), and where the sea has drowned nearly everything, the islands that
  // are left are low ones rather than the full height of the world's mountains
  const peakKm = 8.8 / Math.pow(Math.max(.05, p.mass), .4), deepKm = 9 * Math.pow(Math.max(.05, p.mass), .1);
  const km = new Float32Array(n), ocean = new Uint8Array(n), rise = Math.max(1e-6, hmax - sea, .6 * (hmax - hmin));
  for (let k = 0; k < n; k++) { if (h[k] <= sea && share > 0) { ocean[k] = 1; km[k] = -(sea - h[k]) / Math.max(1e-6, sea - hmin) * deepKm } else { const x = (h[k] - sea) / rise; km[k] = x * x * peakKm } }
  // temperature, from the same formulas the engine uses. The climate's average is the average over the
  // whole surface, so ground above the world's mean height is colder than it and ground below is warmer:
  // 6.5 degrees a kilometre under air like Earth's, more under a crushing sky like Venus's, and only a
  // little under thin air like Mars's, where sunlight, not rising air, sets how warm the ground is
  const lapse = LAPSE[p.atm] || 6.5;
  const temp = new Float32Array(n), ice = new Uint8Array(n);
  let rs = 0; for (let k = 0; k < n; k++) rs += area[(k / W) | 0] * Math.max(0, km[k]); const ref = rs / tot;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, lon = (-180 + (i + .5) * 360 / W) * Math.PI / 180;
    temp[k] = C.localTemp(p.T, p.tilt, p.locked, lat[j], lon) - lapse * (Math.max(0, km[k]) - ref);
  }
  // then a small nudge, at most NUDGE degrees, so that the ice on the map covers what the climate says it does
  // (the way the sea is matched to the world's water); only snow on very tall mountains can go beyond it
  let nudge = 0;
  if (wet) {
    const want = clamp(p.ice || 0, 0, 1), order = Array.from({ length: n }, (_, k) => k).sort((a, b) => temp[a] - temp[b]);
    // the smallest nudge that does it: none at all if the map already agrees
    if (want <= .0005) nudge = Math.max(0, C.ICE_T - temp[order[0]] + .001);           // no ice: the coldest place must thaw
    else if (want >= .9995) nudge = Math.min(0, C.ICE_T - temp[order[n - 1]] - .001);   // all ice: the warmest place must freeze
    else { let acc = 0, cut = temp[order[n - 1]]; for (const k of order) { acc += area[(k / W) | 0]; if (acc / tot >= want) { cut = temp[k] + .001; break } } nudge = C.ICE_T - cut }
    nudge = clamp(nudge, -NUDGE, NUDGE);
  }
  for (let k = 0; k < n; k++) { temp[k] += nudge; ice[k] = (wet || p.type === 'icy') && temp[k] < C.ICE_T ? 1 : 0 }
  const out = { W, H, h, km, ocean, temp, ice, lat, area, sea, share, wet, peakKm, deepKm, nudge, icy: p.type === 'icy', f, hmin, rise, lapse, ref, T: p.T, tilt: p.tilt, locked: p.locked };
  if (wet && share < .999) rivers(out, p);
  stats(out, p);
  return out;
}
// neighbours on the grid: longitude wraps around, the poles don't
function neighbours(W, H, k, out) {
  const j = (k / W) | 0, i = k - j * W; let c = 0;
  for (let dj = -1; dj <= 1; dj++) { const jj = j + dj; if (jj < 0 || jj >= H) continue; for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; out[c++] = jj * W + ((i + di + W) % W) } }
  return c;
}
// rain gathers into rivers that run downhill to the sea; hollows fill into lakes
function rivers(m, p) {
  const { W, H, h, ocean, temp, area } = m, n = W * H;
  // fill the hollows from the coast inward (priority flood), so every drop can find the sea
  const fill = new Float32Array(h), done = new Uint8Array(n), heap = [], push = (k, v) => { heap.push([v, k]); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break;[heap[q], heap[i]] = [heap[i], heap[q]]; i = q } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === i) break;[heap[s], heap[i]] = [heap[i], heap[s]]; i = s } } return top };
  for (let k = 0; k < n; k++) if (ocean[k]) { done[k] = 1; push(k, h[k]) }
  const nb = new Int32Array(8), down = new Int32Array(n).fill(-1), order = [];
  while (heap.length) {
    const [v, k] = pop(); order.push(k);
    const c = neighbours(W, H, k, nb);
    for (let q = 0; q < c; q++) { const o = nb[q]; if (done[o]) continue; done[o] = 1; fill[o] = Math.max(h[o], v + 1e-5); down[o] = k; push(o, fill[o]) }
  }
  // rain: wet near the equator and in the middle latitudes, dry in the subtropics; none where it's frozen
  const flow = new Float32Array(n);
  for (let k = 0; k < n; k++) { if (ocean[k]) continue; const j = (k / W) | 0, la = Math.abs(m.lat[j]) * 180 / Math.PI; flow[k] = temp[k] > 273 ? area[j] * (p.locked ? 1 : 1 - .75 * Math.exp(-(((la - 27) / 10) ** 2))) : 0 }
  for (let q = order.length - 1; q >= 0; q--) { const k = order[q]; if (!ocean[k] && down[k] >= 0) flow[down[k]] += flow[k] }
  // the biggest flows are rivers; hollows that filled deep and drain a lot are lakes
  let land = 0, tot = 0; for (let k = 0; k < n; k++) if (!ocean[k]) { land++; tot += flow[k] }
  const mean = tot / Math.max(1, land), riverAt = mean * 60;
  const lake = new Uint8Array(n); let lakes = 0;
  for (let k = 0; k < n; k++) if (!ocean[k] && fill[k] - h[k] > .01 && flow[k] > riverAt * .5 && temp[k] > 263) { lake[k] = 1; lakes++ }
  m.down = down; m.flow = flow; m.fill = fill; m.riverAt = riverAt; m.lake = lake; m.lakes = lakes;
}
// what's worth saying about a world's map
function stats(m, p) {
  const { W, H, ocean, ice, area, km } = m, n = W * H;
  let tot = 0, sea = 0, frozen = 0, hi = -1e9, lo = 1e9;
  for (let k = 0; k < n; k++) { const a = area[(k / W) | 0]; tot += a; if (ocean[k]) sea += a; if (ice[k]) frozen += a; if (km[k] > hi) hi = km[k]; if (km[k] < lo) lo = km[k] }
  // continents and islands: connected land, the big pieces counted as continents
  const seen = new Uint8Array(n), nb = new Int32Array(8), sizes = [];
  for (let k = 0; k < n; k++) {
    if (ocean[k] || seen[k]) continue;
    let a = 0; const stack = [k]; seen[k] = 1;
    while (stack.length) { const q = stack.pop(); a += area[(q / W) | 0]; const c = neighbours(W, H, q, nb); for (let r = 0; r < c; r++) { const o = nb[r]; if (!ocean[o] && !seen[o]) { seen[o] = 1; stack.push(o) } } }
    sizes.push(a / tot);
  }
  // the longest river: from the biggest mouth, follow the biggest flow upstream
  let river = 0;
  if (m.flow) {
    let mouth = -1, best = 0; for (let k = 0; k < n; k++) if (!ocean[k] && m.down[k] >= 0 && ocean[m.down[k]] && m.flow[k] > best) { best = m.flow[k]; mouth = k }
    if (mouth >= 0 && best > m.riverAt) {
      const up = new Map(); for (let k = 0; k < n; k++) if (m.down[k] >= 0 && !ocean[k]) { const d = m.down[k]; if (!up.has(d)) up.set(d, []); up.get(d).push(k) }
      const R = radiusOf(p) * EARTH_KM; let k = mouth, steps = 0;
      while (k >= 0 && steps < n) { const ups = (up.get(k) || []).filter(u => m.flow[u] > m.riverAt); if (!ups.length) break; const nxt = ups.reduce((a, b) => m.flow[a] > m.flow[b] ? a : b); const j1 = (k / W) | 0, j2 = (nxt / W) | 0, di = Math.min(Math.abs(k % W - nxt % W), W - Math.abs(k % W - nxt % W)); river += R * Math.hypot((j1 - j2) * Math.PI / H, di * 2 * Math.PI / W * Math.cos(m.lat[j1])); k = nxt; steps++ }
    }
  }
  m.stats = { ocean: sea / tot, land: 1 - sea / tot, ice: frozen / tot, highest: hi, deepest: lo, continents: sizes.filter(s => s > .02).length, islands: sizes.filter(s => s <= .02 && s > 2e-5).length, river: Math.round(river) };
}

// ---------- colours of a lifeless world (life will add its own in the next stage)
const PALETTES = [[92, 88, 84], [150, 84, 60], [166, 140, 104], [96, 76, 60], [120, 112, 100]];
// the colours of one point of a world's surface. The same painter colours the whole map and any close look
// at one part of it, so the two always agree.
function painter(m, p, S) {
  const rng = new C.RNG(seedOf(p) ^ 0x7a11);
  const N = Noise(seedOf(p) ^ 0x2222), wetWorld = m.wet, dryRed = !wetWorld && p.type === 'rock';
  const rock = dryRed ? (rng.chance(.6) ? PALETTES[1] : PALETTES[2]) : PALETTES[rng.pick([0, 3, 4])];
  // craters: airless worlds keep every scar; thick air burns up most of what falls, and seas and weather wear the rest away
  const craters = [], solid = p.type !== 'gas' && p.type !== 'icegiant' && p.climate !== 'molten', airless = solid && p.atm === 'thin', dryAir = solid && !airless && !wetWorld && p.type === 'rock';
  if (airless || dryAir) { const c = clamp(12 + (p.hits || 0) * 3 + Math.round((S ? (S.age || 0) : 0) / 2e8), 12, 90) * (airless ? 1 : .2); for (let i = 0; i < c; i++) { const d = unit(rng), r = (Math.pow(rng.next(), 3) * .16 + .01) * (airless ? 1 : .5); craters.push([d, r, Math.cos(1.15 * r)]) } }
  // out: RGBA bytes; k: which pixel; d: the point's direction; e: height in km; t: temperature; grain (0-1):
  // how much fine texture to add for a close look (none at all on the map); eb: the height that decides where
  // beaches are (a close look passes the map's smoother height, so beaches keep to the shore)
  return function paint(out, k, d, e, t, ocean, ice, lake, grain, eb) {
    const set = (r, g, b, a) => { out[k * 4] = r; out[k * 4 + 1] = g; out[k * 4 + 2] = b; out[k * 4 + 3] = a };
    // colours follow how far up the land is between the shore and the highest peaks (most land lies low in
    // kilometres, but it still runs from beach to lowland to highland in between)
    const up = e > 0 ? Math.sqrt(e / m.peakKm) : 0;
    let tex = N.fbm(d[0] * 9, d[1] * 9, d[2] * 9, 4);
    if (grain > 0) tex += grain * (.16 * N.n3(d[0] * 160, d[1] * 160, d[2] * 160) + .08 * N.n3(d[0] * 610, d[1] * 610, d[2] * 610));
    if (p.climate === 'molten') {
      // a crust of cooling rock, with lava pooled in the lowest places and running in cracks through the crust
      const crack = Math.abs(N.n3(d[0] * 7, d[1] * 7, d[2] * 7) + .5 * N.n3(d[0] * 15, d[1] * 15, d[2] * 15)) < .05, lava = crack || up * m.peakKm < m.peakKm * .05 + tex * 1.2;
      if (lava) set(255, 120 + 60 * tex, 30, 255); else { const v = 34 + 20 * tex; set(v + 6, v, v - 2, 0) }
      return;
    }
    if (p.type === 'icy' && ice) {
      // a shell of ice, cracked by the tides of the giant it circles
      const crack = Math.abs(N.n3(d[0] * 14, d[1] * 14, d[2] * 14)) < .025;
      if (crack) set(150, 130, 115, 0); else { const v = 205 + 30 * tex; set(v - 8, v, v + 12, 0) }
      return;
    }
    if (ocean || lake) {
      if (ice) { set(222, 233, 244, 0); return }
      const dep = clamp(-e / 4, 0, 1), hot = p.climate === 'hot';
      let sh = hot ? [56, 98, 104] : [44, 118, 158], dp = hot ? [24, 52, 64] : [8, 30, 82];
      if (m.life && m.life.sea) { sh = sh.map((v, i) => v + (m.life.pig[i] - v) * .14); dp = dp.map((v, i) => v + (m.life.pig[i] - v) * .06) }
      set(sh[0] + (dp[0] - sh[0]) * dep, sh[1] + (dp[1] - sh[1]) * dep, sh[2] + (dp[2] - sh[2]) * dep, 255);
      return;
    }
    if (ice) { const v = 232 + 18 * tex; set(v, v + 4, v + 10, 0); return }
    // bare ground: rock, lighter on the heights, sand by the shore and in hot dry places
    let c = rock.slice(); const hi = clamp(up, 0, 1);
    c = c.map(v => v * (.85 + .3 * hi) + 30 * hi);
    // the beach fades into the land behind it, rather than stopping at a line
    if (wetWorld) { const ub = eb == null ? up : eb > 0 ? Math.sqrt(eb / m.peakKm) : 0, b = clamp((.18 - ub * m.peakKm) / .06, 0, 1); if (b > 0) c = [c[0] + (194 - c[0]) * b, c[1] + (178 - c[1]) * b, c[2] + (132 - c[2]) * b] }
    if (t > 300 && !wetWorld && p.type === 'rock') c = [c[0] * .5 + 105, c[1] * .5 + 80, c[2] * .5 + 48];
    if (p.climate === 'scorched') c = [168 + 20 * tex, 110 + 15 * tex, 70];
    // plants, where life has reached the land: as thick as their region's cover, thinning where it is cold,
    // hot or (away from a locked world's day side) in the dry belts either side of the tropics
    const LF = m.life;
    if (LF && wetWorld) {
      const [la, lo] = latLonOf(d), gj = clamp(Math.floor((Math.PI / 2 - la) / Math.PI * LF.RH), 0, LF.RH - 1), gi = ((Math.floor((lo + Math.PI) / (2 * Math.PI) * LF.RW) % LF.RW) + LF.RW) % LF.RW;
      const ri = LF.cells[gj * LF.RW + gi], cov = ri >= 0 && LF.kinds[ri] !== 'sea' ? LF.cover[ri] : LF.avg;
      if (cov > 0) {
        const green = t < 268 || t > 318 ? 0 : Math.exp(-.5 * Math.pow((t - 293) / 13, 2)), dry = m.locked ? 1 : 1 - .55 * Math.exp(-.5 * Math.pow((Math.abs(la) * 180 / Math.PI - 24) / 9, 2));
        const a = clamp(cov * green * dry * (1 + .35 * tex), 0, 1) * .9, tr = ri >= 0 && LF.trees[ri] ? .78 : 1;
        if (a > 0) c = [c[0] + (LF.pig[0] * tr * (1 + .3 * tex) - c[0]) * a, c[1] + (LF.pig[1] * tr * (1 + .3 * tex) - c[1]) * a, c[2] + (LF.pig[2] * tr * (1 + .3 * tex) - c[2]) * a];
      }
      // before plants, mats of cells stain the wet shores
      if (LF.mats) { const ub = eb == null ? up : eb > 0 ? Math.sqrt(eb / m.peakKm) : 0, b = clamp((.25 - ub * m.peakKm) / .1, 0, 1) * .35; if (b > 0) c = [c[0] + (LF.pig[0] - c[0]) * b, c[1] + (LF.pig[1] - c[1]) * b, c[2] + (LF.pig[2] - c[2]) * b] }
    }
    if ((wetWorld || p.type === 'icy') && t < C.ICE_T + 3) { const sn = clamp((C.ICE_T + 3 - t) / 3, 0, 1) * .8, v = 232 + 18 * tex; c = [c[0] + (v - c[0]) * sn, c[1] + (v + 4 - c[1]) * sn, c[2] + (v + 10 - c[2]) * sn] }
    let shade = 1 + .22 * tex;
    for (const [cd, r, cosR] of craters) { const dot = cd[0] * d[0] + cd[1] * d[1] + cd[2] * d[2]; if (dot < cosR) continue; const dd = Math.acos(clamp(dot, -1, 1)) / r; shade *= dd < .85 ? .82 : dd < 1 ? 1.18 : 1.06 }
    set(c[0] * shade, c[1] * shade, c[2] * shade, 0);
  };
}
function colors(m, p, S) {
  const { W, H, km, ocean, ice, temp } = m, out = new Uint8ClampedArray(W * H * 4), paint = painter(m, p, S);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, d = dirOf(m.lat[j], (-180 + (i + .5) * 360 / W) * Math.PI / 180);
    paint(out, k, d, km[k], temp[k], ocean[k], ice[k], m.lake && m.lake[k], 0);
  }
  return out;
}
// the bands and storms of a giant planet
function giantColors(p, W, H) {
  const out = new Uint8ClampedArray(W * H * 4), N = Noise(seedOf(p)), rng = new C.RNG(seedOf(p) ^ 0x31);
  const T = p.T, pal = p.type === 'icegiant' ? [[120, 192, 212], [92, 150, 200], [150, 210, 222]]
    : T > 800 ? [[110, 40, 34], [196, 92, 52], [70, 26, 26]] : T > 300 ? [[196, 152, 112], [160, 108, 78], [226, 196, 160]]
      : T > 120 ? [[218, 192, 150], [182, 140, 100], [236, 220, 194]] : [[206, 208, 212], [176, 192, 206], [226, 226, 222]];
  const k = rng.range(9, 16), storms = []; for (let i = 0; i < rng.int(1, 4); i++) storms.push([rng.range(-.6, .6), rng.range(-Math.PI, Math.PI), rng.range(.05, .14)]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lat = (90 - (j + .5) * 180 / H) * Math.PI / 180, lon = (-180 + (i + .5) * 360 / W) * Math.PI / 180, d = dirOf(lat, lon);
    const warp = .35 * N.fbm(d[0] * 3, d[1] * 6, d[2] * 3, 4), b = Math.sin(lat * k + warp * 3);
    const t1 = clamp(b * .5 + .5, 0, 1), t2 = clamp(N.fbm(d[0] * 10, d[1] * 30, d[2] * 10, 3) + .5, 0, 1);
    let c = [0, 1, 2].map(q => pal[0][q] + (pal[1][q] - pal[0][q]) * t1);
    c = c.map((v, q) => v + (pal[2][q] - v) * t2 * .35 * (p.type === 'icegiant' ? .4 : 1));
    for (const [sl, so, sr] of storms) { const dl = (lat - sl) / sr, dlon = Math.atan2(Math.sin(lon - so), Math.cos(lon - so)) / (sr * 2.2), r = dl * dl + dlon * dlon; if (r < 1) c = c.map((v, q) => v * (.7 + .3 * r) + (q === 0 ? 60 : q === 1 ? 20 : 0) * (1 - r) * (p.type === 'icegiant' ? -.5 : 1)) }
    const o = (j * W + i) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 0;
  }
  return out;
}
// clouds: how much of the sky, and where
function cloudCover(p) {
  if (p.type === 'gas' || p.type === 'icegiant' || p.atm === 'thin' || p.climate === 'molten') return 0;
  if (p.climate === 'scorched' && p.atm === 'crushing') return 1;
  if (p.climate === 'hot') return .8;
  if (p.water >= .004 && !p.runaway) return p.climate === 'ice' ? .3 : .5;
  return .08;
}
function clouds(p, W, H) {
  const cover = cloudCover(p), out = new Uint8ClampedArray(W * H * 4), N = Noise(seedOf(p) ^ 0xc10d), deck = cover >= 1, col = deck ? [236, 214, 160] : p.climate === 'hot' ? [226, 226, 222] : [255, 255, 255];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lat = (90 - (j + .5) * 180 / H) * Math.PI / 180, lon = (-180 + (i + .5) * 360 / W) * Math.PI / 180, d = dirOf(lat, lon);
    const w = N.fbm(d[0] * 2, d[1] * 4, d[2] * 2, 3), v = N.fbm(d[0] * 5 + w, d[1] * 9 + w, d[2] * 5 + w, 5) + .5 + .12 * Math.cos(lat * 6);
    const a = deck ? 230 + 25 * v : clamp((v - (1 - cover)) / .3, 0, 1) * 220;
    const o = (j * W + i) * 4; out[o] = col[0] * (deck ? .9 + .1 * v : 1); out[o + 1] = col[1] * (deck ? .9 + .1 * v : 1); out[o + 2] = col[2]; out[o + 3] = a;
  }
  return out;
}

return { Noise, seedOf, radiusOf, EARTH_KM, NUDGE, LAPSE, latLonOf, detailer, kmOf, tempAt, painter, driftOf, plates, sampler, dirOf, map, colors, giantColors, clouds, cloudCover, neighbours };
});
