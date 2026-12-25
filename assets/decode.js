/* The System in code: the decoder. Coming from a universe's code, its page opens on the very same glyphs, still
   standing where they were. They are read, row by row, and then every string flies to the galaxy that what it says
   belongs to, turning from code to starlight, as the universe appears behind them.
   Created by Ryan Yorke.

   window.__decoding is what the code page left behind: the glyphs lit on its screen, and where each belongs.
   Decode.into(where) starts the flight once the universe is ready: where(galaxy, [x, y, z]) is the place on the
   screen of a point near that galaxy, in galaxy radii (or of a point somewhere, if the galaxy isn't known). */
(function () {
'use strict';
const d = window.__decoding; if (!d || !window.Rain) return;
let over = false;
const doc = document.documentElement, style = document.createElement('style'), cv = document.createElement('canvas');
style.textContent = '#hd,#side,#sideb,#tools,#labels,#credit,#preview{transition:opacity .9s}.decoding #hd,.decoding #side,.decoding #sideb,.decoding #tools,.decoding #labels,.decoding #credit,.decoding #preview{opacity:0;pointer-events:none}#decoder{position:fixed;inset:0;width:100%;height:100%;z-index:50;pointer-events:none}';
cv.id = 'decoder'; cv.setAttribute('aria-hidden', 'true'); document.head.append(style); doc.classList.add('decoding'); document.body.prepend(cv);
const V = Rain.view(cv, { alpha: true });
if (V) Glyphs.load().then(ok => { if (ok && !over) V.ink() });
const N = d.glyph.length, out = new Float32Array(N * 7), S = d.size, A = Glyphs.ASPECT, seed = new Float32Array(N * 6);
for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
const gauss = (a, b) => Math.sqrt(-2 * Math.log(1 - a * .999)) * Math.cos(6.2832 * b);
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
const t0 = performance.now(), READ = 900; let where = null, go = 0;
function end() { if (over) return; over = true; doc.classList.remove('decoding'); cv.remove() }
function frame(now) {
  if (over) return; if (!V || V.lost || now - t0 > 20000) return end();
  if (where && !go && now - t0 > READ && window.__drawn) go = now;
  // the reading: a bright row passes down the code while the universe is made ready
  const t = go ? (now - go) / 1000 : 0, line = ((now - t0) / READ * 1.15 - .08) % 1.4 * d.rows; let n = 0;
  if (t > 1.9) doc.classList.remove('decoding');
  if (t > 3.9) return end();
  for (let i = 0; i < N; i++) {
    const x0 = d.x[i] * S * A, y0 = d.y[i] * S, r = i * 6, off = y0 / S - line, seen = go ? 0 : Math.exp(-off * off / 3);
    let x = x0, y = y0, h = S, b = d.light[i] / 255, w = Math.max(d.white[i] / 255, seen * .7), star = 0;
    if (go) {
      const u = clamp((t - .5 * d.y[i] / d.rows - .55 * seed[r]) / (1.5 + .9 * seed[r + 1])), e = ease(u);
      if (u >= 1) continue;
      if (u > 0) {
        const q = where(d.galaxies[d.of[i]], [gauss(seed[r + 2], seed[r + 3]) * .9, gauss(seed[r + 3], seed[r + 4]) * .9, gauss(seed[r + 4], seed[r + 2]) * .9], seed[r + 5]);
        if (!q) continue;
        const dx = q.x - x0, dy = q.y - y0, bend = Math.sin(Math.PI * e) * .16 * (seed[r + 5] < .5 ? -1 : 1);
        h = S * (1 - e) + 2.5 * e; x = x0 + dx * e - dy * bend + (S * A - h * A) / 2 * (1 - e); y = y0 + dy * e + dx * bend; star = smooth(.35, .9, e);
        b = (b + (1 - b) * smooth(0, .4, e)) * (1 - smooth(.9, 1, u)); w = w * (1 - u) + .5 * star * (1 - smooth(.9, 1, u));
      }
    }
    out.set([x, y, h, d.glyph[i], b, w, star], n++ * 7);
  }
  V.sprites(out.subarray(0, n * 7), n, d.glow, go ? 1 - smooth(.5, 2.1, t) : 1);
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { if (!over && V) V.resize() });
if (V) frame(t0); else end();
window.Decode = { into(f) { where = f }, stop: end };
})();
