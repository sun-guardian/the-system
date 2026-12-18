/* Building a world's globe: a sphere with its mountains raised, its surface painted from its map
   (with rivers and lakes), its clouds, a giant's bands and rings, and the stars behind it.
   Authored by Ryan Yorke. */
(function () {
'use strict';
const C = window.Cosmos, P = window.Planet, clamp = C.clamp;

// height of the ground at a latitude and longitude (radians), read from the map
function kmAt(m, lat, lon) {
  const x = ((lon + Math.PI) / (2 * Math.PI)) * m.W - .5, y = clamp((Math.PI / 2 - lat) / Math.PI * m.H - .5, 0, m.H - 1);
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, y1 = Math.min(m.H - 1, y0 + 1);
  const at = (i, j) => m.km[j * m.W + ((i % m.W) + m.W) % m.W];
  return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y1) * (1 - tx) + at(x0 + 1, y1) * tx) * ty;
}
// how far the ground is raised, per km of height (as a share of the radius): mountains are drawn twice as
// tall as they really are, and never more than 0.4% of the radius, so they read without standing out as
// spikes. Light and shade are worked out as if they were SHADE times taller still, so ranges show clearly.
const SHADE = 2.5;
function liftOf(m, p) { return m ? Math.min(2 / (P.radiusOf(p) * P.EARTH_KM), .004 / Math.max(.1, m.peakKm)) : 0 }
// normals for a grid of points (rows of NX+1), from raised positions q, pointing outward
function normalsOf(q, n, NX, NY, wrap) {
  const at = (i, j) => { j = clamp(j, 0, NY); i = wrap ? ((i % NX) + NX) % NX : clamp(i, 0, NX); const k = j * (NX + 1) + i; return [q[k * 3], q[k * 3 + 1], q[k * 3 + 2]] };
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), e = at(i, j - 1);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - e[0], c[1] - e[1], c[2] - e[2]];
    let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
    const self = [q[k * 3], q[k * 3 + 1], q[k * 3 + 2]], l = Math.hypot(x, y, z);
    if (l < 1e-12 || (wrap && (j === 0 || j === NY))) { const s = Math.hypot(...self) || 1; x = self[0] / s; y = self[1] / s; z = self[2] / s }
    else { x /= l; y /= l; z /= l; if (x * self[0] + y * self[1] + z * self[2] < 0) { x = -x; y = -y; z = -z } }
    n[k * 3] = x; n[k * 3 + 1] = y; n[k * 3 + 2] = z;
  }
}
// a sphere of radius 1, with land raised a little
function sphere(m, NX, NY, pl) {
  NX = NX || 256; NY = NY || 128;
  const nv = (NX + 1) * (NY + 1), p = new Float32Array(nv * 3), q = new Float32Array(nv * 3), n = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(NX * NY * 6);
  const lift = m ? liftOf(m, pl) : 0;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const lat = Math.PI / 2 - j / NY * Math.PI, lon = -Math.PI + i / NX * 2 * Math.PI, d = P.dirOf(lat, lon), k = j * (NX + 1) + i;
    const up = m ? Math.max(0, kmAt(m, lat, lon)) * lift : 0, r = 1 + up, rs = 1 + up * SHADE;
    p[k * 3] = d[0] * r; p[k * 3 + 1] = d[1] * r; p[k * 3 + 2] = d[2] * r; uv[k * 2] = i / NX; uv[k * 2 + 1] = j / NY;
    q[k * 3] = d[0] * rs; q[k * 3 + 1] = d[1] * rs; q[k * 3 + 2] = d[2] * rs;
  }
  // normals from the raised surface, so mountains catch the light and cast the far side into shade
  normalsOf(q, n, NX, NY, true);
  gridIndex(idx, NX, NY);
  return { p, n, uv, idx };
}
function gridIndex(idx, NX, NY) { let q = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6 } }
// a finer map for painting: heights and temperatures blended between the map's points, so coasts and
// the edges of ice come out as smooth curves instead of steps
function fine(m, f) {
  const W = m.W * f, H = m.H * f, n = W * H, km = new Float32Array(n), temp = new Float32Array(n), ocean = new Uint8Array(n), ice = new Uint8Array(n), lat = new Float32Array(H), lake = new Uint8Array(n), flow = m.flow ? new Float32Array(n) : null;
  const sea = m.share > 0;
  for (let j = 0; j < H; j++) lat[j] = (90 - (j + .5) * 180 / H) * Math.PI / 180;
  for (let j = 0; j < H; j++) {
    const y = clamp((j + .5) / f - .5, 0, m.H - 1), y0 = Math.floor(y), y1 = Math.min(m.H - 1, y0 + 1), ty = y - y0;
    for (let i = 0; i < W; i++) {
      const x = (i + .5) / f - .5, x0 = Math.floor(x), tx = x - x0, a = ((x0 % m.W) + m.W) % m.W, b = (a + 1) % m.W, k = j * W + i;
      const bl = arr => (arr[y0 * m.W + a] * (1 - tx) + arr[y0 * m.W + b] * tx) * (1 - ty) + (arr[y1 * m.W + a] * (1 - tx) + arr[y1 * m.W + b] * tx) * ty;
      km[k] = bl(m.km); temp[k] = bl(m.temp);
      ocean[k] = sea && (m.share >= .999 || km[k] < 0) ? 1 : 0;
      ice[k] = (m.wet || p_icy(m)) && temp[k] < C.ICE_T ? 1 : 0;
      const near = Math.min(m.H - 1, Math.round(y)) * m.W + ((Math.round(x) % m.W) + m.W) % m.W;
      if (m.lake && m.lake[near] && !ocean[k]) lake[k] = 1;
      if (flow) flow[k] = m.flow[near];
    }
  }
  return { W, H, km, temp, ocean, ice, lat, lake, flow, riverAt: m.riverAt, peakKm: m.peakKm, deepKm: m.deepKm, wet: m.wet, share: m.share, icy: m.icy, life: m.life, civ: m.civ, locked: m.locked };
}
const p_icy = m => !!m.icy;
// the surface, painted from the map, with rivers and lakes drawn in (water catches the light)
function surface(m, p, S, f) {
  if (f && f > 1) { m = fine(m, f); m.icy = p.type === 'icy' }
  const rgba = P.colors(m, p, S);
  if (m.flow) for (let k = 0; k < m.W * m.H; k++) {
    if (m.ocean[k]) continue;
    const river = m.flow[k] > m.riverAt && m.temp[k] > 273, lake = m.lake[k];
    if (river || lake) { const w = lake ? 1 : clamp(Math.log(m.flow[k] / m.riverAt) / 3 + .45, .45, 1); rgba[k * 4] = rgba[k * 4] * (1 - w) + 34 * w; rgba[k * 4 + 1] = rgba[k * 4 + 1] * (1 - w) + 96 * w; rgba[k * 4 + 2] = rgba[k * 4 + 2] * (1 - w) + 150 * w; rgba[k * 4 + 3] = 255 }
  }
  return { rgba, W: m.W, H: m.H };
}
// the globe's texture for a rocky world: colours of the land (and of sea ice), with the height of the
// ground in alpha, so the shader can draw the coast smoothly and colour the sea by its depth. Open water
// is painted as sand, so the shore blends into beaches.
function globeTexture(m, p, S, f) {
  const fm = f > 1 ? fine(m, f) : m; if (f > 1) fm.icy = p.type === 'icy';
  const { rgba } = surface(m, p, S, f), n = fm.W * fm.H, lakeAt = fm.lake;
  for (let k = 0; k < n; k++) {
    const km = fm.km[k], water = fm.ocean[k] || (lakeAt && lakeAt[k]);
    let a;
    if (water && !fm.ice[k]) { a = lakeAt && lakeAt[k] && !fm.ocean[k] ? 124 : 127 - 127 * Math.sqrt(clamp(-km / Math.max(.1, fm.deepKm), 0, 1)); if (fm.ocean[k]) { rgba[k * 4] = 194; rgba[k * 4 + 1] = 178; rgba[k * 4 + 2] = 132 } }
    else a = 129 + 126 * Math.sqrt(clamp(km / Math.max(.1, fm.peakKm), 0, 1));
    rgba[k * 4 + 3] = a;
  }
  return { rgba, W: fm.W, H: fm.H };
}
// a flat map to show beside the globe (every pixel opaque)
function mapCanvas(rgba, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), img = x.createImageData(W, H);
  img.data.set(rgba); for (let k = 3; k < img.data.length; k += 4) img.data[k] = 255; x.putImageData(img, 0, 0); return c;
}
// a giant's rings, in the planet's own frame (radius 1 = the planet)
function rings(p, n) {
  const rng = new C.RNG(P.seedOf(p) ^ 0x2121), pp = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n);
  const r0 = 1.35, r1 = 1.6 + 1.1 * (p.rings || .5), gaps = [rng.range(.3, .7), rng.range(.75, .9)];
  for (let i = 0; i < n; i++) {
    let f; do { f = rng.next() } while (gaps.some(g => Math.abs(f - g) < .025));
    const r = r0 + (r1 - r0) * f, a = rng.next() * 6.2832, b = .7 + .3 * Math.sin(f * 40);
    pp.set([r * Math.cos(a), rng.gauss() * .004, r * Math.sin(a)], i * 3); c.set([.86 * b, .8 * b, .7 * b, .55], i * 4); s[i] = .018 + .012 * rng.next();
  }
  return { p: pp, c, s };
}
// distant stars behind the world
function stars(n, seed) {
  const rng = new C.RNG(seed), p = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...v) || 1, col = C.starRGB(rng.range(3000, 12000)); p.set(v.map(x => x / l * 300), i * 3); c.set([col[0], col[1], col[2], .35 + .65 * Math.pow(rng.next(), 3)], i * 4); s[i] = 1 + rng.next() * 1.4 }
  return { p, c, s };
}
// ---------- a close look: a finely drawn patch of a world around the point you are looking at
// The patch is a square on the plane that touches the world at direction c, reaching tan(half) to each side,
// drawn as size×size pixels on verts×verts points. In its middle the ground is sampled straight from the
// terrain, with as much finer detail as the patch can show; towards its edges it blends back into exactly
// what the globe shows, so the two meet without a seam. It is built a slice at a time (step), so the page
// keeps moving while it is made.
const RIVER = [34, 96, 150];
// the band around a close look's edge where it fades into the globe (as a share of its half-width)
const EDGE = .15;
function bil(m, arr, lat, lon) {
  const x = ((lon + Math.PI) / (2 * Math.PI)) * m.W - .5, y = clamp((Math.PI / 2 - lat) / Math.PI * m.H - .5, 0, m.H - 1);
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, y1 = Math.min(m.H - 1, y0 + 1);
  const a = ((x0 % m.W) + m.W) % m.W, b = (a + 1) % m.W;
  return (arr[y0 * m.W + a] * (1 - tx) + arr[y0 * m.W + b] * tx) * (1 - ty) + (arr[y1 * m.W + a] * (1 - tx) + arr[y1 * m.W + b] * tx) * ty;
}
function closeLook(m, pl, S, base, c, half, size, verts) {
  const mode = pl.climate === 'molten' ? 1 : 0, paint = P.painter(m, pl, S), detail = P.detailer(pl);
  const ref = Math.abs(c[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
  let e1 = [ref[1] * c[2] - ref[2] * c[1], ref[2] * c[0] - ref[0] * c[2], ref[0] * c[1] - ref[1] * c[0]]; const l1 = Math.hypot(...e1); e1 = e1.map(v => v / l1);
  const e2 = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]];
  const tanH = Math.tan(half), Rkm = P.radiusOf(pl) * P.EARTH_KM, kmPx = 2 * half * Rkm / size;
  paint.kmPx = kmPx;
  // as many finer scales as the patch can show smoothly (each about 6 pixels or more across)
  const octaves = clamp(Math.floor(Math.log2(Rkm / (768 * kmPx))) + 1, 0, 6);
  const dirAt = (u, v) => { const x = c[0] + tanH * (u * e1[0] + v * e2[0]), y = c[1] + tanH * (u * e1[1] + v * e2[1]), z = c[2] + tanH * (u * e1[2] + v * e2[2]), l = Math.hypot(x, y, z); return [x / l, y / l, z / l] };
  // how much of the close look shows: none at the patch's edge (there it is exactly the globe), all of it well inside
  const weight = (u, v) => { const t = clamp((1 - Math.max(Math.abs(u), Math.abs(v))) / EDGE, 0, 1); return t * t * (3 - 2 * t) };
  // the ground at a point, sampled straight from the terrain with finer detail (faded by w)
  const exact = (d, lat, lon, w, ckm) => { const h = m.f(d[0], d[1], d[2]) + (octaves && w > 0 ? w * detail(d[0], d[1], d[2], octaves, clamp(ckm / m.peakKm * 4, 0, 1)) : 0); const km = P.kmOf(m, h); return [km, P.tempAt(m, lat, lon, km), h] };
  // the globe's own texture at a point, filtered the way the screen filters it
  const baseAt = (lat, lon, out) => {
    const x = ((lon + Math.PI) / (2 * Math.PI)) * base.W - .5, y = clamp((Math.PI / 2 - lat) / Math.PI * base.H - .5, 0, base.H - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, y1 = Math.min(base.H - 1, y0 + 1), a = ((x0 % base.W) + base.W) % base.W, b = (a + 1) % base.W, B = base.rgba;
    for (let ch = 0; ch < 4; ch++) out[ch] = (B[(y0 * base.W + a) * 4 + ch] * (1 - tx) + B[(y0 * base.W + b) * 4 + ch] * tx) * (1 - ty) + (B[(y1 * base.W + a) * 4 + ch] * (1 - tx) + B[(y1 * base.W + b) * 4 + ch] * tx) * ty;
  };
  const n = size * size, rgba = new Uint8ClampedArray(n * 4), nmapA = new Uint8ClampedArray(n * 4), kmA = new Float32Array(n), wA = new Float32Array(n), flags = new Uint8Array(n), baseA = new Uint8ClampedArray(n * 4);
  // where a world has minds: the lights of its towns, and the globe's own, to blend into at the edge
  const BE = base.rgba && base.rgba.emis, emA = BE ? new Uint8ClampedArray(n * 4) : null, baseE = BE ? new Uint8ClampedArray(n * 4) : null, etmp = [0, 0, 0, 0];
  const baseEmAt = (lat, lon, out) => {
    const x = ((lon + Math.PI) / (2 * Math.PI)) * base.W - .5, y = clamp((Math.PI / 2 - lat) / Math.PI * base.H - .5, 0, base.H - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, y1 = Math.min(base.H - 1, y0 + 1), a = ((x0 % base.W) + base.W) % base.W, b = (a + 1) % base.W;
    for (let ch = 0; ch < 4; ch++) out[ch] = (BE[(y0 * base.W + a) * 4 + ch] * (1 - tx) + BE[(y0 * base.W + b) * 4 + ch] * tx) * (1 - ty) + (BE[(y1 * base.W + a) * 4 + ch] * (1 - tx) + BE[(y1 * base.W + b) * 4 + ch] * tx) * ty;
  };
  const nv = verts * verts, pos = new Float32Array(nv * 3), q = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array((verts - 1) * (verts - 1) * 6);
  const lift = liftOf(m, pl), OCEAN = 1, LAKE = 2, ICE = 4, LAND = 8, WARM = 16, tmp = [0, 0, 0, 0];
  let row = 0, vrow = 0, nrow = 0, crow = 0, rk = 0, phase = 0, done = null, cov = null;
  // rivers, drawn as winding lines along the paths the map's water takes, sized to the patch's pixels
  // (the map's cells from k0 up to k1, so the work can be spread over several frames)
  function riverLines(cov, k0, k1) {
    if (!m.flow || mode === 1) return;
    const W = m.W, Hm = m.H, flow = m.flow, down = m.down;
    if (!m.upMain) { m.upMain = new Int32Array(W * Hm).fill(-1); for (let k = 0; k < W * Hm; k++) { const o = down[k]; if (o >= 0 && (m.upMain[o] < 0 || flow[k] > flow[m.upMain[o]])) m.upMain[o] = k } }
    const centre = k => { const j = (k / W) | 0, i = k % W; return P.dirOf(m.lat[j], (-180 + (i + .5) * 360 / W) * Math.PI / 180) };
    const toUV = d => { const dc = d[0] * c[0] + d[1] * c[1] + d[2] * c[2]; if (dc <= .05) return null; return [(d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2]) / dc / tanH, (d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2]) / dc / tanH] };
    const reach = Math.cos(Math.min(1.4, half * 1.6 + 2 * Math.PI / W)), wig = P.Noise(P.seedOf(pl) ^ 0x6e3d), cellUV = (2 * Math.PI / W) / tanH;
    for (let k = k0; k < Math.min(k1, W * Hm); k++) {
      if (m.ocean[k] || flow[k] <= m.riverAt || m.temp[k] <= 273 || down[k] < 0) continue;
      const a = centre(k); if (a[0] * c[0] + a[1] * c[1] + a[2] * c[2] < reach) continue;
      const b = centre(down[k]), up = m.upMain[k] >= 0 ? centre(m.upMain[k]) : a, dn = down[down[k]] >= 0 ? centre(down[down[k]]) : b;
      const P1 = toUV(a), P2 = toUV(b); if (!P1 || !P2) continue;
      const p0 = toUV(up) || P1, p3 = toUV(dn) || P2;
      const wkm = clamp(.8 + 1.4 * Math.log(flow[k] / m.riverAt), .8, 6), wpx = Math.max(1.15, wkm / kmPx);
      const dx = P2[0] - P1[0], dy = P2[1] - P1[1], dl = Math.hypot(dx, dy) || 1;
      let prev = null;
      for (let s2 = 0; s2 <= 10; s2++) {
        // a smooth curve through the cell centres (Catmull-Rom), with a gentle meander
        const t = s2 / 10, t2 = t * t, t3 = t2 * t;
        const cr = i => .5 * (2 * P1[i] + (-p0[i] + P2[i]) * t + (2 * p0[i] - 5 * P1[i] + 4 * P2[i] - p3[i]) * t2 + (-p0[i] + 3 * P1[i] - 3 * P2[i] + p3[i]) * t3);
        const mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t, mz = a[2] + (b[2] - a[2]) * t, wob = wig.n3(mx * 300, my * 300, mz * 300) * .22 * cellUV * Math.sin(Math.PI * t);
        const x = cr(0) - dy / dl * wob, y = cr(1) + dx / dl * wob, cur = [(x + 1) / 2 * size - .5, (y + 1) / 2 * size - .5];
        if (prev) stamp(cov, prev, cur, wpx);
        prev = cur;
      }
    }
  }
  function stamp(cov, A, B, wpx) {
    const r = wpx / 2 + .75, x0 = Math.max(0, Math.floor(Math.min(A[0], B[0]) - r)), x1 = Math.min(size - 1, Math.ceil(Math.max(A[0], B[0]) + r)), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1]) - r)), y1 = Math.min(size - 1, Math.ceil(Math.max(A[1], B[1]) + r));
    const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1e-9;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / L2, 0, 1), d = Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy), v = clamp(wpx / 2 + .5 - d, 0, 1);
      const k = y * size + x; if (v > cov[k]) cov[k] = v;
    }
  }
  return {
    c, half, e1, e2, tanH, size, verts, octaves,
    // do up to `ms` milliseconds of work; true once the patch is ready (then see .result)
    step(ms) {
      const t0 = performance.now();
      while (!done && performance.now() - t0 < ms) {
        if (phase === 0) {
          // one row of pixels: the globe's own colours, and the finer drawing that replaces them inside
          const v = (row + .5) / size * 2 - 1;
          for (let i = 0; i < size; i++) {
            const u = (i + .5) / size * 2 - 1, k = row * size + i, d = dirAt(u, v), w = weight(u, v), [lat, lon] = P.latLonOf(d);
            baseAt(lat, lon, tmp); baseA.set(tmp, k * 4); wA[k] = w;
            if (BE) { baseEmAt(lat, lon, etmp); baseE.set(etmp, k * 4) }
            if (w <= 0) continue;
            const ckm = bil(m, m.km, lat, lon), [km, t, h] = exact(d, lat, lon, w, ckm);
            // a lake fills the hollows of the finer ground up to its water level, so it takes the shape of its basin
            const ocean = m.share > 0 && (m.share >= .999 || km < 0), ice = (m.wet || m.icy) && t < C.ICE_T;
            const lake = !ocean && !!m.lake && t > 263 && bil(m, m.lake, lat, lon) > .12 && h < bil(m, m.fill, lat, lon) - .002;
            paint(rgba, k, d, km, t, ocean, ice, lake, w, ckm, emA);
            kmA[k] = km; flags[k] = (ocean ? OCEAN : 0) | (lake ? LAKE : 0) | (ice ? ICE : 0) | (!ocean && !lake ? LAND : 0) | (t > 273 ? WARM : 0);
          }
          if (++row >= size) phase = 1;
        } else if (phase === 1) {
          // rivers, as lines, a stretch of the map at a time
          if (!cov) cov = new Float32Array(n);
          riverLines(cov, rk, rk + 8192); rk += 8192;
          if (rk >= m.W * m.H) phase = 4;
        } else if (phase === 4) {
          // one row: rivers painted in, the height of the ground in alpha (as the globe's texture keeps it), then
          // the blend into the globe's own colours toward the edge
          for (let k = crow * size; k < (crow + 1) * size; k++) {
            const w = wA[k], o = k * 4;
            if (w > 0) {
              const f = flags[k], rv = (f & LAND) && (f & WARM) ? cov[k] : 0;
              if (rv > 0) for (let ch = 0; ch < 3; ch++) rgba[o + ch] = rgba[o + ch] * (1 - rv) + RIVER[ch] * rv;
              if (mode === 0) {
                // exactly as the globe's texture does it: open water keeps its depth (and sand beneath, for the shore)
                const km = kmA[k];
                if ((f & (OCEAN | LAKE)) && !(f & ICE)) { rgba[o + 3] = (f & LAKE) && !(f & OCEAN) ? 124 : 127 - 127 * Math.sqrt(clamp(-km / Math.max(.1, m.deepKm), 0, 1)); if (f & OCEAN) { rgba[o] = 194; rgba[o + 1] = 178; rgba[o + 2] = 132 } }
                else rgba[o + 3] = 129 + 126 * Math.sqrt(clamp(km / Math.max(.1, m.peakKm), 0, 1));
              }
            }
            for (let ch = 0; ch < 4; ch++) rgba[o + ch] = baseA[o + ch] + (rgba[o + ch] - baseA[o + ch]) * w;
            if (emA) for (let ch = 0; ch < 4; ch++) emA[o + ch] = baseE[o + ch] + (emA[o + ch] - baseE[o + ch]) * w;
          }
          if (++crow >= size) phase = 3;
        } else if (phase === 3) {
          // the slope of the ground at every pixel, from the finer heights (raised for light and shade, as the
          // globe's are), for lighting finer than the mesh
          const lf = lift * SHADE, at = (i, j) => { i = clamp(i, 0, size - 1); j = clamp(j, 0, size - 1); const d = dirAt((i + .5) / size * 2 - 1, (j + .5) / size * 2 - 1), r = 1 + Math.max(0, kmA[j * size + i]) * lf; return [d[0] * r, d[1] * r, d[2] * r] };
          const j = nrow;
          for (let i = 0; i < size; i++) {
            const k = j * size + i, o = k * 4; if (wA[k] <= 0) { nmapA[o + 3] = 0; continue }
            const a = at(i + 1, j), b = at(i - 1, j), cc = at(i, j + 1), e = at(i, j - 1), self = at(i, j);
            const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = cc[0] - e[0], vy = cc[1] - e[1], vz = cc[2] - e[2];
            let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
            if (x * self[0] + y * self[1] + z * self[2] < 0) { x = -x; y = -y; z = -z }
            nmapA[o] = (x * .5 + .5) * 255; nmapA[o + 1] = (y * .5 + .5) * 255; nmapA[o + 2] = (z * .5 + .5) * 255; nmapA[o + 3] = wA[k] * 255;
          }
          if (++nrow >= size) phase = 2;
        } else if (phase === 2) {
          // one row of the mesh: the same ground, raised as the globe raises it (and at the edge, exactly as it does)
          const v = vrow / (verts - 1) * 2 - 1;
          for (let i = 0; i < verts; i++) {
            const u = i / (verts - 1) * 2 - 1, d = dirAt(u, v), w = weight(u, v), [lat, lon] = P.latLonOf(d), ckm = kmAt(m, lat, lon);
            const km = w > 0 ? ckm + w * (exact(d, lat, lon, w, ckm)[0] - ckm) : ckm, k = vrow * verts + i, up = Math.max(0, km) * lift, r = 1 + up, rs = 1 + up * SHADE;
            pos[k * 3] = d[0] * r; pos[k * 3 + 1] = d[1] * r; pos[k * 3 + 2] = d[2] * r; q[k * 3] = d[0] * rs; q[k * 3 + 1] = d[1] * rs; q[k * 3 + 2] = d[2] * rs;
            uv[k * 2] = (u + 1) / 2; uv[k * 2 + 1] = (v + 1) / 2;
          }
          if (++vrow >= verts) { normalsOf(q, nrm, verts - 1, verts - 1, false); gridIndex(idx, verts - 1, verts - 1); done = { mesh: { p: pos, n: nrm, uv, idx }, rgba, nmap: nmapA, emis: emA, W: size, H: size, mode } }
        }
      }
      return !!done;
    },
    get result() { return done },
  };
}
window.PlanetView = { sphere, surface, globeTexture, fine, mapCanvas, rings, stars, kmAt, liftOf, closeLook, SHADE, EDGE };
})();
