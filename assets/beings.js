/* The System, reimagined: what a thinking species looks like, drawn from its record.
   Created by Ryan Yorke.

   A species' record keeps where it lives (the sea, the shore, the land or the air), its limbs (finned, tentacled,
   limbless, two, four, six or eight legs, or wings), what covers it (scales, a shell, smooth or leathery skin,
   plates, fur, feathers, spines, thin membranes, or a soft, clear body), how big it is and what it senses with.
   Beings.form(species, people) turns that into a body to draw, the same way every time for the same species, and
   draws it: from above (the town view) or from the side (the vistas of a One's life). Nothing here is invented
   beyond the record: the colours come from the covering, and the people wear a band of their own colour. */
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (...a) => { let h = 2166136261; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } } return h >>> 0 };
  function hsl(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return [0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))) }
  // the colours a covering comes in (hue ranges, saturation, lightness)
  const COVER = {
    'a soft, clear body': [[170, 320], .5, .7], 'scales': [[60, 200], .45, .42], 'a shell': [[18, 48], .5, .45], 'smooth skin': [[0, 360], .35, .5],
    'plates': [[20, 220], .18, .45], 'leathery skin': [[15, 60], .35, .36], 'fur': [[15, 45], .4, .38], 'feathers': [[0, 360], .55, .5],
    'spines': [[20, 60], .3, .3], 'thin membranes': [[180, 300], .3, .55],
  };
  function form(sp, P) {
    sp = sp || {}; const h = hash('species', sp.id, sp.name), r = n => ((h >>> n) & 255) / 255;
    const cover = sp.cover || 'smooth skin', c = COVER[cover] || COVER['smooth skin'];
    const hue = c[0][0] + (c[0][1] - c[0][0]) * r(0), senses = sp.senses || ['eyes'];
    const limbs = sp.limbs || 'l2', hab = sp.hab || 'land';
    return {
      limbs, hab, cover, size: sp.size != null ? sp.size : 1.85,
      scale: clamp(Math.pow(10, ((sp.size != null ? sp.size : 1.85) - 1.85) / 3), .45, 2.6),
      col: hsl(hue, c[1], c[2]), col2: hsl((hue + 20) % 360, c[1] * .9, c[2] * .62), lite: hsl(hue, c[1] * .7, Math.min(.9, c[2] + .25)),
      clear: cover === 'a soft, clear body', eyes: senses.includes('eyes') ? (r(8) < .2 ? 3 : 2) : 0, echo: senses.includes('echo-sense'), heat: senses.includes('heat sense'),
      swim: hab === 'sea', fly: hab === 'air', arms: limbs === 't' ? 6 + (r(16) < .5 ? 2 : 0) : 0, tail: r(24) < .55, crest: cover === 'feathers' || r(12) < .15,
      band: P ? hsl(P.hue, .65, .55) : [220, 190, 120], h,
      words: `${limbWords(sp)}${cover ? `, with ${cover.replace(/^a /, 'a ').replace(/^(scales|plates|fur|feathers|spines|thin membranes)$/, '$1')}` : ''}`,
    };
  }
  // ---------- one of them: what makes each being itself to its own kind. Every species knows its own by what its
  // senses are best at, so each individual is given, from its name, the marks its kind would know it by: for a
  // clear-bodied kind that speaks in light, its own pattern of light, its own rhythm of pulsing, and the shape of
  // the core seen through it; for the rest, markings on the skin, shell, scales or fur; and for every kind, its own
  // proportions and a mark or two of its own life. me: { w, h (proportions), dn (arms more or fewer), reach (arm
  // length), lights (the light pattern: [x, y, r] inside the body), beat (its rhythm), hue (a shift of colour),
  // core ([x, y, r]), marks (spots or stripes), notch (a nick in its body) }
  const mix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0 };
  function individual(F, key) {
    const h = mix(hash('one', key)), r = n => ((h >>> n) & 255) / 255, R = (n, a, b) => a + (b - a) * r(n);
    const me = { key, w: R(0, .86, 1.14), h: R(3, .88, 1.12), dn: F.arms ? Math.round(R(6, -2, 2)) : 0, reach: R(9, .85, 1.18), beat: R(12, .6, 1.8), hue: R(15, -24, 24),
      core: [R(18, -.25, .2), R(21, .4, .7), R(24, .16, .3)], notch: r(27) < .3 ? R(1, -.8, .8) : null, stripes: r(4) < .5,
      glow: [[255, 214, 120], [120, 232, 255], [255, 150, 200], [150, 255, 170], [200, 160, 255], [255, 120, 90], [255, 255, 200]][mix(hash('glow', key)) % 7] };
    // its light: three to six points in its own arrangement (a clear body's name, as others of its kind see it)
    const n = 3 + Math.floor(r(2) * 4); me.lights = [];
    for (let i = 0; i < n; i++) { const hh = mix(hash('light', key, i)), q = m => ((hh >>> m) & 255) / 255; me.lights.push([q(0) * 1.3 - .65, .25 + q(8) * .7, .05 + q(16) * .07, q(24)]) }
    me.marks = []; for (let i = 0; i < 4 + Math.floor(r(5) * 5); i++) { const hh = mix(hash('mark', key, i)), q = m => ((hh >>> m) & 255) / 255; me.marks.push([q(0) * 1.4 - .7, q(8) * .9 + .05, .04 + q(16) * .06]) }
    const shift = c => { const a = me.hue * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), l = (c[0] + c[1] + c[2]) / 3; return c.map((v, i) => clamp(l + (v - l) * cs + (i === 0 ? 1 : i === 1 ? -.5 : -.5) * (v - l) * sn * .6, 0, 255)) };
    return Object.assign({}, F, { me, col: shift(F.col), col2: shift(F.col2), lite: shift(F.lite) });
  }
  // how a kind tells its own apart, in words (for the books)
  function knowWords(F) {
    if (F.clear) return 'by the light that moves through each of their clear bodies: every one of them glows in a pattern of its own, at a rhythm of its own, and no two shine alike';
    if (F.echo) return 'by echo: each body answers a call in its own way, and they know one another in the dark by the shape of the sound that comes back';
    if (F.cover === 'feathers') return 'by the pattern of their feathers, which no two share, and by their calls';
    if (F.cover === 'scales' || F.cover === 'plates' || F.cover === 'a shell') return `by the markings on their ${F.cover.replace(/^a /, '')}, which no two share`;
    if (F.cover === 'fur') return 'by the markings in their fur, and by scent';
    return 'by their markings, and their voices, and the way each of them moves';
  }
  function limbWords(sp) {
    const l = sp.limbs; if (sp.hab === 'air') return l === 'w2' ? 'two-legged and winged' : 'winged';
    return l === 'f' ? 'finned' : l === 't' ? 'tentacled' : l === '0' ? 'limbless' : { l2: 'two-legged', l4: 'four-legged', l6: 'six-legged', l8: 'eight-legged' }[l] || 'two-legged';
  }
  const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a == null ? 1 : a})`;

  // ---------- from above (the town): at(x, y, z) -> [sx, sy] in pixels; s pixels to a metre; shade(colour, face) -> css
  // o: { x, y, z, dir (+1 east, -1 west), walk (a phase), moving, sitting, child, k (how much bigger than life to draw), possessed }
  function top(g, F, at, s, shade, o) {
    const k = F.scale * (o.child ? .66 : 1) * (o.k || 1), x = o.x, y = o.y, z = o.z || 0, d = o.dir || 1, ph = o.walk || 0, mv = o.moving ? 1 : 0;
    const P = (dx, dy, dz) => at(x + dx * d, y + dy, z + dz);
    const body = F.clear ? null : F.col, line = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1, w * s); g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke() };
    const curve = (a, c, b, w, col) => { g.strokeStyle = col; g.lineWidth = Math.max(1, w * s); g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]); g.stroke() };
    const fillE = (c, rx, ry, col, rot) => { g.fillStyle = col; g.beginPath(); g.ellipse(c[0], c[1], Math.max(.5, rx * s), Math.max(.5, ry * s), rot || 0, 0, Math.PI * 2); g.fill() };
    const bodyCol = face => F.clear ? css(F.lite, .55) : shade(F.col, face), dark = shade(F.col2, 'south');
    const eyes = (c, sp, r) => { if (!F.eyes || s * k < 3.5) return; g.fillStyle = 'rgba(10,12,16,.9)'; for (let i = 0; i < F.eyes; i++) { g.beginPath(); g.arc(c[0] + (i - (F.eyes - 1) / 2) * sp * s, c[1], Math.max(.7, r * s), 0, Math.PI * 2); g.fill() } };
    const band = (c, rx, ry) => { if (s * k < 3) return; g.strokeStyle = css(F.band, .9); g.lineWidth = Math.max(1, .07 * k * s); g.beginPath(); g.ellipse(c[0], c[1], rx * s, ry * s, 0, 0, Math.PI); g.stroke() };
    if (o.alpha != null) g.globalAlpha = o.alpha;
    if (F.limbs === 't') {
      if (F.swim) {   // a bell with trailing arms, swimming
        const c = P(0, 0, 0), n = F.arms;
        for (let i = 0; i < n; i++) { const off = (i / (n - 1) - .5) * .5 * k, w = Math.sin(ph * 2 + i) * .18 * k, b = P(-1.1 * k, off + w, -.1 * k), m = P(-.6 * k, off * .6 - w, 0); curve(P(-.25 * k, off * .4, 0), m, b, .07 * k, F.clear ? css(F.lite, .5) : dark) }
        const g2 = g.createRadialGradient(c[0] + .1 * d * k * s, c[1] - .05 * k * s, 0, c[0], c[1], .5 * k * s); g2.addColorStop(0, F.clear ? css([255, 255, 255], .55) : shade(F.lite, 'top')); g2.addColorStop(1, F.clear ? css(F.lite, .35) : bodyCol('south'));
        g.fillStyle = g2; g.beginPath(); g.ellipse(c[0] + .12 * d * k * s, c[1], .48 * k * s, .3 * k * s, 0, 0, Math.PI * 2); g.fill();
        if (F.clear && s * k > 3) fillE(P(.15 * k, 0, .05 * k), .1 * k, .08 * k, css([255, 236, 200], .7));
        if (F.clear && F.me && s * k > 4) for (const [lx, ly] of F.me.lights) fillE(P(lx * .32 * k, (ly - .6) * .32 * k, .07 * k), .035 * k, .035 * k, css(F.me.glow, .9));   // (its own light)
        eyes(P(.42 * k, -.05 * k, .05 * k), .1 * k, .035 * k);
      } else {   // a mantle carried on its arms, walking on them
        const n = F.arms, mc = P(0, 0, 1.05 * k), base = P(0, 0, 0);
        const arm = i => { const a = i / n * Math.PI * 2 + .3, sw = mv ? Math.sin(ph + i * 1.7) * .15 * k : 0, rx = Math.cos(a) * (.55 * k + sw), ry = Math.sin(a) * (.42 * k); curve(P(Math.cos(a) * .2 * k, Math.sin(a) * .15 * k, .75 * k), P(Math.cos(a) * .5 * k, Math.sin(a) * .35 * k, .45 * k), P(rx, ry, 0), .09 * k, F.clear ? css(F.lite, .55) : dark) };
        for (let i = 0; i < n; i++) if (Math.sin(i / n * Math.PI * 2 + .3) > 0) arm(i);   // the arms behind
        const g2 = g.createRadialGradient(mc[0] - .12 * k * s, mc[1] - .2 * k * s, 0, mc[0], mc[1], .55 * k * s); g2.addColorStop(0, F.clear ? css([255, 255, 255], .6) : shade(F.lite, 'top')); g2.addColorStop(1, F.clear ? css(F.lite, .4) : bodyCol('south'));
        g.fillStyle = g2; g.beginPath(); g.ellipse(mc[0], mc[1], .42 * k * s, .5 * k * s, 0, 0, Math.PI * 2); g.fill();
        if (F.clear && s * k > 3) fillE(P(0, 0, 1.15 * k), .12 * k, .12 * k, css([255, 236, 200], .65));
        if (F.clear && F.me && s * k > 4) for (const [lx, ly] of F.me.lights) fillE(P(lx * .3 * k, (ly - .6) * .3 * k, 1.2 * k), .035 * k, .035 * k, css(F.me.glow, .9));
        if (F.cover === 'a shell') { g.strokeStyle = dark; g.lineWidth = 1; for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(mc[0], mc[1] - .1 * k * s, .3 * k * s * i / 2.4, .36 * k * s * i / 2.4, 0, Math.PI, 0); g.stroke() } }
        band(P(0, 0, .8 * k), .4 * k, .14 * k);
        for (let i = 0; i < n; i++) if (Math.sin(i / n * Math.PI * 2 + .3) <= 0) arm(i);   // and in front
        eyes(P(.22 * k, -.05 * k, 1.0 * k), .11 * k, .04 * k);
        if (F.echo && s * k > 4) fillE(P(.05 * k, 0, 1.42 * k), .1 * k, .07 * k, css(F.lite, .8));
      }
    } else if (F.limbs === 'f') {   // finned: a long body, a tail, fins
      const c = P(0, 0, 0), sw = Math.sin(ph * 2) * .12 * k;
      fillE(c, .7 * k, .25 * k, bodyCol('south'));
      g.fillStyle = dark; g.beginPath(); const t0 = P(-.6 * k, 0, 0), t1 = P(-1.05 * k, -.25 * k + sw, 0), t2 = P(-1.05 * k, .25 * k + sw, 0); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); g.lineTo(t2[0], t2[1]); g.fill();
      const f0 = P(0, 0, .2 * k), f1 = P(-.25 * k, 0, .42 * k), f2 = P(-.35 * k, 0, .15 * k); g.beginPath(); g.moveTo(f0[0], f0[1]); g.lineTo(f1[0], f1[1]); g.lineTo(f2[0], f2[1]); g.fill();
      band(P(.15 * k, 0, 0), .2 * k, .22 * k); eyes(P(.5 * k, -.03 * k, .05 * k), .08 * k, .035 * k);
    } else if (F.limbs === '0') {   // limbless: a long body, the front of it raised
      const seg = 9, pts = []; for (let i = 0; i < seg; i++) { const u = i / (seg - 1), w = Math.sin(ph * 1.5 + u * 5) * .22 * k * (1 - u * .4); pts.push(P(-1.2 * k * (1 - u), w, F.swim ? 0 : u > .7 ? (u - .7) / .3 * .9 * k : 0)) }
      g.strokeStyle = bodyCol('south'); g.lineWidth = Math.max(1.5, .24 * k * s); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.stroke();
      const hd = pts[seg - 1]; fillE(hd, .17 * k, .13 * k, bodyCol('top')); eyes([hd[0] + .05 * d * k * s, hd[1] - .02 * k * s], .08 * k, .03 * k);
      if (s * k > 3) { g.strokeStyle = css(F.band, .9); g.lineWidth = Math.max(1, .06 * k * s); const b = pts[seg - 3]; g.beginPath(); g.arc(b[0], b[1], .13 * k * s, 0, Math.PI); g.stroke() }
    } else if (F.limbs === 'l4' || F.limbs === 'l6' || F.limbs === 'l8') {   // on four, six or eight legs: a body slung between them
      const n = +F.limbs[1], hz = F.limbs === 'l8' ? .55 : .7, len = F.limbs === 'l6' ? .95 : F.limbs === 'l8' ? .55 : .9;
      const legs = side => { for (let i = 0; i < n / 2; i++) { const u = n === 2 ? 0 : i / (n / 2 - 1) - .5, sw = mv ? Math.sin(ph + i * 2.1 + (side > 0 ? Math.PI : 0)) * .16 * k : 0, hip = P(u * len * k, side * .12 * k, hz * k), knee = P(u * len * k * 1.15 + sw * .5, side * (F.limbs === 'l8' ? .55 : .2) * k, (F.limbs === 'l8' ? hz + .3 : hz * .5) * k), foot = P(u * len * k * 1.2 + sw, side * (F.limbs === 'l8' ? .75 : .22) * k, 0); g.strokeStyle = dark; g.lineWidth = Math.max(1, .07 * k * s); g.lineCap = 'round'; g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(knee[0], knee[1]); g.lineTo(foot[0], foot[1]); g.stroke() } };
      legs(1);
      if (F.limbs === 'l6') { fillE(P(-.4 * k, 0, hz * k), .32 * k, .2 * k, bodyCol('south')); fillE(P(.05 * k, 0, hz * k), .2 * k, .16 * k, bodyCol('south')) }
      else fillE(P(0, 0, hz * k), len * .55 * k, .24 * k, bodyCol('south'));
      if (F.cover === 'a shell' || F.cover === 'plates') { g.strokeStyle = dark; g.lineWidth = 1; for (let i = -1; i <= 1; i++) { const a = P(i * .2 * k, -.2 * k, (hz + .18) * k), b = P(i * .2 * k, .2 * k, (hz + .18) * k); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke() } }
      if (F.cover === 'spines' && s * k > 3) for (let i = -2; i <= 2; i++) line(P(i * .15 * k, 0, (hz + .2) * k), P(i * .15 * k, 0, (hz + .42) * k), .04 * k, dark);
      band(P(.1 * k, 0, hz * k), .26 * k, .12 * k);
      const neckTop = F.limbs === 'l4' ? P(len * .6 * k, 0, (hz + .45) * k) : P((len * .55 + .15) * k, 0, (hz + .05) * k);
      if (F.limbs === 'l4') line(P(len * .4 * k, 0, hz * k), neckTop, .14 * k, bodyCol('south'));
      fillE(neckTop, .17 * k, .14 * k, bodyCol('top'));
      if (F.limbs === 'l6' && s * k > 3) { line(neckTop, P((len * .55 + .5) * k, -.15 * k, (hz + .35) * k), .03 * k, dark); line(neckTop, P((len * .55 + .5) * k, .15 * k, (hz + .35) * k), .03 * k, dark) }
      eyes([neckTop[0] + .06 * d * k * s, neckTop[1] - .03 * k * s], .08 * k, .03 * k);
      if (F.tail && F.limbs === 'l4') line(P(-len * .55 * k, 0, hz * k), P((-len * .55 - .35) * k, 0, (hz - .15 + Math.sin(ph) * .05) * k), .07 * k, bodyCol('south'));
      legs(-1);
    } else {   // two-legged (and the winged, who walk on two between flights)
      const sit = o.sitting, hip = sit ? .45 * k : .8 * k, sw = mv ? Math.sin(ph) * .25 * k : 0, f = P(0, 0, 0), hp = P(0, 0, hip);
      g.strokeStyle = dark; g.lineWidth = Math.max(1, .15 * k * s); g.lineCap = 'round'; g.beginPath();
      if (sit) { g.moveTo(hp[0], hp[1]); g.lineTo(hp[0] + .45 * k * s * d, f[1]); g.moveTo(hp[0], hp[1]); g.lineTo(hp[0] + .3 * k * s * d, f[1]) }
      else { g.moveTo(hp[0], hp[1]); g.lineTo(f[0] + sw * s, f[1]); g.moveTo(hp[0], hp[1]); g.lineTo(f[0] - sw * s, f[1]) }
      g.stroke();
      if (F.fly || F.limbs === 'w' || F.limbs === 'w2') { const w1 = P(-.25 * k, 0, hip + .55 * k), w2 = P(-.55 * k, 0, hip + .1 * k); g.fillStyle = F.cover === 'thin membranes' ? css(F.lite, .5) : dark; g.beginPath(); g.ellipse((w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2, .35 * k * s, .14 * k * s, .9 * d, 0, Math.PI * 2); g.fill() }
      if (F.tail) line(P(-.1 * k, 0, hip), P(-.45 * k, 0, hip - .35 * k), .08 * k, bodyCol('south'));
      const tp = P(0, 0, hip + .7 * k), bw = .5 * k * s, bob = mv ? Math.abs(Math.sin(ph)) * .05 * s : 0;
      g.fillStyle = bodyCol('south'); g.beginPath(); g.roundRect(tp[0] - bw / 2, tp[1] - bob, bw, hp[1] - tp[1] + .5, bw * .35); g.fill();
      if (F.cover === 'fur' && s * k > 4) { g.strokeStyle = shade(F.lite, 'south'); g.lineWidth = 1; g.setLineDash([1.5, 2]); g.strokeRect(tp[0] - bw / 2, tp[1] - bob, bw, hp[1] - tp[1]); g.setLineDash([]) }
      if ((F.cover === 'scales' || F.cover === 'plates') && s * k > 4) { g.strokeStyle = dark; g.lineWidth = 1; for (let i = 1; i < 3; i++) { const yy = tp[1] + (hp[1] - tp[1]) * i / 3; g.beginPath(); g.moveTo(tp[0] - bw / 2, yy); g.lineTo(tp[0] + bw / 2, yy); g.stroke() } }
      g.fillStyle = css(F.band, .9); g.fillRect(tp[0] - bw / 2, tp[1] + (hp[1] - tp[1]) * .55 - bob, bw, Math.max(1, .1 * k * s));
      const hd = P(0, 0, hip + .95 * k);
      fillE([hd[0], hd[1] - bob], .23 * k, .23 * k, bodyCol('top'));
      if (F.crest && s * k > 3) { g.strokeStyle = dark; g.lineWidth = Math.max(1, .05 * k * s); g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(hd[0] + i * .06 * k * s, hd[1] - bob - .18 * k * s); g.lineTo(hd[0] + i * .12 * k * s - .1 * d * k * s, hd[1] - bob - .42 * k * s) } g.stroke() }
      if (F.cover === 'spines' && s * k > 3) for (let i = 0; i < 3; i++) line(P(-.22 * k, 0, hip + (.2 + i * .2) * k), P(-.4 * k, 0, hip + (.3 + i * .2) * k), .04 * k, dark);
      eyes([hd[0] + .08 * d * k * s, hd[1] - bob - .03 * k * s], .09 * k, .035 * k);
    }
    if (o.possessed && Math.sin((o.t || 0) * .02) > .2) { const c = P(0, 0, .8 * k); g.strokeStyle = 'rgba(150,240,230,.8)'; g.lineWidth = 1; g.strokeRect(c[0] - .45 * k * s, c[1] - .9 * k * s, .9 * k * s, 1.6 * k * s) }
    g.globalAlpha = 1;
  }

  // ---------- from the side (the vistas): standing on the ground at (x, y) in pixels, h pixels tall for a body of
  // about life size (bigger and smaller species are drawn bigger and smaller), facing dir. o: { dir, t (seconds),
  // light ([r,g,b] the light on them), rim (the colour of a glow at their edge, or null), alpha, inWater (the water's
  // y: below it they are seen through the water), pose ('stand' | 'sit' | 'look up' | 'reach'), child }
  function side(g, F, x, y, h, o) {
    o = o || {}; const d = o.dir || 1, t = o.t || 0, k = h * F.scale * (o.child ? .65 : 1) / 1.7, lt = o.light || [1, 1, 1];
    const lc = (c, f) => css([Math.min(255, c[0] * lt[0] * (f || 1)), Math.min(255, c[1] * lt[1] * (f || 1)), Math.min(255, c[2] * lt[2] * (f || 1))], F.clear ? .62 : 1);
    const main = lc(F.col), dark = lc(F.col2), lite = lc(F.lite);
    g.save(); g.translate(x, y); g.scale(d, 1);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    const rim = () => { if (!o.rim) return; g.shadowColor = css(o.rim, .9); g.shadowBlur = Math.max(6, k * .25) };
    const noRim = () => { g.shadowBlur = 0 };
    const eye = (ex, ey, r) => { if (!F.eyes) return; g.fillStyle = 'rgba(8,10,14,.92)'; for (let i = 0; i < Math.min(2, F.eyes); i++) { g.beginPath(); g.arc(ex + i * r * 2.2, ey - i * r * .4, r, 0, Math.PI * 2); g.fill() } };
    const look = o.pose === 'look up' ? -.35 : 0;
    if (F.limbs === 't') {
      const me = F.me || null, wet = F.swim, top = wet ? -k * .95 : -k * 1.0, mw = k * .34 * (me ? me.w : 1), mh = k * .42 * (me ? me.h : 1), n = Math.max(3, F.arms + (me ? me.dn : 0)), my = top + mh, AR = me ? me.reach : 1;
      // arms: curling down to the ground (or trailing, in the water); one or two raised when reaching
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - .5, sw = Math.sin(t * 1.6 + i * 1.3) * k * .05, reach = o.pose === 'reach' && i === n - 1;
        g.strokeStyle = i % 2 ? dark : main; g.lineWidth = Math.max(1.5, k * .055 * (1 - Math.abs(u) * .4));
        g.beginPath(); g.moveTo(u * mw * 1.2, my - k * .05);
        if (reach) g.bezierCurveTo(mw * 1.2, my - k * .1, mw * 1.6, top, mw * 1.4 + sw, top - k * .25);
        else if (wet) g.bezierCurveTo(u * mw * 1.6 + sw, my + k * .25 * AR, u * mw * 2 - sw, my + k * .45 * AR, u * mw * 2.4 + sw * 2, my + k * .62 * AR);
        else g.bezierCurveTo(u * mw * 1.8 + sw, my + k * .2, u * mw * 3 - sw, -k * .05, u * mw * 3.6 + sw, 0);
        g.stroke();
      }
      rim();
      const gr = g.createRadialGradient(-mw * .3, top + mh * .5, 0, 0, top + mh * .9, mw * 1.6); gr.addColorStop(0, F.clear ? css([255, 255, 255], .55) : lite); gr.addColorStop(1, F.clear ? css(F.lite, .35) : main);
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, top + mh * .75, mw, mh, look * .3, 0, Math.PI * 2); g.fill(); noRim();
      if (F.clear) { const cr = me ? me.core : [-.1, .55, .22]; g.fillStyle = css([255, 236, 200], .7); g.beginPath(); g.arc(mw * cr[0], top + mh * cr[1] * (me ? 1.1 : 1), mw * cr[2], 0, Math.PI * 2); g.fill() }
      // its own light: the points it is known by, pulsing at its own rhythm (brightest when it speaks)
      if (me && F.clear) {
        // (the points joined, faintly, the way its kind would read them: a shape of light that is its name)
        const cy0 = top + mh * .75, pts = me.lights.map(([lx, ly]) => { let px = lx * 1.1, py = (ly - .6) * 1.6; const d = Math.hypot(px, py); if (d > .72) { px *= .72 / d; py *= .72 / d } return [mw * px, cy0 + mh * py] });   // (inside the body)
        g.strokeStyle = css(me.glow, .28 + .2 * Math.sin(t * me.beat * 2)); g.lineWidth = Math.max(1, k * .012); g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
        me.lights.forEach(([, , lr, ph], i) => {
          const a = .55 + .45 * Math.max(0, Math.sin(t * me.beat * 2 + ph * 6.28)), rr = Math.max(1.2, mw * lr * 1.1), [cx, cy] = pts[i];
          const gl = g.createRadialGradient(cx, cy, 0, cx, cy, rr * 3.2); gl.addColorStop(0, css(me.glow, a * .8)); gl.addColorStop(1, css(me.glow, 0)); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, rr * 3.2, 0, Math.PI * 2); g.fill();
          g.fillStyle = css([255, 255, 255], a); g.beginPath(); g.arc(cx, cy, rr * .6, 0, Math.PI * 2); g.fill();
        });
      }
      if (me && !F.clear) { g.fillStyle = dark; for (const [mx, my2, mr] of me.marks) { g.beginPath(); if (me.stripes) g.ellipse(mw * mx, top + mh * my2 * 1.4, mw * mr * 2.2, mw * mr * .7, .5, 0, Math.PI * 2); else g.arc(mw * mx, top + mh * my2 * 1.4, mw * mr * 1.4, 0, Math.PI * 2); g.fill() } }
      if (me && me.notch != null) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(mw * me.notch, top + mh * .2, Math.max(1, mw * .09), 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over' }
      if (F.cover === 'a shell') { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .012); for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(-mw * .2, top + mh * .7, mw * i / 4, mh * i / 4, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke() } }
      if (F.cover === 'scales') { g.fillStyle = dark; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-mw * .6 + (i % 3) * mw * .5, top + mh * (.4 + Math.floor(i / 3) * .35), mw * .08, 0, Math.PI); g.fill() } }
      g.strokeStyle = css(F.band, .95); g.lineWidth = Math.max(1.5, k * .03); g.beginPath(); g.ellipse(0, my - k * .07, mw * .95, mh * .18, 0, 0, Math.PI); g.stroke();
      eye(mw * .45, top + mh * (.75 + look), Math.max(1.2, k * .028));
      if (F.echo) { g.fillStyle = lite; g.beginPath(); g.ellipse(mw * .2, top + mh * .08, mw * .32, mh * .16, 0, 0, Math.PI * 2); g.fill() }
    } else if (F.limbs === 'f') {
      const L = k * 1.2, sw = Math.sin(t * 3) * k * .06; rim();
      g.fillStyle = main; g.beginPath(); g.ellipse(0, -k * .5, L * .5, k * .2, look * .4, 0, Math.PI * 2); g.fill(); noRim();
      g.fillStyle = dark; g.beginPath(); g.moveTo(-L * .45, -k * .5); g.lineTo(-L * .75, -k * .72 + sw); g.lineTo(-L * .75, -k * .28 + sw); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-L * .05, -k * .68); g.lineTo(-L * .2, -k * .9); g.lineTo(-L * .3, -k * .66); g.fill();
      g.strokeStyle = css(F.band, .95); g.lineWidth = Math.max(1.5, k * .03); g.beginPath(); g.moveTo(L * .1, -k * .69); g.lineTo(L * .1, -k * .31); g.stroke();
      eye(L * .36, -k * .55, Math.max(1.2, k * .03));
    } else if (F.limbs === '0') {
      g.strokeStyle = main; g.lineWidth = Math.max(2, k * .16); g.lineCap = 'round'; g.lineJoin = 'round'; rim();
      g.beginPath(); g.moveTo(-k * .9, 0); g.bezierCurveTo(-k * .4, -k * .05 + Math.sin(t) * k * .03, -k * .1, k * .02, k * .05, -k * .3); g.bezierCurveTo(k * .15, -k * .6, -k * .05, -k * .8, k * .12, -k * .95); g.stroke(); noRim();
      g.fillStyle = main; g.beginPath(); g.ellipse(k * .18, -k * .97, k * .12, k * .08, -.3 + look, 0, Math.PI * 2); g.fill();
      g.strokeStyle = css(F.band, .95); g.lineWidth = Math.max(1.5, k * .03); g.beginPath(); g.arc(k * .02, -k * .5, k * .09, 0, Math.PI); g.stroke();
      eye(k * .24, -k * .99, Math.max(1.2, k * .025));
    } else if (F.limbs === 'l4' || F.limbs === 'l6' || F.limbs === 'l8') {
      const n = +F.limbs[1], bz = F.limbs === 'l8' ? -k * .45 : -k * .6, L = F.limbs === 'l8' ? k * .55 : k * .95;
      g.lineCap = 'round';
      for (let i = 0; i < n / 2; i++) for (const back of [1, 0]) {
        const u = i / Math.max(1, n / 2 - 1) - .5, sw = Math.sin(t * 2 + i + back) * k * .04, hx = u * L * .7, kx = hx + (F.limbs === 'l8' ? u * k * .5 : k * .05), kz = F.limbs === 'l8' ? bz - k * .25 : bz * .5;
        g.strokeStyle = back ? dark : main; g.lineWidth = Math.max(1.5, k * .05); g.beginPath(); g.moveTo(hx, bz); g.lineTo(kx + sw, kz); g.lineTo(kx * 1.2 + sw, 0); g.stroke();
      }
      rim(); g.fillStyle = main;
      if (F.limbs === 'l6') { g.beginPath(); g.ellipse(-L * .3, bz, L * .32, k * .18, 0, 0, Math.PI * 2); g.ellipse(L * .1, bz - k * .02, L * .2, k * .15, 0, 0, Math.PI * 2); g.fill() }
      else { g.beginPath(); g.ellipse(0, bz, L * .55, k * .22, 0, 0, Math.PI * 2); g.fill() }
      noRim();
      const hx = F.limbs === 'l4' ? L * .6 : L * .38, hy = F.limbs === 'l4' ? bz - k * .45 + look * k * .3 : bz - k * .05;
      if (F.limbs === 'l4') { g.strokeStyle = main; g.lineWidth = Math.max(2, k * .12); g.beginPath(); g.moveTo(L * .35, bz); g.lineTo(hx, hy); g.stroke() }
      g.fillStyle = main; g.beginPath(); g.ellipse(hx + k * .05, hy, k * .14, k * .11, 0, 0, Math.PI * 2); g.fill();
      if (F.limbs === 'l6') { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .015); g.beginPath(); g.moveTo(hx + k * .1, hy - k * .05); g.quadraticCurveTo(hx + k * .3, hy - k * .4, hx + k * .45, hy - k * .35); g.stroke() }
      if (F.tail && F.limbs === 'l4') { g.strokeStyle = main; g.lineWidth = Math.max(1.5, k * .05); g.beginPath(); g.moveTo(-L * .5, bz); g.quadraticCurveTo(-L * .75, bz + k * .1, -L * .8, bz + k * .3 + Math.sin(t) * k * .03); g.stroke() }
      if (F.cover === 'spines') { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .02); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * L * .15, bz - k * .2); g.lineTo(i * L * .15 - k * .04, bz - k * .38); g.stroke() } }
      if (F.cover === 'a shell' || F.cover === 'plates') { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .015); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * L * .2, bz - k * .21); g.lineTo(i * L * .2 + k * .03, bz + k * .2); g.stroke() } }
      g.strokeStyle = css(F.band, .95); g.lineWidth = Math.max(1.5, k * .03); g.beginPath(); g.moveTo(L * .05, bz - k * .2); g.lineTo(L * .05, bz + k * .2); g.stroke();
      eye(hx + k * .12, hy - k * .02, Math.max(1.2, k * .025));
    } else {
      const sit = o.pose === 'sit', hipY = sit ? -k * .42 : -k * .82, wing = F.fly || F.limbs === 'w' || F.limbs === 'w2';
      g.strokeStyle = dark; g.lineWidth = Math.max(2, k * .09); g.lineCap = 'round'; g.beginPath();
      if (sit) { g.moveTo(0, hipY); g.lineTo(k * .38, hipY + k * .05); g.lineTo(k * .42, 0) } else { g.moveTo(0, hipY); g.lineTo(-k * .08, 0); g.moveTo(0, hipY); g.lineTo(k * .1, 0) }
      g.stroke();
      if (F.tail) { g.strokeStyle = main; g.lineWidth = Math.max(1.5, k * .06); g.beginPath(); g.moveTo(-k * .08, hipY); g.quadraticCurveTo(-k * .4, hipY + k * .1, -k * .5, hipY + k * .35); g.stroke() }
      rim();
      if (wing) { g.fillStyle = F.cover === 'thin membranes' ? css(F.lite, .55) : dark; g.beginPath(); g.ellipse(-k * .2, hipY - k * .45, k * .38, k * .14, -1.1, 0, Math.PI * 2); g.fill() }
      g.fillStyle = main; g.beginPath(); g.roundRect(-k * .17, hipY - k * .68, k * .34, k * .7, k * .12); g.fill(); noRim();
      g.strokeStyle = main; g.lineWidth = Math.max(1.5, k * .07); g.beginPath(); g.moveTo(k * .05, hipY - k * .58);
      if (o.pose === 'reach') g.lineTo(k * .45, hipY - k * 1.0); else if (o.pose === 'look up') g.lineTo(k * .18, hipY - k * .2); else g.lineTo(k * .12, hipY - k * .12);
      g.stroke();
      if (F.cover === 'fur') { g.strokeStyle = lite; g.lineWidth = 1; g.setLineDash([2, 3]); g.strokeRect(-k * .17, hipY - k * .68, k * .34, k * .7); g.setLineDash([]) }
      if (F.cover === 'spines') { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .02); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-k * .17, hipY - k * (.1 + i * .16)); g.lineTo(-k * .32, hipY - k * (.18 + i * .16)); g.stroke() } }
      g.fillStyle = css(F.band, .95); g.fillRect(-k * .17, hipY - k * .32, k * .34, Math.max(2, k * .05));
      const hy = hipY - k * .88; rim(); g.fillStyle = main; g.beginPath(); g.ellipse(k * .03, hy, k * .16, k * .17, look, 0, Math.PI * 2); g.fill(); noRim();
      if (F.crest) { g.strokeStyle = dark; g.lineWidth = Math.max(1, k * .025); g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(-k * .02 - i * k * .05, hy - k * .12); g.lineTo(-k * .12 - i * k * .07, hy - k * .3) } g.stroke() }
      if (F.cover === 'feathers' || F.cover === 'scales') { g.fillStyle = dark; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-k * .08 + (i % 2) * k * .14, hipY - k * (.2 + i * .1), k * .035, 0, Math.PI); g.fill() } }
      eye(k * .1, hy - k * .02 + look * k * .1, Math.max(1.2, k * .025));
      if (F.echo) { g.fillStyle = lite; g.beginPath(); g.ellipse(k * .1, hy - k * .14, k * .07, k * .05, 0, 0, Math.PI * 2); g.fill() }
    }
    g.restore();
  }
  // where a being drawn by side() has its head: how far above its feet (negative), by its body plan
  function headY(F, h, o) {
    o = o || {}; const k = h * F.scale * (o.child ? .65 : 1) / 1.7;
    const u = F.limbs === 't' ? (F.swim ? .64 : .69) : F.limbs === 'f' ? .55 : F.limbs === '0' ? .97 : F.limbs === 'l4' ? 1.05 : F.limbs === 'l6' ? .65 : F.limbs === 'l8' ? .5 : o.pose === 'sit' ? 1.3 : 1.7;
    return -u * k;
  }
  root.Beings = { form, individual, knowWords, top, side, css, hash, headY };
})(typeof window !== 'undefined' ? window : globalThis);
