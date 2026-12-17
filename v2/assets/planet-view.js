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
// a sphere of radius 1, with land raised a little (mountains are exaggerated so you can see them)
function sphere(m, NX, NY) {
  NX = NX || 256; NY = NY || 128;
  const nv = (NX + 1) * (NY + 1), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(NX * NY * 6);
  const lift = m ? .014 / Math.max(.1, m.peakKm) : 0;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const lat = Math.PI / 2 - j / NY * Math.PI, lon = -Math.PI + i / NX * 2 * Math.PI, d = P.dirOf(lat, lon), k = j * (NX + 1) + i;
    const r = 1 + (m ? Math.max(0, kmAt(m, lat, lon)) * lift : 0);
    p[k * 3] = d[0] * r; p[k * 3 + 1] = d[1] * r; p[k * 3 + 2] = d[2] * r; uv[k * 2] = i / NX; uv[k * 2 + 1] = j / NY;
  }
  // normals from the raised surface, so mountains catch the light and cast the far side into shade
  const at = (i, j) => { j = clamp(j, 0, NY); i = ((i % NX) + NX) % NX; const k = j * (NX + 1) + i; return [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]] };
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), e = at(i, j - 1);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - e[0], c[1] - e[1], c[2] - e[2]];
    let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
    const self = [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]], l = Math.hypot(x, y, z);
    if (l < 1e-9 || j === 0 || j === NY) { const s = Math.hypot(...self) || 1; x = self[0] / s; y = self[1] / s; z = self[2] / s }
    else { x /= l; y /= l; z /= l; if (x * self[0] + y * self[1] + z * self[2] < 0) { x = -x; y = -y; z = -z } }
    n[k * 3] = x; n[k * 3 + 1] = y; n[k * 3 + 2] = z;
  }
  let q = 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6 }
  return { p, n, uv, idx };
}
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
  return { W, H, km, temp, ocean, ice, lat, lake, flow, riverAt: m.riverAt, peakKm: m.peakKm, deepKm: m.deepKm, wet: m.wet, share: m.share, icy: m.icy };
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
window.PlanetView = { sphere, surface, globeTexture, fine, mapCanvas, rings, stars, kmAt };
})();
