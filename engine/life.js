/* The System, reimagined: life.
   Created by Ryan Yorke.

   Life starts on its own wherever there is liquid water, the right elements and energy, and builds up in
   stages: simple cells, then cells that live on starlight, oxygen in the air, complex cells, many-celled
   life and life on land. Each stage takes its own uncertain time, and none is certain to come.

   Living things are tracked as species, each with a body plan (size, limbs, covering, senses, what it eats
   and where it lives), spread over its world's regions: the continents, island groups and seas worked out
   from the world's own geography. Each region's food is shared among the species that live there, by how
   well each fits the place. Species split, often when drifting continents part them, and die out:
   outcompeted, starved when the climate turns, or swept away by impacts, freezing, boiling seas, the blast
   of a nearby supernova or the death of their star. Life changes its world too: early life warms it with
   its gases, and the oxygen of later life destroys them and cools it.

   A brain grows only where a way of life rewards thinking: living together, using limbs as hands, hunting
   or foraging, on land. When a species becomes able to think about its own thoughts, the clock slows to
   the pace of minds.

   The engine plugs into the cosmos engine (Cosmos.use) and steps each world after its climate. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./planet.js'), (require('./science.js'), require('./minds.js')));
  else root.Life = factory(root.Cosmos, root.Planet, root.Minds);
})(typeof self !== 'undefined' ? self : this, function (C, P, Mi) {
'use strict';
const clamp = C.clamp, MYR = 1e6, GYR = 1e9;
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;

// ---------------------------------------------------------------- stages
const ST = { NONE: 0, CELLS: 1, SUN: 2, OXY: 3, COMPLEX: 4, MANY: 5, LAND: 6, MINDS: 7 };
const STAGE_NAMES = ['no life', 'simple cells', 'cells that live on starlight', 'oxygen in the air', 'complex cells', 'many-celled life', 'life on land', 'minds'];
// how long, on average, each stage takes to lead to the next (chance spreads it widely either way)
const WAIT = { [ST.CELLS]: .45 * GYR, [ST.OXY]: .55 * GYR, [ST.COMPLEX]: .5 * GYR, [ST.MANY]: .35 * GYR };
const ORIGIN = .35 * GYR;        // how long life takes to start where it can, on average, at an ordinary spark
const CAP = 36;                  // how many many-celled species a world keeps track of at once
const PLANT_CAP = 8;             // of which plants and seaweeds
const MICROBE_CAP = 5;
// brains: how high a species' brain must be, and its hands and life together, to think about its own thoughts
const MIND = { brain: .82, hands: .45, social: .35 };

// ---------------------------------------------------------------- the kinds of living things
// what each kind eats (its place in the food chain) and whether it lives on sunlight or on vents
const KIND = {
  vent:       { tier: 'P', pool: 'vent', word: 'vent cells', microbe: 1 },
  mat:        { tier: 'P', pool: 'sea', word: 'mats of cells that live on light', microbe: 1 },
  decomposer: { tier: 'D', word: 'decomposers', microbe: 1 },
  celleater:  { tier: 'C1', word: 'cell-eaters', microbe: 1 },
  algae:      { tier: 'P', pool: 'sea', word: 'seaweed' },
  plant:      { tier: 'P', pool: 'land', word: 'plant' },
  filter:     { tier: 'C1', word: 'filter-feeder' },
  grazer:     { tier: 'C1', word: 'grazer' },
  omnivore:   { tier: 'C12', word: 'forager' },
  hunter:     { tier: 'C2', word: 'hunter' },
  scavenger:  { tier: 'D', word: 'scavenger' },
};
const isProducer = s => KIND[s.kind].tier === 'P';
const isMicrobe = s => !!KIND[s.kind].microbe;
const isAnimal = s => !isProducer(s) && !isMicrobe(s);
// which food a producer makes: vent food, sea food or land food
const poolOf = s => s.kind === 'vent' ? 'vent' : s.hab === 'sea' ? 'sea' : 'land';
const COVERS = { sea: ['scales', 'a shell', 'smooth skin', 'plates', 'a soft, clear body'], shore: ['scales', 'a shell', 'plates', 'leathery skin'], land: ['scales', 'fur', 'feathers', 'plates', 'leathery skin', 'spines', 'a shell'], air: ['feathers', 'fur', 'thin membranes'] };
const WARM = ['fur', 'feathers'];
const COVER_PHRASE = { 'scales': 'covered in scales', 'a shell': 'with a shell', 'smooth skin': 'with smooth skin', 'plates': 'covered in plates', 'a soft, clear body': 'with a soft, clear body', 'leathery skin': 'with leathery skin', 'fur': 'covered in fur', 'feathers': 'covered in feathers', 'spines': 'covered in spines', 'thin membranes': 'with wings of thin skin' };
// a brain needs a body to hold it: the biggest brain a body of a size (log10 kg) can carry
const brainCap = size => clamp(.55 + .22 * size, .08, 1);
const SENSES = ['eyes', 'smell', 'hearing', 'touch', 'electric sense', 'heat sense', 'echo-sense', 'pressure sense'];
const SEA_SENSES = ['electric sense', 'pressure sense'], LAND_SENSES = ['hearing', 'heat sense'];

// plant colours, from the light of their star: the light a star pours out most is the light its plants
// catch, and they show the colour they don't use
function pigmentFor(star, rng) {
  const T = star.T || 5700, base = T < 3700 ? [44, 32, 54] : T < 5000 ? [132, 66, 36] : T < 6300 ? [58, 112, 46] : [170, 134, 42];
  return base.map(v => clamp(Math.round(v * (1 + rng.gauss() * .1)), 12, 230));
}
const pigmentWord = pig => { const [r, g, b] = pig, l = (r + g + b) / 3; return l < 60 ? 'near-black' : g > r * 1.25 ? 'green' : r > g * 1.6 ? 'rust-red' : r > b * 2.2 && g > b * 1.8 ? 'golden' : 'dusky' };

// ---------------------------------------------------------------- regions: continents, island groups, seas
// worked out from the world's geography at a coarse grid; a world's regions are found again as its plates
// drift, and keep their names where they carry on
const RW = 96, RH = 48;
function regionsOf(p, S, ageGyr, rng, names) {
  const m = P.map(p, S, ageGyr, RW, RH), n = RW * RH, comp = new Int32Array(n).fill(-1), comps = [];
  let tot = 0; for (let j = 0; j < RH; j++) tot += m.area[j] * RW;
  const nb = k => { const j = (k / RW) | 0, i = k % RW, o = [j * RW + (i + 1) % RW, j * RW + (i + RW - 1) % RW]; if (j > 0) o.push(k - RW); if (j < RH - 1) o.push(k + RW); return o };
  for (let k = 0; k < n; k++) {
    if (comp[k] >= 0) continue;
    const sea = !!m.ocean[k], c = { sea, cells: [], area: 0, edge: 0 }, stack = [k]; comp[k] = comps.length;
    while (stack.length) { const q = stack.pop(); c.cells.push(q); c.area += m.area[(q / RW) | 0] / tot; for (const o of nb(q)) { if (!!m.ocean[o] !== sea) { c.edge++; continue } if (comp[o] < 0) { comp[o] = comps.length; stack.push(o) } } }
    comps.push(c);
  }
  // big land is a continent, big water a sea; small islands gather into island groups in the sea around
  // them, and small lakes belong to the land around them
  const regs = [], of = new Int32Array(comps.length).fill(-1);
  comps.forEach((c, i) => { if ((c.sea && c.area >= .003) || (!c.sea && c.area >= .004)) { of[i] = regs.length; regs.push({ kind: c.sea ? 'sea' : 'land', cells: c.cells.slice(), area: c.area, edge: c.edge }) } });
  if (!regs.some(r => r.kind === 'sea') && comps.some(c => c.sea)) { const big = comps.reduce((a, c, i) => c.sea && (a < 0 || c.area > comps[a].area) ? i : a, -1); of[big] = regs.length; regs.push({ kind: 'sea', cells: comps[big].cells.slice(), area: comps[big].area, edge: comps[big].edge }) }
  const isles = new Map();
  comps.forEach((c, i) => {
    if (of[i] >= 0) return;
    // the region it borders most
    const count = new Map(); for (const q of c.cells) for (const o of nb(q)) { const r = of[comp[o]]; if (r >= 0 && regs[r].kind !== (c.sea ? 'sea' : 'land')) count.set(r, (count.get(r) || 0) + 1) }
    let best = -1, bc = 0; for (const [r, v] of count) if (v > bc) { bc = v; best = r }
    if (c.sea) { if (best >= 0) { regs[best].cells.push(...c.cells); regs[best].area += c.area } return }   // a lake
    if (best < 0) return;
    let g = isles.get(best); if (!g) { g = { kind: 'isles', cells: [], area: 0, edge: 0, sea: best }; isles.set(best, g); regs.push(g) }
    g.cells.push(...c.cells); g.area += c.area; g.edge += c.edge;
  });
  // samples of each region's ground, spread from north to south, for its climate
  for (const r of regs) {
    const cs = r.cells.slice().sort((a, b) => a - b), ns = Math.min(12, cs.length);
    r.samp = []; for (let i = 0; i < ns; i++) { const k = cs[Math.floor((i + .5) / ns * cs.length)], j = (k / RW) | 0, ii = k % RW; r.samp.push([r3(m.lat[j]), r3((-180 + (ii + .5) * 360 / RW) * Math.PI / 180), r2(m.km[k])]) }
    r.coast = r2(clamp(r.edge / Math.max(1, r.cells.length) / 1.2, 0, 1));
    r.lat = Math.round(r.samp.reduce((a, s) => a + s[0], 0) / Math.max(1, r.samp.length) * 180 / Math.PI);
    r.area = r3(r.area);
  }
  return { regs, lapse: m.lapse, ref: m.ref };
}
// a grid of region numbers as runs ("number*count,..."), and back
function runs(a) { const o = []; let v = a[0], n = 0; for (let i = 0; i <= a.length; i++) { if (i < a.length && a[i] === v) { n++; continue } o.push(v + '*' + n); v = a[i]; n = 1 } return o.join(',') }
function unruns(str, len) { const a = new Int32Array(len).fill(-1); let i = 0; for (const part of str.split(',')) { const [v, n] = part.split('*').map(Number); a.fill(v, i, i + n); i += n } return a }
// a region's name, in words
function regionWord(r) { return r.kind === 'sea' ? `the ${r.name} ${r.area > .25 ? 'Ocean' : 'Sea'}` : r.kind === 'isles' ? `the ${r.name} Isles` : r.name }

// ---------------------------------------------------------------- describing living things
const SIZE = [[-7, 'too small to see'], [-4.2, 'a grain of sand'], [-2.6, 'an ant'], [-1.5, 'a beetle'], [-.7, 'a mouse'], [.2, 'a rabbit'], [1.1, 'a fox'], [1.8, 'a wolf'], [2.4, 'a deer'], [3, 'a horse'], [3.6, 'an elephant'], [4.3, 'a great whale'], [9, 'the greatest whales']];
const sizeWord = s => { for (const [v, w] of SIZE) if (s < v) return w; return 'the greatest whales' };
const PLANT_FORMS = [[-1.2, 'mosses'], [.2, 'ferns and grasses'], [1.2, 'shrubs'], [2.4, 'trees'], [9, 'giant trees']];
const SEA_PLANT_FORMS = [[-2, 'drifting green cells'], [.5, 'fronds'], [9, 'kelp forests']];
function plantForm(s) { const t = s.hab === 'sea' ? SEA_PLANT_FORMS : PLANT_FORMS; for (const [v, w] of t) if (s.size < v) return w; return t[t.length - 1][1] }
function limbWord(s) {
  const l = s.limbs;
  if (s.hab === 'air') return l === 'w2' ? 'two-legged, winged' : 'winged';
  return l === 'f' ? 'finned' : l === 't' ? 'tentacled' : l === '0' ? 'limbless' : { l2: 'two-legged', l4: 'four-legged', l6: 'six-legged', l8: 'eight-legged' }[l] || '';
}
const brainWord = b => b >= MIND.brain ? 'thinking' : b >= .65 ? 'very clever' : b >= .45 ? 'clever' : b >= .2 ? '' : 'simple';
const socialWord = (s, kind) => s >= .7 ? (kind === 'hunter' ? 'in packs' : kind === 'grazer' ? 'in herds' : 'in groups') : s >= .4 ? 'in small groups' : 'alone';
const art = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
// a few words for a species, for the story ("a winged hunter about the size of a rabbit")
function phrase(s) {
  if (isMicrobe(s)) return KIND[s.kind].word;
  if (isProducer(s)) return plantForm(s);
  return `${art([brainWord(s.brain), limbWord(s), KIND[s.kind].word].filter(Boolean).join(' '))} about the size of ${sizeWord(s.size)}`;
}
// one line about a species, in plain words
function describe(s, W) {
  const where = (s.regs || []).map(id => { const r = W.regions.find(x => x.id === id); return r ? regionWord(r) : null }).filter(Boolean);
  const place = where.length ? where.length > 2 ? `${where.slice(0, 2).join(', ')} and elsewhere` : where.join(' and ') : 'nowhere now';
  if (isMicrobe(s)) return `${KIND[s.kind].word[0].toUpperCase()}${KIND[s.kind].word.slice(1)}, too small to see, living in ${place}.`;
  if (isProducer(s)) { const f = plantForm(s); return `${f[0].toUpperCase()}${f.slice(1)} of ${pigmentWord(W.pig)} hue, growing ${s.hab === 'sea' ? 'in' : 'over'} ${place}.` }
  const bw = brainWord(s.brain), lw = limbWord(s), kw = KIND[s.kind].word;
  const head = [bw, lw, kw].filter(Boolean).join(' ');
  const sens = s.senses.filter(x => x !== 'touch'), sensWord = sens.length ? `, sensing the world by ${sens.length > 1 ? sens.slice(0, -1).join(', ') + ' and ' + sens[sens.length - 1] : sens[0]}` : '';
  const how = s.hab === 'air' ? 'flies over' : s.hab === 'sea' ? 'swims in' : s.hab === 'shore' ? 'lives along the shores of' : 'lives on';
  return `${art(head)[0].toUpperCase()}${art(head).slice(1)} about the size of ${sizeWord(s.size)}, ${COVER_PHRASE[s.cover] || 'covered in ' + s.cover}. It ${how} ${place}, ${socialWord(s.social, s.kind)}${sensWord}.`;
}

// ---------------------------------------------------------------- the engine
function make(api) {
  const worlds = {};            // "universe/planet" -> a world's life
  const keyOf = (U, p) => U.id + '/' + p.id;
  const rngOf = W => { const r = new C.RNG(W.rs); return r };
  const yr = () => api.time();
  function say(W, t, p, big) { W.chron.unshift({ y: Math.round(yr()), t }); if (W.chron.length > 80) W.chron.pop(); if (big && p) api.plog(p, t) }

  // ---- where life can start, and the world it would start on
  function canStart(S, p) {
    if (p.gone || (p.type !== 'rock' && p.type !== 'icy')) return false;
    if (p.type === 'rock' && !api.wet(p)) return false;
    if (p.type === 'icy' && !(p.T > 273 || p.volc >= .02)) return false;
    return p.T > 200 && p.T < 380 && (p.ice < .95 || p.volc >= .05) && S.star.st === 'main' && S.Z >= C.Z_ROCK;
  }
  // light enough for cells to live on: open water under a living star
  const lit = (S, p) => S.star.st !== 'remnant' && p.ice < .9 && p.T > 255 && p.T < 380;

  function begin(U, G, S, p) {
    const rng = new C.RNG(C.hashStr('life|' + U.seed + '|' + p.id + '|' + (p.lifeTries || 0)));
    const W = { v: 1, id: p.id, u: U.id, g: G.id, s: S.id, name: p.name, rs: rng.s, since: Math.round(yr()), stage: ST.CELLS, o2: 0, sink: r2(.5 + .9 * p.volc + rng.next() * .5), lifeG: 0, pig: pigmentFor(S.star, rng),
      regions: [], regAt: -1, nid: 1, sp: [], rec: [], chron: [], hits: p.hits || 0, blast: S.blast || 0, snow: p.snow || 0, era: p.era || 0, notes: {}, peak: 0, born: 0, died: 0, next: 0 };
    worlds[keyOf(U, p)] = W;
    regions(U, S, p, W, rng);
    const sea = W.regions.filter(r => r.kind === 'sea').sort((a, b) => b.area - a.area)[0] || W.regions[0];
    const v = species(W, rng, { kind: 'vent', hab: 'sea', size: -12, tc: 300, tw: 40, regs: [sea.id] });
    W.next = Math.round(yr() + wait(rng, WAIT[ST.CELLS]));
    say(W, `Life began on ${p.name}: simple cells, gathered around warm vents in the dark of ${regionWord(sea)}.`, p, true);
    api.slog(U, S, `Life began on ${p.name}.`);
    if (api.first(U, 'life', `For the first time, life began: simple cells around warm vents on ${p.name}, in ${G.name}.`, 'life', true)) api.slowClock(1, { u: U.id, g: G.id, s: S.id, p: p.id, name: p.name });
    W.rs = rng.s; summarise(S, p, W);
    return W;
  }
  const wait = (rng, mean) => mean * Math.exp(.45 * rng.gauss() - .1);

  // ---- regions, found again as the plates drift
  function regions(U, S, p, W, rng) {
    const age = Math.max(0, (U.t - S.born) / GYR), got = regionsOf(p, S, age, rng), old = W.regions, oldCells = W._cells || (W.cells ? unruns(W.cells, RW * RH) : null);
    const neu = got.regs, cellsOf = new Int32Array(RW * RH).fill(-1); neu.forEach((r, i) => { for (const k of r.cells) cellsOf[k] = i });
    // carry names and life over from the old regions to the new ones they overlap
    const ov = old.map(() => new Map());
    if (oldCells) for (let k = 0; k < oldCells.length; k++) { const a = oldCells[k], b = cellsOf[k]; if (a >= 0 && b >= 0) ov[a].set(b, (ov[a].get(b) || 0) + 1) }
    const heir = new Map(), taken = new Set();
    old.forEach((r, a) => { let best = -1, bv = 0; for (const [b, v] of ov[a]) if (v > bv && neu[b].kind === r.kind) { bv = v; best = b } if (best >= 0 && !taken.has(best)) { heir.set(a, best); taken.add(best) } });
    const used = new Set(old.map(r => r.name));
    neu.forEach((r, b) => { const a = [...heir].find(([, x]) => x === b); if (a) { r.id = old[a[0]].id; r.name = old[a[0]].name } else { r.id = W.nid++; let nm; do nm = C.properName(rng); while (used.has(nm)); used.add(nm); r.name = nm } });
    // continents that split apart or came together, while there is life to notice
    if (old.length && W.stage >= ST.MANY) {
      // only continents count here (at least 1% of the world), not islands joining or leaving them
      const big = r => r.kind === 'land' && r.area >= .01;
      old.forEach((r, a) => { if (!big(r)) return; const parts = [...ov[a]].filter(([b, v]) => big(neu[b]) && v >= .25 * r.cells0); if (parts.length >= 2) say(W, `The land of ${r.name} split apart as the plates of ${p.name} drifted; its life went separate ways.`, p, false) });
      neu.forEach((r, b) => { if (!big(r)) return; const from = old.map((o, a) => [a, ov[a].get(b) || 0]).filter(([a, v]) => big(old[a]) && v >= .25 * old[a].cells0); if (from.length >= 2) say(W, `The lands of ${from.map(([a]) => old[a].name).join(' and ')} drifted together into one, and their life met.`, p, false) });
    }
    // each species lives on in the new regions its old ones became
    for (const s of W.sp) {
      const nr = new Set();
      for (const id of s.regs) { const a = old.findIndex(r => r.id === id); if (a < 0) continue; for (const [b] of ov[a]) if (fits(s, neu[b]) > 0) nr.add(neu[b].id) }
      if (!nr.size && oldCells == null) for (const r of neu) if (fits(s, r) > 0 && s.regs.includes(r.id)) nr.add(r.id);
      if (nr.size || oldCells) s.regs = [...nr];
    }
    W.regions = neu.map(r => ({ id: r.id, name: r.name, kind: r.kind, area: r.area, coast: r.coast, lat: r.lat, samp: r.samp, cells0: r.cells.length }));
    W._cells = cellsOf; W.cells = runs(cellsOf); W.regAt = r3(age); W.regWater = p.water; W.lapse = got.lapse; W.ref = r2(got.ref);
  }
  // how well a species' way of life suits a region (before its climate)
  function fits(s, r) {
    if (s.hab === 'sea') return r.kind === 'sea' ? 1 : 0;
    if (r.kind === 'sea') return 0;
    if (s.hab === 'shore') return clamp(.3 + r.coast * 2, 0, 1);
    return 1;
  }
  // the temperature at each of a region's samples, in the world's present climate
  function tempsOf(W, p, r) { return r.samp.map(([la, lo, km]) => C.localTemp(p.T, p.tilt, p.locked, la, lo) - (W.lapse || 6.5) * (Math.max(0, km) - (W.ref || 0))) }

  // ---- species
  function species(W, rng, o) {
    const used = new Set(W.sp.map(s => s.name).concat(W.rec.map(s => s.name)));
    let name; do name = C.properName(rng); while (used.has(name));
    const s = Object.assign({ id: W.nid++, name, par: null, born: Math.round(yr()), kind: 'grazer', hab: 'sea', size: -1, limbs: '0', cover: 'smooth skin', senses: ['touch'], social: r2(rng.next() * .4), brain: r3(.02 + rng.next() * .03), hands: 0, tc: 290, tw: 14, cmp: r2(.75 + rng.next() * .5), regs: [], ab: 0 }, o);
    W.sp.push(s); W.born++; W.peak = Math.max(W.peak, W.sp.length);
    return s;
  }
  // a species splits: the new one takes after its parent, with changes, often in a place of its own
  function split(U, S, p, W, rng, par) {
    const kid = offspring(par);
    if (par.regs.length >= 2 && rng.chance(.7)) { const take = rng.pick(par.regs); kid.regs = [take]; par.regs = par.regs.filter(x => x !== take) }
    const land = W.stage >= ST.LAND, g = gravity(p);
    if (isMicrobe(par)) { kid.tc = r2(par.tc + rng.gauss() * 6); kid.tw = r2(clamp(par.tw + rng.gauss() * 3, 8, 45)); return species(W, rng, kid) }
    kid.size = r2(par.size + rng.gauss() * .35 + (isProducer(par) ? 0 : par.kind === 'hunter' ? .12 : .08));
    kid.tc = r2(par.tc + rng.gauss() * 4); kid.tw = r2(clamp(par.tw + rng.gauss() * 2, 6, 30));
    kid.cmp = r2(clamp(par.cmp + rng.gauss() * .12, .4, 1.6));
    if (isProducer(par)) {
      // plants: onto the shore, then the land, and taller with time
      if (par.hab === 'sea' && land && rng.chance(.25)) { kid.hab = 'shore'; kid.kind = 'plant'; kid.size = Math.min(kid.size, -1); kid.regs = landRegs(W, par) }
      else if (par.hab === 'shore' && rng.chance(.5)) kid.hab = 'land';
      if (kid.hab !== 'sea') kid.size = r2(clamp(kid.size + .15, -2, 3.2 - .8 * Math.log10(g)));
      return species(W, rng, kid);
    }
    // animals: a new way of life now and then, and the body for it
    const k = rng.next();
    if (k < .08) kid.kind = rng.pick(par.kind === 'grazer' ? ['omnivore', 'filter'] : par.kind === 'hunter' ? ['omnivore', 'scavenger'] : par.kind === 'omnivore' ? ['grazer', 'hunter'] : par.kind === 'filter' ? ['grazer'] : ['hunter', 'omnivore']);
    if (kid.kind === 'filter' && par.hab !== 'sea') kid.kind = 'grazer';
    if (par.hab === 'sea' && land && rng.chance(.12)) { kid.hab = 'shore'; kid.regs = landRegs(W, par); if (kid.limbs === 'f') kid.limbs = 'l4'; if (kid.limbs === '0') kid.limbs = rng.pick(['l6', 'l8']) }
    else if (par.hab === 'shore' && rng.chance(.3)) kid.hab = 'land';
    else if (par.hab === 'land' && rng.chance(.05) && p.atm !== 'thin' && kid.size < 1.2) { kid.hab = 'air'; kid.limbs = rng.chance(.5) ? 'w2' : 'w'; kid.cover = rng.pick(COVERS.air); kid.size = Math.min(kid.size, .8) }
    else if ((par.hab === 'land' || par.hab === 'shore') && rng.chance(.025)) { kid.hab = 'sea'; kid.regs = seaRegs(W) }
    if (kid.hab === 'land' || kid.hab === 'shore') { if (rng.chance(.06) && kid.limbs[0] === 'l') kid.limbs = rng.pick(['l2', 'l4', 'l6', 'l8']) }
    if (kid.hab === 'sea' && rng.chance(.05)) kid.limbs = rng.pick(['f', 't', '0', 'l8']);
    if (rng.chance(.1)) kid.cover = rng.pick(COVERS[kid.hab]);
    if (WARM.includes(kid.cover) && !WARM.includes(par.cover)) kid.tw = r2(kid.tw + 5);
    // senses come and go
    const pool = SENSES.filter(x => !kid.senses.includes(x) && !(kid.hab === 'sea' && LAND_SENSES.includes(x)) && !(kid.hab !== 'sea' && SEA_SENSES.includes(x)));
    if (pool.length && rng.chance(.12)) kid.senses.push(rng.pick(pool));
    if (kid.senses.length > 2 && rng.chance(.05)) kid.senses.splice(1 + rng.int(0, kid.senses.length - 2), 1);
    kid.social = r2(clamp(par.social + rng.gauss() * .1, 0, 1));
    kid.brain = r3(clamp(par.brain + rng.gauss() * .03, 0, brainCap(kid.size)));
    kid.hands = r3(clamp(par.hands + rng.gauss() * .04, 0, 1));
    // how big a body its world lets it be: heavy worlds keep land animals small, and fliers are small anywhere
    const max = kid.hab === 'air' ? 1.4 - .8 * Math.log10(g) : kid.hab === 'sea' ? 5.3 : 4.3 - 1.2 * Math.log10(g);
    kid.size = r2(clamp(kid.size, -3.5, max)); kid.brain = r3(Math.min(kid.brain, brainCap(kid.size)));
    if (!kid.regs.length) return null;
    return species(W, rng, kid);
  }
  const gravity = p => p.mass / Math.pow(P.radiusOf(p), 2);
  // a copy of a species to change into a new one (it gets its own name and number when it is added)
  function offspring(par, o) { const kid = JSON.parse(JSON.stringify(par)); for (const k of ['id', 'name', 'note', 'mind', '_at']) delete kid[k]; kid.par = par.id; kid.born = Math.round(yr()); kid.ab = 0; return Object.assign(kid, o || {}) }
  // where a species moving onto land or back to sea can go: land by the seas it knew, or the seas
  function landRegs(W, s) { const ok = W.regions.filter(r => r.kind !== 'sea' && r.coast > .05); return (ok.length ? ok : W.regions.filter(r => r.kind !== 'sea')).slice(0, 2).map(r => r.id) }
  function seaRegs(W) { return W.regions.filter(r => r.kind === 'sea').slice(0, 1).map(r => r.id) }

  // the gone are remembered: kept as a branch of the tree of life while they still matter to it
  function die(W, s, why) {
    W.sp = W.sp.filter(x => x !== s); W.died++;
    if (s.mind && W.civ) for (const P0 of W.civ.peoples) if (P0.sp === s.id && !P0.gone) { P0.gone = Math.round(yr()); P0.how = 'died with their kind'; P0.pop = 0; for (const t of W.civ.towns) if (t.people === P0.id && !t.gone) { t.gone = P0.gone; t.was = 'abandoned' } }
    W.rec.push({ id: s.id, name: s.name, par: s.par, born: s.born, died: Math.round(yr()), kind: s.kind, hab: s.hab, size: s.size, why: why || '' , note: s.note || '' });
  }
  function prune(W) {
    const by = new Map(); for (const n of W.rec) by.set(n.id, n); for (const s of W.sp) by.set(s.id, s);
    const via = new Map();   // node -> the children through which living species descend from it
    for (const s of W.sp) { let c = s; const seen = new Set(); while (c.par != null && by.has(c.par) && !seen.has(c.id)) { seen.add(c.id); const pa = by.get(c.par); if (!via.has(pa.id)) via.set(pa.id, new Set()); via.get(pa.id).add(c.id); c = pa } }
    const now = yr(), keep = new Set(W.sp.map(s => s.id));
    for (const [id, kids] of via) if (kids.size >= 2) keep.add(id);
    const recent = W.rec.filter(n => !keep.has(n.id)).sort((a, b) => b.died - a.died).slice(0, 30);
    for (const n of recent) if (now - n.died < 300 * MYR) keep.add(n.id);
    for (const n of W.rec) if (n.note) keep.add(n.id);
    // the nearest ancestor still kept stands in for the ones let go
    const up = id => { let c = by.get(id); const seen = new Set(); while (c && c.par != null && !seen.has(c.id)) { seen.add(c.id); const pa = by.get(c.par); if (!pa) return null; if (keep.has(pa.id)) return pa.id; c = pa } return null };
    const parOf = new Map(); for (const id of keep) parOf.set(id, up(id));
    for (const id of keep) by.get(id).par = parOf.get(id);
    W.rec = W.rec.filter(n => keep.has(n.id));
    if (W.rec.length > 160) { const drop = new Set(W.rec.filter(n => !n.note && !via.has(n.id)).sort((a, b) => a.died - b.died).slice(0, W.rec.length - 160).map(n => n.id)); W.rec = W.rec.filter(n => !drop.has(n.id)) }
  }

  // ---- a world's food, shared among the species that live in each region
  function share(S, p, W) {
    const light = S.star.st === 'remnant' ? 0 : S.star.st === 'giant' ? .3 : 1, pools = {};
    const totals = { sea: 0, land: 0, vent: 0 };
    const T = W.regions.map(r => tempsOf(W, p, r));
    W.regions.forEach((r, i) => {
      const ts = T[i], n = ts.length || 1;
      let open = 0, green = 0; for (const t of ts) { open += t > 271 ? 1 : .12; green += t < 268 || t > 320 ? 0 : Math.exp(-.5 * Math.pow((t - 295) / 14, 2)) }
      const sea = r.kind === 'sea' ? r.area * open / n * light * (W.stage >= ST.SUN ? 1 : 0) : 0;
      const land = r.kind !== 'sea' ? r.area * green / n * light * (W.stage >= ST.LAND ? 1 : 0) : 0;
      const vent = r.kind === 'sea' ? r.area * .08 * (.3 + p.volc) : 0;
      pools[r.id] = { sea, land, vent, temps: ts }; totals.sea += sea; totals.land += land; totals.vent += vent;
    });
    for (const s of W.sp) { s.ab = 0; s._at = {} }
    for (const r of W.regions) {
      const pl = pools[r.id], here = W.sp.filter(s => s.regs.includes(r.id));
      const fit = s => { let c = 0; for (const t of pl.temps) { const tt = s.hab === 'sea' ? Math.max(271, t) : t; c += Math.exp(-.5 * Math.pow((tt - s.tc) / s.tw, 2)) } return fits(s, r) * Math.pow(c / pl.temps.length, 2) * s.cmp };
      const give = (list, food) => { const w = list.map(fit), sum = w.reduce((a, b) => a + b, 0); if (sum <= 0) return 0; let used = 0; list.forEach((s, i) => { const v = food * w[i] / sum; s._at[r.id] = (s._at[r.id] || 0) + v; s.ab += v; used += v * (w[i] > 0 ? 1 : 0) }); return used };
      const by = t => here.filter(s => KIND[s.kind].tier === t || (t === 'C1' && s.kind === 'omnivore') || (t === 'C2' && s.kind === 'omnivore'));
      const P1 = give(here.filter(s => s.kind === 'vent'), pl.vent) + give(here.filter(s => isProducer(s) && s.kind !== 'vent' && s.hab === 'sea'), pl.sea) + give(here.filter(s => isProducer(s) && s.hab !== 'sea'), pl.land);
      const C1 = give(by('C1'), P1 * .12);
      give(by('C2'), C1 * .12);
      give(by('D'), P1 * .05);
    }
    W._pools = totals;
  }

  // ---- a stroke of bad fortune for life: each species is lost with chance sev × how exposed it is
  function strike(W, p, rng, sev, exposed, why) {
    let lost = 0; const before = W.sp.length;
    for (const s of W.sp.slice()) { if (isMicrobe(s) && W.sp.filter(x => x.kind === s.kind).length <= 1) continue; if (rng.chance(clamp(sev * exposed(s), 0, .98))) { die(W, s, why); lost++ } }
    if (lost && W.sp.length) W.recover = Math.round(yr() + 30 * MYR);
    return { lost, before };
  }

  // ---- everything a world's minds may see and do
  function ctxOf(U, G, S, p, W, rng) {
    const ctx = {
      U, G, S, p, W, rng, sub: null,
      now: () => ctx.sub != null ? ctx.sub : yr(),
      say: (t, big) => { W.chron.unshift({ y: Math.round(ctx.now()), t }); if (W.chron.length > 80) W.chron.pop(); if (big) api.plog(p, t) },
      slog: t => api.slog(U, S, t),
      mark: (t, kind, y) => api.mark(`On ${p.name}, ${t[0].toLowerCase() + t.slice(1)}`, kind, U, y == null ? ctx.now() : y),
      first: (key, t, kind, toM) => api.first(U, key, t, kind, toM),
      species: id => W.sp.find(s => s.id === id),
      temps: r => tempsOf(W, p, r),
      cells: () => W._cells || (W._cells = unruns(W.cells, RW * RH)),
      regionWord,
      // the most striking creature of another world (one that settlers would write home about)
      lifeOn: q => { const V = worlds[keyOf(U, q)]; if (!V || V.dead || V.civ) return null; const a = V.sp.filter(s => isAnimal(s) && !s.mind); if (!a.length) return null; const s = a.slice().sort((x, y) => (y.hab !== 'sea') - (x.hab !== 'sea') || y.size + y.brain * 2 - x.size - x.brain * 2)[0]; return { n: s.name, p: phrase(s), sea: s.hab === 'sea', smart: s.brain >= .45 } },
      // a thinking kind whose peoples are all gone is gone from the world
      extinct: (id, how) => { const s = W.sp.find(x => x.id === id); if (s) die(W, s, how) },
      nearestStar: () => { let best = null, bd = Infinity; for (const O of G.systems) { if (O === S || O.star.st === 'remnant') continue; const d = Math.hypot(O.pos[0] - S.pos[0], O.pos[1] - S.pos[1], O.pos[2] - S.pos[2]); if (d < bd) { bd = d; best = O } } return best ? { id: best.id, name: best.name } : null },
      // ships that reach another star meet any minds living there
      meet: (to, P0) => { const O = G.systems.find(x => x.id === to.id); if (!O) return; for (const q of O.planets) { const V = worlds[keyOf(U, q)]; if (V && V.civ && !V.dead) { const them = V.civ.peoples.find(x => !x.gone); if (!them) continue; W.civ.met.push(them.id); ctx.say(`Ships of the ${P0.name} reached ${q.name}, around ${O.name}, and met the ${them.name}: minds from another world.`, true); api.first(U, 'met', `For the first time, minds from two worlds met: the ${P0.name} of ${p.name} and the ${them.name} of ${q.name}.`, 'met', true) } } },
    };
    return ctx;
  }

  // ---- one step of a living world
  function step(U, G, S, p, W, dt) {
    const rng = rngOf(W), now = yr(), dm = dt / MYR;
    // the end of a world ends its life
    if (p.gone) { if (W.sp.length) { say(W, `${p.name} was ${p.gone === 'swallowed' ? 'swallowed by its swelling star' : p.gone === 'flung' ? 'flung out into the dark between the stars' : 'destroyed when its star exploded'}, and all its life with it.`, p, true); for (const s of W.sp.slice()) die(W, s, 'its world was lost') } end(U, S, p, W); W.rs = rng.s; return }
    if (!api.wet(p) && p.type === 'rock' || p.T > 400 || (p.T < 150)) { if (W.sp.length) { say(W, p.runaway ? `The seas of ${p.name} boiled away, and every living thing with them.` : !api.wet(p) ? `The last water of ${p.name} dried away, and its life died with it.` : p.T > 400 ? `${p.name} grew too hot for anything to live, and its life came to an end.` : `${p.name} froze to its depths, and its life came to an end.`, p, true); for (const s of W.sp.slice()) die(W, s, 'its world became unlivable') } end(U, S, p, W); W.rs = rng.s; return }
    // regions are found again as the plates drift or the seas rise and fall
    const age = (U.t - S.born) / GYR;
    if (age - W.regAt > .1 || Math.abs(p.water - (W.regWater || 0)) > .3 * Math.max(.004, W.regWater || 0)) regions(U, S, p, W, rng);
    // blows from outside: impacts, the blast of a supernova, a world freezing over, a great volcanic era
    if ((p.hits || 0) > W.hits) {
      const n = p.hits - W.hits; W.hits = p.hits;
      for (let i = 0; i < n; i++) {
        const sev = clamp(Math.exp(-2.6 + .9 * rng.gauss()), 0, .9);
        const r = strike(W, p, rng, sev, s => isMicrobe(s) ? .03 : s.hab === 'sea' ? .5 : s.size > 2 ? 1.3 : 1, 'an impact');
        if (r.lost >= 3 || (r.lost && r.lost / r.before > .25)) say(W, `A great impact struck ${p.name}. Fire and a long winter followed, and ${r.lost} of its ${r.before} kinds of life died out.`, p, r.lost / r.before > .3);
      }
    }
    if ((S.blast || 0) > W.blast) { W.blast = S.blast; if (W.stage >= ST.MANY) { const r = strike(W, p, rng, .35, s => isMicrobe(s) ? .02 : s.hab === 'sea' ? .25 : s.hab === 'shore' ? .7 : 1, 'a supernova'); say(W, `The blast of a nearby supernova stripped away the high air that shielded ${p.name}. Its harsh light burned the land and the shallows${r.lost ? `, and ${r.lost} kinds of life died out` : ''}.`, p, r.lost > 3) } }
    if ((p.snow || 0) && !W.snow) { const r = strike(W, p, rng, .55, s => isMicrobe(s) ? .08 : s.hab === 'sea' ? .55 : 1.3, 'the great freeze'); if (r.lost) say(W, `${p.name} froze over. Only the deep seas and the warm vents stayed open, and ${r.lost} of its ${r.before} kinds of life died out.`, p, true) }
    W.snow = p.snow || 0;
    if ((p.era || 0) > W.era) { W.era = p.era; if (W.stage >= ST.MANY) { const r = strike(W, p, rng, .1, s => isMicrobe(s) ? 0 : 1, 'a volcanic era'); if (r.lost >= 3) say(W, `A great volcanic era poured out lava and poison on ${p.name}; ${r.lost} kinds of life died out.`, p, false) } }
    if (!W.sp.length) { say(W, `Life on ${p.name} came to an end.`, p, true); end(U, S, p, W); W.rs = rng.s; return }

    // the stages of life
    if (W.stage === ST.CELLS && now >= W.next && lit(S, p)) {
      W.stage = ST.SUN;
      const sea = biggestSea(W); species(W, rng, { kind: 'mat', hab: 'sea', size: -11, tc: r2(p.T), tw: 20, regs: W.regions.filter(r => r.kind === 'sea').map(r => r.id) });
      species(W, rng, { kind: 'decomposer', hab: 'sea', size: -12, tc: r2(p.T), tw: 30, regs: sea ? [sea.id] : [] });
      say(W, `Cells on ${p.name} learned to live on the light of ${S.name}. Its seas took on a ${pigmentWord(W.pig)} tinge.`, p, true);
    }
    share(S, p, W);
    if (W.stage >= ST.SUN) oxygen(U, G, S, p, W, rng, dt);
    if (W.stage === ST.OXY && now >= W.next && W.o2 >= .02) {
      W.stage = ST.COMPLEX; W.next = Math.round(now + wait(rng, WAIT[ST.COMPLEX]));
      species(W, rng, { kind: 'celleater', hab: 'sea', size: -9, tc: r2(p.T), tw: 22, regs: W.regions.filter(r => r.kind === 'sea').map(r => r.id) });
      say(W, `Cells on ${p.name} grew complex, with parts inside them that do different jobs.`, p, false);
    }
    if (W.stage === ST.COMPLEX && now >= W.next && W.o2 >= .1 && p.ice < .9) {
      W.stage = ST.MANY; W.next = Math.round(now + wait(rng, WAIT[ST.MANY]));
      const seas = W.regions.filter(r => r.kind === 'sea').map(r => r.id), t = r2(clamp(p.T, 275, 305));
      species(W, rng, { kind: 'algae', hab: 'sea', size: -.5, tc: t, tw: 14, regs: seas });
      species(W, rng, { kind: 'filter', hab: 'sea', size: -1.5, limbs: '0', cover: 'a soft, clear body', tc: t, tw: 12, regs: seas.slice(0, 1) });
      species(W, rng, { kind: 'grazer', hab: 'sea', size: -2, limbs: 'l8', cover: 'a shell', senses: ['touch', 'smell'], tc: t, tw: 12, regs: seas.slice(0, 1) });
      species(W, rng, { kind: 'hunter', hab: 'sea', size: -1.2, limbs: 'f', cover: 'smooth skin', senses: ['touch', 'eyes'], tc: t, tw: 12, regs: seas.slice(0, 1) });
      species(W, rng, { kind: 'omnivore', hab: 'sea', size: -1.8, limbs: 't', cover: 'a soft, clear body', senses: ['touch', 'eyes'], social: .3, tc: t, tw: 12, regs: seas.slice(0, 1) });
      say(W, `Life on ${p.name} became many-celled. In a burst of new forms, its seas filled with drifting, crawling and swimming things.`, p, true);
      api.first(U, 'many', `For the first time, many-celled life filled a world's seas: ${p.name}, in ${G.name}.`, '', false);
    }
    if (W.stage === ST.MANY && now >= W.next && W.o2 >= .25 && !p.snow && W.regions.some(r => r.kind !== 'sea' && tempsOf(W, p, r).some(t => t > 272 && t < 316))) {
      W.stage = ST.LAND; W.landAt = Math.round(now);
      const plant = W.sp.find(s => s.kind === 'algae') || W.sp.find(isProducer), lands = W.regions.filter(r => r.kind !== 'sea').sort((a, b) => b.coast * b.area - a.coast * a.area);
      const first = lands[0];
      species(W, rng, { kind: 'plant', par: plant ? plant.id : null, hab: 'shore', size: -1.5, tc: r2(clamp(p.T, 275, 305)), tw: 14, regs: lands.slice(0, 3).map(r => r.id) });
      const crawler = W.sp.find(s => s.kind === 'grazer' && s.hab === 'sea');
      if (crawler) species(W, rng, offspring(crawler, { hab: 'shore', limbs: crawler.limbs === 'f' || crawler.limbs === '0' ? 'l6' : crawler.limbs, regs: [first.id] }));
      say(W, `Life crept out of the seas of ${p.name} onto the land of ${regionWord(first)}. ${pigmentWord(W.pig)[0].toUpperCase() + pigmentWord(W.pig).slice(1)} plants spread along its shores.`, p, true);
      api.first(U, 'land', `For the first time, life spread onto land: ${p.name}, in ${G.name}.`, '', false);
    }

    // sharing out the food, then splitting, spreading and dying out
    share(S, p, W);
    const animals = W.sp.filter(s => !isMicrobe(s)).length, microbes = W.sp.length - animals, plants = W.sp.filter(s => isProducer(s) && !isMicrobe(s)).length;
    const boom = W.recover && now < W.recover ? 2.5 : 1, total = W.sp.reduce((a, s) => a + s.ab, 0) || 1;
    for (const s of W.sp.slice()) {
      if (!W.sp.includes(s)) continue;
      // dying out where it can't live, and everywhere at last
      s.regs = s.regs.filter(id => (s._at[id] || 0) > 1e-9);
      const rare = s.ab / Math.max(1e-12, total);
      if (!s.regs.length || s.ab <= 1e-12) { die(W, s, 'nowhere left to live'); continue }
      const risk = (isMicrobe(s) ? .0005 : isProducer(s) ? .002 : .004) + (rare < 1e-4 ? .05 : rare < 1e-3 ? .01 : 0);
      // the last few of a world's producers of each food, and the last of each kind of simple cell, hold on
      const holds = !!s.mind || (isProducer(s) && W.sp.filter(x => isProducer(x) && poolOf(x) === poolOf(s)).length <= 2) || (isMicrobe(s) && W.sp.filter(x => x.kind === s.kind).length <= 1);
      if (!holds && rng.chance(1 - Math.exp(-risk * dm))) { die(W, s, 'outcompeted'); continue }
      // where minds hunt and farm, great beasts dwindle
      if (W.civ && isAnimal(s) && !s.mind && s.hab !== 'sea' && s.size > 1.3) {
        const press = W.civ.peoples.filter(x => !x.gone && !x.sea).reduce((a, x) => a + Math.sqrt(x.pop / 1e6) * (x.know.includes('engines') ? 3 : x.know.includes('farming') ? 1 : .3), 0);
        if (press > 0 && rng.chance(1 - Math.exp(-30 * press * dm))) { const by = W.civ.peoples.filter(x => !x.gone && !x.sea).sort((a, b) => b.pop - a.pop)[0]; die(W, s, `hunted out by the ${by.name}`); say(W, `The last of the ${s.name} were hunted out by the ${by.name}.`, p, false); continue }
      }
      // splitting
      const room = isMicrobe(s) ? clamp(1 - microbes / MICROBE_CAP, 0, 1) : isProducer(s) ? clamp(1 - plants / PLANT_CAP, 0, 1) : clamp(1 - (animals - plants) / (CAP - PLANT_CAP), 0, 1), rate = (isMicrobe(s) ? .003 : .02) * room * boom;
      if (W.stage >= ST.CELLS && rate > 0 && rng.chance(1 - Math.exp(-rate * dm))) { const k = split(U, S, p, W, rng, s); if (k) notable(U, G, S, p, W, k) }
      // brains grow where a way of life rewards thinking, and shrink where it doesn't
      if (isAnimal(s)) {
        const diet = { hunter: .8, omnivore: 1, grazer: .3, filter: 0, scavenger: .5 }[s.kind] || 0, place = { land: 1, shore: .8, air: .5, sea: s.limbs === 't' ? .7 : .4 }[s.hab];
        const body = s.size >= 0 && s.size <= 3 ? 1 : s.size < 0 ? clamp(1 + s.size / 2, 0, 1) : clamp(1 - (s.size - 3), 0, 1);
        const press = .3 * s.social + .25 * s.hands + .2 * diet + .15 * place + .1 * body + (s.senses.length > 3 ? .05 : 0);
        s.brain = r3(clamp(s.brain + .004 * (press - .45) * dm + .004 * rng.gauss() * Math.sqrt(dm), 0, brainCap(s.size)));
        const handy = s.limbs === 't' || s.limbs === 'l2' || ((s.limbs === 'l4' || s.limbs === 'l6') && s.hab !== 'sea');
        s.hands = r3(clamp(s.hands + (handy ? .003 * (s.brain - .3) : -.002) * dm + .003 * rng.gauss() * Math.sqrt(dm), 0, 1));
        s.social = r2(clamp(s.social + .002 * rng.gauss() * Math.sqrt(dm), 0, 1));
        if (!s.mind && s.brain >= MIND.brain && s.hands >= MIND.hands && s.social >= MIND.social) mind(U, G, S, p, W, s, rng);
      }
    }
    // when there are too many, the least of them give way
    const many = W.sp.filter(s => !isMicrobe(s) && !(isProducer(s) && W.sp.filter(x => isProducer(x) && poolOf(x) === poolOf(s)).length <= 2)).sort((a, b) => a.ab * a.cmp - b.ab * b.cmp);
    while (W.sp.filter(s => !isMicrobe(s)).length > CAP && many.length) die(W, many.shift(), 'outcompeted');
    // spreading to new places: drifting cells and seeds anywhere they can live, fliers over the sea, and now
    // and then small creatures rafting to new shores
    for (const s of W.sp) {
      const reach = isMicrobe(s) || (isProducer(s) && s.hab === 'sea') ? .05 : isProducer(s) ? .01 : s.hab === 'air' ? .02 : s.size < 0 && s.hab !== 'sea' ? .001 : 0;
      if (reach && rng.chance(1 - Math.exp(-reach * dm))) { const r = rng.pick(W.regions); if (!s.regs.includes(r.id) && fits(s, r) > 0) s.regs.push(r.id) }
    }
    // and no animal stays where nothing makes food
    const fed = new Set(); for (const s of W.sp) if (isProducer(s)) for (const id of s.regs) fed.add(id);
    for (const s of W.sp.slice()) { if (isProducer(s)) continue; s.regs = s.regs.filter(id => fed.has(id)); if (!s.regs.length) die(W, s, 'nowhere left to live') }
    // (once) conquests of this cycle still remembered from before the timeline kept them take their places on it
    if (W.civ && !W.civ.marked) {
      const c = W.civ, from = ((c.cycles || []).slice(-1)[0] || { to: -1 }).to, ctx = ctxOf(U, G, S, p, W, rng); c.marked = 1;
      for (const P of c.peoples) { const m = P.gone > from && /^were (conquered|wiped out) by the (.+)$/.exec(P.how || ''); if (m) ctx.mark(m[1] === 'conquered' ? `The ${m[2]} conquered the ${P.name} and took their lands.` : `The ${m[2]} wiped out the ${P.name}.`, m[1] === 'conquered' ? 'conquest' : 'wiped', P.gone) }
    }
    if (W.civ) { Mi.step(ctxOf(U, G, S, p, W, rng), now); p.civG = W.civ.warmed ? r2(W.civ.warmed) : 0 }
    if (Math.floor(now / (50 * MYR)) !== Math.floor((now - dt) / (50 * MYR))) prune(W);
    W.rs = rng.s;
    summarise(S, p, W);
  }
  function biggestSea(W) { return W.regions.filter(r => r.kind === 'sea').sort((a, b) => b.area - a.area)[0] }

  // ---- oxygen: breathed out by the cells that live on light, first soaked up by the rocks and volcanic
  // gases, then building up in the air. Early life's own gases warm its world; oxygen destroys them.
  function oxygen(U, G, S, p, W, rng, dt) {
    const dg = dt / GYR, made = (W._pools ? clamp((W._pools.sea + W._pools.land * 2) / .4, 0, 1.6) : .5) * (S.star.st === 'remnant' ? 0 : 1);
    if (W.sink > 0) W.sink = r3(Math.max(0, W.sink - made * .8 * dg));
    else {
      const aim = W.stage >= ST.LAND ? 1 : W.stage >= ST.COMPLEX ? .35 : .12, tau = W.o2 < .05 ? .15 : .5;
      W.o2 += ((made > .05 ? aim * clamp(made, .3, 1) : 0) - W.o2) * (1 - Math.exp(-dg / tau));
      W.o2 = r3(clamp(W.o2, 0, 1.3));
    }
    // warming gases from early life, until oxygen breaks them down
    const warm = W.o2 < .03 ? 6 : 0;
    p.lifeG = r2((p.lifeG || 0) + (warm - (p.lifeG || 0)) * (1 - Math.exp(-dt / (W.o2 < .03 ? 50 : 20) / MYR)));
    if (W.stage === ST.SUN && W.o2 >= .05) {
      W.stage = ST.OXY; W.next = Math.round(yr() + wait(rng, WAIT[ST.OXY]));
      say(W, `Oxygen began to fill the air of ${p.name}, breathed out by the cells that live on light. It broke down the gases that had kept the world warm, and ${p.name} grew colder.`, p, true);
      api.first(U, 'oxygen', `For the first time, oxygen filled a world's air: ${p.name}, in ${G.name}.`, '', false);
    }
  }

  // ---- notable firsts and records
  function notable(U, G, S, p, W, s) {
    const n = W.notes;
    if (s.hab === 'air' && !n.flyer) { n.flyer = s.id; s.note = 'first to fly'; say(W, `The first creatures took to the air of ${p.name}: the ${s.name}, ${phrase(s)}.`, p, false) }
    if (s.hab === 'land' && isAnimal(s) && !n.walker) { n.walker = s.id; s.note = 'first to live on land'; say(W, `The ${s.name} left the shores of ${p.name} behind and lived wholly on the land.`, p, false) }
    if (isAnimal(s) && s.size > (n.big || 2.6)) { n.big = s.size; s.note = s.note || 'largest of its time'; say(W, `The ${s.name} grew larger than anything before on ${p.name}: about the size of ${sizeWord(s.size)}.`, p, false) }
    if (isProducer(s) && s.hab !== 'sea' && s.size >= 1.2 && !n.trees) { n.trees = s.id; s.note = 'first trees'; say(W, `The first trees rose on ${p.name}: forests of ${pigmentWord(W.pig)} leaves spread over the land.`, p, false) }
  }
  // a species becomes able to think about its own thoughts
  function mind(U, G, S, p, W, s, rng) {
    s.mind = Math.round(yr()); s.note = 'thinking minds';
    const firstHere = W.stage < ST.MINDS; W.stage = ST.MINDS;
    say(W, `On ${p.name}, the ${s.name} began to think about their own thoughts${firstHere ? `: the first minds of ${p.name}` : `, the ${W.sp.filter(x => x.mind).length === 2 ? 'second' : 'next'} kind of mind there`}.`, p, true);
    api.slog(U, S, `Minds arose on ${p.name}: the ${s.name}.`);
    if (api.first(U, 'minds', `For the first time, minds arose: the ${s.name} of ${p.name}, in ${G.name}, began to think about their own thoughts.`, 'minds', true)) api.slowClock(2, { u: U.id, g: G.id, s: S.id, p: p.id, name: p.name, species: s.name });
    // and they begin to live as peoples
    Mi.begin(ctxOf(U, G, S, p, W, rng), s);
  }

  function end(U, S, p, W) {
    if (!W.dead) { W.dead = Math.round(yr()); p.lifeG = 0 }
    p.life = { s: 0, since: W.since, dead: W.dead, n: 0, pig: W.pig };
    // life may start again, if the world ever allows it
    p.lifeTries = (p.lifeTries || 0) + 1; delete p.lw;
  }
  // what the record of the universe keeps about a world's life (the rest is in its own file)
  function summarise(S, p, W) {
    const land = W._pools ? W._pools.land : 0, landArea = W.regions.filter(r => r.kind !== 'sea').reduce((a, r) => a + r.area, 0);
    p.life = { s: W.stage, since: W.since, o2: r2(W.o2), n: W.sp.length, pig: W.pig, cover: r2(landArea > 0 ? clamp(land / landArea * 1.4, 0, 1) : 0), sea: W.stage >= ST.SUN ? 1 : 0, minds: W.sp.filter(s => s.mind).length };
    if (W.civ) p.life.civ = Mi.summary(W.civ);
  }

  // ---- the hook: every world, every step
  function world(U, G, S, p, dt) {
    const k = keyOf(U, p), W = worlds[k];
    if (W && !W.dead) { step(U, G, S, p, W, dt); return }
    if (p.gone || !canStart(S, p)) return;
    // life starts after a waiting time drawn once for each world (shorter where the spark is stronger)
    if (p.lw == null) {
      const rng = new C.RNG(C.hashStr('spark|' + U.seed + '|' + p.id + '|' + (p.lifeTries || 0)));
      const formed = S.born + Math.max(0, (p.born || 0) - S.born);
      p.lw = Math.round(Math.max(api.time(), formed + 8e7) + ORIGIN / (U.laws ? U.laws.spark : 1) * Math.exp(.6 * rng.gauss()));
    }
    if (api.time() >= p.lw) begin(U, G, S, p);
  }

  // ---- the record
  function packWorld(W) {
    const o = {};
    for (const [k, v] of Object.entries(W)) if (k[0] !== '_') o[k] = v;
    o.sp = W.sp.map(s => { const c = {}; for (const [k, v] of Object.entries(s)) if (k[0] !== '_') c[k] = v; c.ab = Number(s.ab.toPrecision(3)); return c });
    return o;
  }
  // the minds of a world, for the parts of the simulation that act on them from outside (the Source and
  // those who resist it): fn gets the same view of the world its minds have
  function withMinds(U, p, fn) {
    const W = worlds[keyOf(U, p)]; if (!W || W.dead || !W.civ) return null;
    let G = null, S = null;
    for (const g of U.galaxies) { const s = g.systems.find(x => x.planets.includes(p)); if (s) { G = g; S = s; break } }
    if (!S) return null;
    const rng = rngOf(W), out = fn(ctxOf(U, G, S, p, W, rng));
    W.rs = rng.s; summarise(S, p, W);
    return out;
  }
  // a copied universe carries copies of its worlds' life
  function copyWorlds(from, to) {
    for (const [k, W] of Object.entries(worlds)) if (k.startsWith(from.id + '/')) { const V = JSON.parse(JSON.stringify(packWorld(W))); worlds[to.id + k.slice(from.id.length)] = V }
  }
  function dropWorlds(U) { for (const k of Object.keys(worlds)) if (k.startsWith(U.id + '/')) delete worlds[k] }
  return {
    name: 'life', withMinds, copyWorlds, dropWorlds, keyOf,
    world,
    pack(out) { out.worlds = {}; for (const [k, W] of Object.entries(worlds)) out.worlds[k] = packWorld(W) },
    unpack(rec) { for (const k of Object.keys(worlds)) delete worlds[k]; for (const [k, W] of Object.entries(rec.worlds || {})) worlds[k] = JSON.parse(JSON.stringify(W)) },
    summary(U) {
      let living = 0, many = 0, land = 0, minds = 0, ruins = 0;
      for (const [k, W] of Object.entries(worlds)) { if (!k.startsWith(U.id + '/') || W.dead) continue; living++; if (W.stage >= ST.MANY) many++; if (W.stage >= ST.LAND) land++; if (W.stage >= ST.MINDS) { if (W.civ && W.civ.left && !W.civ.peoples.some(P0 => !P0.gone)) ruins++; else minds++ } }
      return { living, many, land, minds, ...(ruins ? { ruins } : {}) };
    },
    worlds,
  };
}

// what a world's life looks like from above: how thickly plants cover each of its regions (0-1, by the
// region grid), whether trees grow there, the colour of its plants, and whether its seas hold life
function looks(W, now) {
  const cells = unruns(W.cells || '0*' + RW * RH, RW * RH), n = W.regions.length, cover = new Float32Array(n), trees = new Uint8Array(n);
  const age = W.landAt != null ? clamp(((now || 0) - W.landAt) / (150 * MYR), .25, 1) : 0;
  let landArea = 0, covered = 0;
  W.regions.forEach((r, i) => {
    if (r.kind === 'sea') return;
    const plants = W.sp.filter(s => isProducer(s) && s.hab !== 'sea' && s.regs.includes(r.id));
    if (plants.length) { cover[i] = age * clamp(.55 + .12 * plants.length, 0, 1); trees[i] = plants.some(s => s.size >= 1.2) ? 1 : 0 }
    landArea += r.area; covered += r.area * cover[i];
  });
  return { pig: W.pig, cells, cover, trees, kinds: W.regions.map(r => r.kind), avg: landArea ? covered / landArea : 0, sea: W.stage >= ST.SUN && !W.dead, mats: W.stage >= ST.SUN && W.stage < ST.LAND, RW, RH };
}
const plugin = C.use({ make, id: 'life' });
return { plugin, Minds: Mi, ST, STAGE_NAMES, KIND, MIND, looks, unruns, describe, phrase, poolOf, regionWord, brainWord, limbWord, pigmentWord, sizeWord, plantForm, isProducer, isMicrobe, isAnimal, regionsOf };
});
