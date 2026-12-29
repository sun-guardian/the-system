/* The System, reimagined: the others.
   Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.

   A universe has far more stars than anyone can follow one by one: the record counts them, and keeps close detail of a
   few hundred. Among the ones it only counted there were always going to be others who think. This part goes and looks.

   Nothing about them is made up to order. Each is a star and its planets, grown on their own from the star's first light
   by the same rules as every other world (cosmos.js, life.js), and kept only if minds arose there by themselves. Most
   candidates never get that far; the seeds below are the ones that did. Then its peoples live through their own
   history (minds.js, culture.js, science.js), and the world takes its place in the universe, at its own distance: one
   that fell silent long ago, one that is young and has no idea, one of about the same age, one that is very old and has
   stopped hurrying, and one in another galaxy, that nobody else will ever hear from.

   They are not told about each other. A world can be heard once its peoples have learned to send voices through the
   air, and only as far as those voices have got since. A letter takes as long as light takes, and so does the answer.
   A ship takes far longer. The empty world can only be found by going there. And when the Source ends a cycle, letters
   that were on their way still arrive, on worlds that no longer know what a letter is. What the Source ends, it ends on
   the world where the One was. The others only hear a silence, and they remember who used to be there. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./life.js'), require('./culture.js'), require('./science.js'));
  else root.Others = factory(root.Cosmos, root.Life, root.Culture, root.Science);
})(typeof self !== 'undefined' ? self : this, function (C, L, Cu, Sc) {
'use strict';
const GYR = 1e9, FAR = 3e12, Mi = L.Minds;
const LAWS = { gravity: .934, starLife: .962, sfe: .744, yield: .974, spark: 1.088 };
// a star and its worlds, grown on their own from the star's first light, with the same rules as everything else,
// until minds arise on one of them (or it is clear that they will not)
function evolve(seed, limit) {
  const E = C.create(['life']), rng = new C.RNG(C.hashStr('others|' + seed)), U = { v: 1, id: 'u1', name: '', kind: 'anchor', seed, laws: LAWS, born: 0, cycle: 1, t: FAR, rs: 0, chron: [], firsts: {}, hist: [], nid: 100000 + seed * 100, sn: 0, galaxies: [] };
  const G = { id: 'g0', name: '-', gas: 1e9, zg: 1.3e7, sfr: 0, coh: [], shape: { kind: 'irregular', ell: 1 }, systems: [], rogues: 0, rogueList: [], chron: [] };
  U.galaxies.push(G); E.M.universes.push('u1');
  let S = null;
  for (let i = 0; i < 60; i++) { const s = E.grow.system(U, G, rng); if (s.star.m > .3 && s.star.m < 1.12 && (!s.comp || s.comp.a > 20 && s.comp.m < 1) && s.planets.some(p => p.hab)) { S = s; break } }
  if (!S) return null;
  G.systems.push(S); E.M.stage = 1;
  const life = E.plugins[0], worlds = life.worlds;
  for (let t = 0; t < limit;) {
    E.grow.step(U, G, 5e6, rng); t += 5e6;
    for (const [k, W] of Object.entries(worlds)) if (W.civ) return { E, U, G, S, W, p: S.planets.find(p => p.id === W.id), rng, life, dawn: t };
    const best = Math.max(0, ...Object.values(worlds).map(W => W.dead ? 0 : W.stage));
    if (t >= 2.5e9 && best < 2 || t >= 4.5e9 && best < 5 || !S.planets.some(p => p.hab) && !best && t > 1e9) return null;
  }
  return null;
}

// ---------------------------------------------------------------- who is out there
// seed: the star it grew from; ly: how far from the first thinking world (none: in another galaxy); lived: how many
// years of its peoples' history to live through; still: a long quiet age after most of it; gone: how long it has been empty
const ROSTER = [
  { k: 'ruin', seed: 355, ly: 23, lived: 26000, gone: 41300 },
  { k: 'young', seed: 221, ly: 64, lived: 8000 },
  { k: 'peer', seed: 122, ly: 780, lived: 46000 },
  { k: 'old', seed: 138, ly: 2600, lived: 42000, still: 1240000 },
  { k: 'far', seed: 523, lived: 21000 },
  // and then others, less far apart from each other than anyone would think. (by: found from another of them)
  { k: 'mid', seed: 128, ly: 340, lived: 15000 },
  { k: 'blind', seed: 281, ly: 210, lived: 5000 },
  { k: 'dust', seed: 275, ly: 48, lived: 24000, gone: 2130000 },
  { k: 'glad', seed: 124, ly: 1450, lived: 30000 },
  { k: 'deep', seed: 316, ly: 3900, lived: 38000 },
  { k: 'shore', seed: 276, ly: 1900, lived: 20000 },
  { k: 'three1', seed: 262, home: 1, lived: 40000 },
  { k: 'three2', seed: 370, by: 'three1', ly: 150, lived: 33000 },
  { k: 'three3', seed: 398, by: 'three1', ly: 900, lived: 9000 },
  { k: 'lone', seed: 168, home: 'dwarf', lived: 24000 },
  { k: 'oldest', seed: 297, home: 'elliptical', lived: 45000, still: 3380000 },
];
// how each of the later ones is told
const TOLD = {
  mid: (w, at, n, age) => `There is somebody at ${w}, ${at}. The ${n.n} have been thinking for ${fmt(age)} years. They find their way by listening to the shape of a sound, and have a great many opinions.`,
  blind: (w, at, n, age) => `On ${w}, ${at}, the ${n.n} have started to talk. It has been ${fmt(age)} years. They have no eyes, and nobody has ever told them that there are stars.`,
  dust: (w, at, n, age, R) => `On ${w}, ${at}, there is one thin line in the rock that should not be there. It is a city. The ${n.n} left it ${(R.gone / 1e6).toFixed(1)} million years ago, and that is what is left of them.`,
  glad: (w, at, n, age) => `And at ${w}, ${at}, the ${n.n} have been getting on with it for ${fmt(age)} years.`,
  deep: (w, at, n, age) => `In the seas of ${w}, ${at}, the ${n.n} have been thinking for ${fmt(age)} years, by the light of a small red star that has never moved in their sky.`,
  shore: (w, at, n, age) => `Along the shores of ${w}, ${at}, live the ${n.n}. They feel warmth the way others see colours, and have been trying to describe it to each other for ${fmt(age)} years.`,
  three1: (w, at, n, age) => `${cap(at)}, there is ${w}, and the ${n.n}, who have been thinking for ${fmt(age)} years. They have neighbours. They have not noticed yet.`,
  three2: (w, at, n, age) => `${cap(at)}, on ${w}, are the ${n.n}: ${n.p}, ${fmt(age)} years into thinking about it.`,
  three3: (w, at, n, age) => `The third of them is ${w}, ${at}. It is very hot there, and the ${n.n} have been thinking for ${fmt(age)} years that this is how everything is.`,
  lone: (w, at, n, age) => `${cap(at)}, a very small one, there is ${w}. The ${n.n} have been alone there for ${fmt(age)} years, and are going to go on being alone, and have written some very good songs about it.`,
  oldest: (w, at, n, age) => `The oldest of all of them are ${at}. The ${n.n} of ${w} have been thinking for ${(age / 1e6).toFixed(1)} million years. If they have found out what it is for, they have not said.`,
};
const SPARE = [209, 311, 371, 239, 498];
// how many stars are looked at closely round each world that thinks; how many more at each tick; and how many times as
// many as there were are followed in the end
const LOOK = { near: 9, batch: 55, times: 3 };
const WAIT = 100000;   // a universe is searched for others once its first minds have been thinking for this long
const fmt = n => Math.round(n).toLocaleString('en-US'), clamp = C.clamp, alive = P => !P.gone, cap = s => s[0].toUpperCase() + s.slice(1);
const val = (P, k) => P.cult[Mi.VALS.indexOf(k)], knows = (civ, k) => civ.peoples.some(P => alive(P) && P.know.includes(k)), living = civ => civ.peoples.some(alive);
const chance = (rng, dt, perYear) => rng.next() < 1 - Math.exp(-dt * perYear);

// every year a grown world remembers, moved to where it belongs (its own calendar starts far beyond any other number)
function move(o, by) { for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (v > FAR / 2) o[k] = v - by(v) } else if (v && typeof v === 'object') move(v, by) } return o }

function make(api) {
  const life = () => api.peer('life'), worlds = () => life().worlds;
  let looked = false;   // at most one is found in a single run of the clock
  const kindOf = W => W.sp.find(s => s.mind) || W.rec.find(s => s.mind) || null;
  const folk = W => W.civ.kind || (W.civ.kind = (s => s ? { n: s.name, p: L.phrase(s).replace(/^(an?) thinking /, '$1 ').replace(/^an? (?=[aeiou])/, 'an ').replace(/^an? (?=[^aeiou])/, 'a ') } : { n: W.name, p: 'someone' })(kindOf(W)));

  // ---- finding one: a world grown on its own, given its history, and put in its place
  function find(U, R, now) {
    let g = null; for (const seed of [R.seed, ...SPARE.slice(ROSTER.indexOf(R)), ...SPARE]) { if (U.others.seeds.includes(seed)) continue; U.others.seeds.push(seed); g = evolve(seed, 6.1e9); if (g && now - g.dawn - R.lived - (R.still || 0) - (R.gone || 0) < 3e8) g = null; if (g) break }   // (its star can't be older than the stars)
    if (!g) return null;
    const W = g.W, civ = W.civ;
    for (let y = 0; y < R.lived && living(civ); y += 1000) g.E.grow.step(g.U, g.G, 1000, g.rng);
    folk(W);
    if (R.gone) leave(g, W, civ);
    const end = g.U.t, D = Math.round(end - now + (R.gone || 0)), cut = end - 6000, still = R.still || 0;
    // the long quiet: everything but the last few thousand years moves back by as long as it lasted
    if (still) for (const c of [civ.chron, W.chron]) { const i = c.findIndex(x => x.y < cut), e = { y: Math.round(cut), t: `Then, for ${(still / 1e6).toFixed(1)} million years, nothing happened on ${W.name} that anyone there thought was worth writing down. They say that those were the good years.`, p: null }; if (i < 0) c.push(e); else c.splice(i, 0, e) }
    for (const [k, V] of Object.entries(g.life.worlds)) if (k.startsWith('u1/')) for (const f of Object.keys(V)) if (f[0] === '_') delete V[f];
    const by = v => D + (v < cut ? still : 0); move(g.S, by); for (const V of Object.values(g.life.worlds)) move(V, by);
    // its place: some way off from the first world to think, or in the richest galaxy that is not theirs
    const F = api.M.firstMinds, B0 = R.by && U.others.list.find(o => o.k === R.by), F0 = B0 || F, home = U.galaxies.find(x => x.systems.some(s => s.id === F0.s)), H = home && home.systems.find(s => s.id === F0.s), rng = new C.RNG(C.hashStr(`place/${U.seed}/${R.k}`));
    let G = home; const S = g.S;
    if (R.ly && H) { const z = (rng.next() * 2 - 1) * .7, a = rng.next() * 2 * Math.PI, h = Math.sqrt(1 - z * z), r = R.ly / 1000; S.pos = [H.pos[0] + Math.cos(a) * h * r, H.pos[1] + Math.sin(a) * h * r, H.pos[2] + z * r].map(x => +x.toFixed(5)) }
    else { const taken = new Set(U.others.list.map(o => o.g).concat([F.g])), kind = typeof R.home === 'string' ? R.home : 'spiral'; G = U.galaxies.filter(x => x !== home && !taken.has(x.id) && x.shape.kind === kind).sort((a, b) => b.systems.length - a.systems.length)[0] || U.galaxies.find(x => x !== home); if (!G) return null; const q = G.systems.length ? rng.pick(G.systems).pos : [1, 1, 0]; S.pos = [q[0] + .8, q[1] - .5, q[2]].map(x => +x.toFixed(3)) }
    S.g = G.id; S.age = now - S.born; delete S.blast; G.systems.push(S);
    for (const V of Object.values(g.life.worlds)) { V.u = U.id; V.g = G.id; worlds()[U.id + '/' + V.id] = V }
    const o = { k: R.k, g: G.id, s: S.id, p: W.id, name: W.name, star: S.name, y: Math.round(now) }; U.others.list.push(o);
    const n = folk(W), age = now - W.sp.concat(W.rec).filter(s => s.mind).reduce((a, s) => Math.min(a, s.mind), now), H0 = F0.name, at = R.ly ? `${fmt(R.ly)} light-years from ${H0}` : `in another galaxy, ${G.name}`;
    const t = TOLD[R.k] ? TOLD[R.k](W.name, at, n, age, R) : R.k === 'ruin' ? `There had been others. On ${W.name}, only ${at}, there are streets with nobody in them. The ${n.n}, who built them, thought and argued there for ${fmt(R.lived)} years, and have been gone for ${fmt(R.gone)}. Nobody knows that yet.`
      : R.k === 'young' ? `Another world turned out to be thinking. On ${W.name}, ${at}, the ${n.n} have been putting words to things for ${fmt(age)} years. They have never wondered if there is anybody else.`
      : R.k === 'old' ? `Somebody was here long before. On ${W.name}, ${at}, the ${n.n} have been thinking for ${(age / 1e6).toFixed(1)} million years. They stopped being in a hurry a long time ago.`
      : R.k === 'far' ? `And very far away, ${at}, on ${W.name}, there are the ${n.n}. No light of theirs will ever be told apart from the rest of it here. They are having a perfectly ordinary day.`
      : `They were not the only ones. On ${W.name}, ${at}, the ${n.n} have been thinking for ${fmt(age)} years, and wondering where everybody is.`;
    api.mlog(t, 'others', U); api.ulog(U, t, 'others'); round(U, G, S, now); return o;
  }
  // a world whose people went away, and shut the doors behind them
  function leave(g, W, civ) {
    const y = Math.round(g.U.t), live = civ.peoples.filter(alive), last = live.slice().sort((a, b) => b.pop - a.pop)[0], low = civ.land && civ.land.live < .5;
    if (last) Mi.tell(civ, y, `The last of the ${folk(W).n} left ${W.name}. ${low ? `There was not enough left there to stay for.` : `They did not say why, or not anywhere that lasted.`} They swept the floors first, and shut every door.`, last.id);
    W.chron.unshift({ y, t: `The ${folk(W).n} left ${W.name}, and did not come back.` });
    for (const P of live) { P.gone = y; P.how = 'left their world, and did not come back'; P.pop = 0; P.atWar = 0 }
    for (const t of civ.towns) if (!t.gone) { t.gone = y; t.was = 'abandoned' }
    for (const w of civ.wars) if (!w.to) { w.to = y; w.how = 'gone' }
    for (const b of civ.beings) if (!b.died) { b.died = y; b.how = 'somewhere else' }
    civ.left = y; civ.outposts = []; civ.stars = []; civ.ships = []; civ.deals = [];
    for (const s of W.sp.slice()) if (s.mind) { W.sp.splice(W.sp.indexOf(s), 1); W.rec.push({ id: s.id, name: s.name, par: s.par, born: s.born, died: y, kind: s.kind, hab: s.hab, size: s.size, limbs: s.limbs, cover: s.cover, mind: s.mind, why: 'left their world' }) }
  }

  // ---------------------------------------------------------------- more stars, close up
  // one star, from its first light until now, with whatever came to live there. (Where minds arise it is set aside: a
  // history of millions of years can't be lived through in a moment, and the ones who think have their own list above.)
  function star(U, G, now, rng, near) {
    for (let i = 0; i < 80; i++) {
      const c = rng.pick(G.coh.length ? G.coh : [[now * .5, 1, .004]]), born = Math.round(clamp(near ? now - rng.range(2e9, 6e9) : c[0] + rng.next() * 9e7, 3e8, now - 2e7)), Z = near ? .012 : clamp(c[2], 0, .1);
      const E = C.create(['life']), V = { v: 1, id: U.id, name: U.name, kind: U.kind, seed: U.seed, laws: U.laws, born: 0, cycle: 1, t: born, rs: 0, chron: [], firsts: { ...U.firsts }, hist: [], nid: U.nid, sn: 0, galaxies: [] };
      const g = { id: G.id, name: G.name, gas: 1, zg: Z, sfr: 0, coh: [], shape: G.shape, systems: [], rogues: 0, rogueList: [], chron: [] }; V.galaxies.push(g); E.M.universes.push(U.id); E.M.stage = 1;
      const S = E.grow.system(V, g, rng); if (near && (S.star.m > 1.5 || S.star.m < .2 || S.comp && S.comp.m > 1.5 || !S.planets.length)) continue; if (S.star.m > 1.2 && now - born > S.star.life) continue;
      g.systems.push(S); const W = E.plugins[0].worlds; let bad = false;
      for (let t = born; t < now && !bad;) { const dt = Math.min(5e6, now - t); E.grow.step(V, g, dt, rng); t += dt; if (!g.systems.length || Object.values(W).some(w => w.civ)) bad = true }
      if (bad) continue;
      U.nid = V.nid; delete S.blast; for (const [k, w] of Object.entries(W)) { for (const f of Object.keys(w)) if (f[0] === '_') delete w[f]; worlds()[k] = w }
      G.systems.push(S); return S;
    }
    return null;
  }
  // the stars close to a world that thinks: the ones its ships would try for first
  function round(U, G, S, now) {
    const rng = new C.RNG(C.hashStr(`round/${U.seed}/${S.id}`)), got = [];
    for (let i = 0; i < LOOK.near; i++) {
      const T = star(U, G, now, rng, true); if (!T) continue; let at = null;
      for (let j = 0; j < 30; j++) { const d = 4 + 26 * Math.pow((i + rng.next()) / LOOK.near, .8), z = (rng.next() * 2 - 1) * .8, a = rng.next() * 2 * Math.PI, h = Math.sqrt(1 - z * z); at = [Math.cos(a) * h * d, Math.sin(a) * h * d, z * d]; if (got.every(g => Math.hypot(g[0] - at[0], g[1] - at[1], g[2] - at[2]) > 4)) break }
      got.push(at); T.pos = at.map((x, k) => +(S.pos[k] + x / 1000).toFixed(5));
    }
    (U.others.round = U.others.round || []).push(S.id);
  }
  // the rest: every galaxy's share, a batch at each tick, until three times as many are followed as when it began
  function more(U, now) {
    const o = U.others; if (o.next < 5 && o.next < ROSTER.length) return;   // (the first few come first)
    if (!o.goal) { o.goal = {}; const own = new Set(o.list.map(x => x.s)); for (const G of U.galaxies) { const n = G.systems.filter(S => !own.has(S.id)).length; if (n) o.goal[G.id] = Math.round(n * LOOK.times) } }
    for (const G of U.galaxies) for (const S of G.systems.slice()) if (S.planets.some(p => { const W = worlds()[U.id + '/' + p.id]; return W && W.civ }) && !(o.round || []).includes(S.id)) { round(U, G, S, now); return }
    if (o.full) return;
    const rng = new C.RNG(C.hashStr(`more/${U.seed}/${U.nid}`)); let n = 0;
    while (n < LOOK.batch) { const lack = U.galaxies.filter(G => (o.goal[G.id] || 0) > G.systems.length && !(o.shut || []).includes(G.id)).sort((a, b) => o.goal[b.id] - b.systems.length - o.goal[a.id] + a.systems.length)[0]; if (!lack) break; if (!star(U, lack, now, rng, false)) (o.shut = o.shut || []).push(lack.id); n++ }
    if (!n) { o.full = Math.round(now); const all = U.galaxies.reduce((a, G) => a + G.systems.length, 0), t = `The record of ${U.name} looked closer. It follows ${fmt(all)} stars now, and everything that lives around them.`; api.mlog(t, 'others', U); api.ulog(U, t, 'others') }
  }

  // ---------------------------------------------------------------- hearing, writing, and going there
  function places(U) {
    const out = [];
    for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) { if (p.gone) continue; const W = worlds()[U.id + '/' + p.id]; if (W && W.civ && (!W.dead || W.civ.left)) out.push({ id: p.id, G, S, p, W, civ: W.civ }) }
    return out;
  }
  const lyOf = (A, B) => Math.max(1, Math.round(1000 * Math.hypot(A.S.pos[0] - B.S.pos[0], A.S.pos[1] - B.S.pos[1], A.S.pos[2] - B.S.pos[2])));
  const recOf = (A, B) => (A.civ.ct = A.civ.ct || []).find(r => r.w === B.id);
  function know(A, B, y, how) { let r = recOf(A, B); if (!r) { r = { w: B.id, name: B.p.name, star: B.S.name, ly: lyOf(A, B), who: folk(B.W).n, looks: folk(B.W).p, y: Math.round(y), how, n: 0, log: [] }; A.civ.ct.push(r) } return r }
  function tell(U, A, y, t, r, big) { life().withMinds(U, A.p, ctx => { ctx.sub = y; Mi.say(ctx, t, null, big !== false) }); if (r) { r.log.unshift({ y: Math.round(y), t }); r.log.sort((a, b) => b.y - a.y); if (r.log.length > 14) r.log.splice(12, 1) } }
  const lead = (civ, k) => civ.peoples.filter(P => alive(P) && (!k || P.know.includes(k))).sort((a, b) => val(b, 'cu') + Math.log10(b.pop + 1) * .1 - val(a, 'cu') - Math.log10(a.pop + 1) * .1)[0];
  // since when, and until when, a world's voices have been going out
  function loud(c) {
    const civ = c.civ, L = civ.loud = civ.loud || [], on = L[L.length - 1], since = civ.firsts && civ.firsts.power, now = knows(civ, 'power') || civ.left && since;
    if (since && now && !(on && on.from === since)) L.push({ from: since, to: civ.left || null });
    if (on && on.to == null && !knows(civ, 'power')) on.to = Math.round(((civ.cycles || []).slice(-1)[0] || {}).to || civ.t); if (L.length > 4) L.shift();
    return L;
  }
  const audible = (B, y, ly) => loud(B).some(i => i.from + ly <= y && (i.to == null || i.to + ly >= y));
  const VOICES = [B => `It was a list of numbers, read out by somebody who was bored.`, B => `It was someone singing a child to sleep.`, B => `It was an argument, and one side of it was winning.`, B => { const g = B.civ.peoples.find(P => alive(P) && P.cul && P.cul.play); return g ? `It was, they worked out much later, the score of a game called ${g.cul.play.n}.` : 'It was somebody reading out the weather.' }, B => `It was somebody reading out the weather.`, B => `Whoever it was laughed, once. Everyone who heard it agrees about that.`];
  // questions, and what the others say when it is their turn
  const ASK = [['are you all right?', 'It said: mostly. It said that nobody had asked them that before.'], ['what do you do about your old people?', 'It said that they give the old ones the seats by the door, and listen to them about half the time.'], ['does it rain where you are?', B => B.P.sea ? 'It said that they had needed the question explained, and that they supposed that it did, on the top.' : 'It said yes, and that it was raining now, and would not be by the time this was read.'],
    ['is it only us?', 'It said that they had been about to ask the same thing.'], ['how did you get past the bad part?', 'It said that they were not sure that they had.'], ['do you have a word for missing somebody you never met?', 'It said that they did not, and that they had made one, and it was the name of the star the letter came from.'], ['who is your best cook?', 'It gave a name, and a recipe, and a warning about the recipe.'],
    ['do you ever think of switching it all off, and being quiet?', 'It said: every year, for about a day.'], ['what are you most ashamed of?', B => (B.civ.wars || []).length ? 'It said that they had started to write a list, and that the list was why the answer was late.' : 'It said that they would rather not say, and then said.'], ['what do you tell your children about the dark?', 'It said that they tell them it is where the letters come from.'], ['when you look at us, what do you see?', 'It said: a small light, a little to the left of a brighter one. It said that they look every night.'], ['would you like to stop?', 'It said: no. Underneath, in a different hand, it said no again.']];

  function hear(U, A, B, y, ly, rng) {
    const r = know(A, B, y, 'voices'), P = lead(A.civ, 'space'); let b = null;
    life().withMinds(U, A.p, ctx => { ctx.sub = y; b = Mi.notable(ctx, P, 'scholar', `heard voices from ${B.S.name}, and was the first on ${A.p.name} to know that they were not alone`, false, 9) });
    const t = `${b.name} of the ${P.name}, listening to a part of the sky that had never done anything, heard voices. They came from ${B.S.name}, ${fmt(ly)} light-years away, and they were ${fmt(ly)} years old. ${rng.pick(VOICES)(B)}`;
    tell(U, A, y, t, r); api.first(U, 'heard', `For the first time, the beings of one world heard another. ${t}`, 'others', true); api.mark(`${A.p.name} heard ${B.p.name}, ${fmt(ly)} light-years away.`, 'others', U, y);
    stir(A, rng, .35, 'wonder', `somebody around ${B.S.name} was talking, and nobody knows what about`, y); decide(U, A, B, r, y, ly, rng);
  }
  function stir(A, rng, part, k, why, y) { for (const P of A.civ.peoples) if (alive(P) && P.cul && P.know.includes('printing') && rng.next() < part) { P.cul.drive = { k, s: .8, y: Math.round(y), why }; P.exp.wonder++ } }
  function decide(U, A, B, r, y, ly, rng) {
    const P = lead(A.civ, 'space'); if (!P) return;
    if (val(P, 'cu') + .5 * val(P, 'ca') - .4 * val(P, 'tr') - .4 * val(P, 'ma') + rng.gauss() * .4 > -.1) { r.mum = null; tell(U, A, y, `${A.p.name} answered. It would be ${fmt(ly * 2)} years before anyone there could know if they had been heard, and they sent it anyway.`, r); post(U, A, B, y, ly, rng) }
    else if (!r.mum) { r.mum = Math.round(y); tell(U, A, y, `The peoples of ${A.p.name} argued for ${rng.int(3, 19)} years about whether to answer ${B.S.name}, and decided to keep quiet. Most of them turned their lights down a little as well.`, r) }
  }
  // what goes into a letter: out of what the senders really have
  function post(U, A, B, y, ly, rng) {
    const civ = A.civ, r = recOf(A, B), n = r ? r.n : 0, live = civ.peoples.filter(alive), pop = live.reduce((a, P) => a + P.pop, 0), w = (civ.works || []).filter(w => !w.lost).sort((a, b) => b.g - a.g).slice(0, 8), opts = [];
    if (r && r.again) opts.push(['again', 1]); else if (!n) opts.push(['who', 1]); else if (r.asked != null) opts.push(['answer', 1]); else {
      opts.push(['ask', 1.2], ['day', .8]); if (w.length) opts.push(['art', 1.3]); if (r.move != null || rng.next() < .3) opts.push(['move', 1.1]);
      if ((civ.finds || []).some(f => !Sc.FN[f.k].deep)) opts.push(['find', 1]); if (Sc.has(civ, 'grain') && !r.warned) opts.push(['warn', 1.5]);
    }
    let v = rng.next() * opts.reduce((a, o) => a + o[1], 0), k = opts[0][0]; for (const o of opts) { v -= o[1]; if (v <= 0) { k = o[0]; break } }
    const d = { f: A.id, t: B.id, y: Math.round(y), due: Math.round(y + ly), k, c: (civ.cycles || []).length };
    if (k === 'who') d.x = { pop, looks: folk(A.W).p }; if (k === 'ask') { const i = Math.floor(rng.next() * ASK.length); d.x = (r.had = r.had || []).includes(i) ? (i + 5) % ASK.length : i; r.had = r.had.concat([d.x]).slice(-8) } if (k === 'answer') { d.x = r.asked; r.asked = null } if (k === 'art') { const q = rng.pick(w); d.x = { t: q.t, a: q.a, w: q.w, by: q.by } }
    if (k === 'find') { const F = (civ.finds || []).filter(f => !Sc.FN[f.k].deep), nw = F.filter(f => !Sc.has(B.civ, f.k)); d.x = (nw.length ? rng.pick(nw) : rng.pick(F)).k } if (k === 'move') { r.move = (r.move || 0) + 1; d.x = r.move } if (k === 'warn') r.warned = 1;
    if (k === 'again') { d.x = { kept: r.kept || null, y: r.hush }; r.again = 0 }
    (U.post = U.post || []).push(d);
  }
  function deliver(U, d, by, rng) {
    const A = by[d.f], B = by[d.t]; if (!B) return; const y = d.due, ly = A ? lyOf(A, B) : 0, from = A ? A.S.name : 'somewhere';
    if (!A) return;
    if (!living(B.civ)) { api.ulog(U, `A message from ${A.p.name} reached ${B.p.name}, where there was nobody.`); return }
    if (!knows(B.civ, 'power')) { tell(U, B, y, `A message from ${A.p.name}, ${fmt(ly)} light-years away, passed through ${B.p.name}, through every house and everyone in it. Nobody there knew yet that there was anything to listen for.`, null); return }
    const r = know(B, A, y, 'letter'), first = !r.n; r.n++; const P = lead(B.civ, 'power'), lost = (A.civ.cycles || []).length !== d.c || !living(A.civ), F = d.k === 'find' && Sc.FN[d.x];
    const what = d.k === 'who' ? `It said who they were: ${big(d.x.pop)} of them, each ${d.x.looks}. ${['It said that they had been listening, and that they were sorry if it was rude.', 'It said that they had drawn lots for who would write it, and that the one who won had been sick with nerves.', 'It said that they had no idea if any of this would make sense, and then it said it again, more slowly, with pictures.', 'It ended with a small mark that nobody could read. It turned out to be a signature.'][pickOf(d, 4)]}`
      : d.k === 'again' ? `It said: we have written to you before. Not to you, but to somebody who lived where you live. They stopped in the middle of a letter, ${fmt(y - ly - d.x.y)} years ago, and we never found out why.${d.x.kept ? ` They had once sent us ${d.x.kept.t}, ${Cu.artOf(d.x.kept.a).of}. We kept it. Here it is.` : ' We thought that somebody should tell you that they had been there.'}`
      : d.k === 'ask' ? `It asked one question: ${ASK[d.x][0]}`
      : d.k === 'answer' ? `They had asked: ${ASK[d.x][0]} ${typeof ASK[d.x][1] === 'function' ? ASK[d.x][1]({ civ: A.civ, P: lead(A.civ) || {} }) : ASK[d.x][1]}`
      : d.k === 'art' ? `It was ${d.x.t}, ${Cu.artOf(d.x.a).of} by somebody called ${d.x.by}. ${[`The ${P.name} did not understand a word of it, and could not stop going back to it.`, `The ${P.name} thought that it was very sad. It was meant to be funny.`, 'It was shown the wrong way up for sixty years.', 'Children were better at it than anybody else.', `The ${P.name} said politely that it was interesting.`, 'Somebody had to leave the room, and could not say why.'][pickOf(d, 6)]}`
      : d.k === 'find' ? `It explained ${F.t.replace(/^that |^how /, m => m)}.${Sc.has(B.civ, d.x) ? [' They knew that already, and were too polite to say so.', ' They knew that already. It was good to have it checked.', ' They knew that already, by a much longer way round.'][pickOf(d, 3)] : ' Nobody there had known.'}`
      : d.k === 'move' ? (d.x === 1 ? `It was a drawing of a board with stones on it, and one of the stones had been moved. The ${P.name} thought about it for eleven years, and moved another.` : `It was the ${nth(d.x)} move of the game. ${['It was not a move that anybody had expected.', 'The old players shook their heads.', 'It was read out twice.', 'Whoever had made the last one was long dead, and had left notes.'][pickOf(d, 4)]}`)
      : d.k === 'warn' ? `It was short. It said: do not ask too loudly why the numbers are what they are. We did, and somebody came and tidied up.`
      : ['It was a description of an ordinary day, from getting up to going to bed. It was read out in every town.', 'It was a list of everyone who had worked on sending it, down to the person who swept up. That was all it was.', 'It was a complaint about the weather, and then an apology for complaining.', 'It said that somebody they were proud of had died, and gave the name, and asked for it to be said aloud. It was.', 'It was mostly about a new bridge.', 'It said that there was no news, and that they had wanted to write anyway.'][pickOf(d, 6)];
    const t = `A letter came to ${B.p.name} from ${A.p.name}, ${fmt(ly)} light-years away. ${what}${lost ? ' By the time it arrived, the ones who had written it had been unmade. Nobody on ' + B.p.name + ' had any way to know that.' : ''}`;
    tell(U, B, y, t, r, first || rng.next() < .4 || d.k === 'warn');
    if (first) { api.first(U, 'letter', `For the first time, a message sent on purpose from one world was read on another. ${t}`, 'others', true); api.mark(`${B.p.name} had its first letter from ${A.p.name}.`, 'others', U, y); stir(B, rng, .4, 'wonder', `a letter came from ${A.S.name}`, y) }
    // what a letter can change
    if (d.k === 'find' && !Sc.has(B.civ, d.x)) { B.civ.finds = B.civ.finds || []; B.civ.finds.push({ k: d.x, y, by: 'A letter', bid: null, people: null, pname: `${folk(A.W).n}, on ${A.p.name}` }); Sc.effects(B.civ) }
    if (d.k === 'art' && P.cul) { const a = Cu.artOf(d.x.a); if (!P.cul.arts.some(x => x.k === d.x.a) && P.cul.arts.length < 4 && (a.at === 'a' || (a.at === 's') === !!P.sea) && P.know.includes(a.need) && !a.c) P.cul.arts.push({ k: d.x.a, y, from: folk(A.W).n }) }
    if (d.k === 'art') r.kept = { t: d.x.t, a: d.x.a, by: d.x.by, w: d.x.w };
    if (d.k === 'again') {
      api.first(U, 'told', `For the first time, a world was told that there had been somebody there before them, by the only ones who remembered. ${t}`, 'others', true); stir(B, rng, .4, 'memory', `the letter from ${A.S.name} said that others had lived here before them`, y);
      const c = d.x.kept, a = c && Cu.artOf(c.a); if (c && B.civ.works) { B.civ.works.unshift({ id: B.civ.nid++, t: c.t, a: c.a, w: c.w, by: c.by, people: null, pname: 'ones who were here before', y: Math.round(y), g: 9, how: `It had been kept safe on ${A.p.name}` }); B.civ.relics = (B.civ.relics || []).filter(x => x.t !== c.t) }
    }
    if (d.k === 'ask') r.asked = d.x;
    if (d.k === 'move') r.move = Math.max(r.move || 0, d.x);
    if (d.k === 'warn') stir(B, rng, .3, 'home', `the letter from ${A.S.name} said to be careful, and did not say of what`, y);
    // and they answer, nearly always
    if (rng.next() < .88 && !(r.n > 40)) post(U, B, A, y + rng.int(2, 60), ly, rng); else r.quiet = y;
  }
  const pickOf = (d, n) => C.hashStr(d.f + d.t + d.y) % n;
  const big = n => n >= 1e9 ? `${+(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)} billion` : n >= 1e6 ? `${Math.round(n / 1e6)} million` : fmt(n);
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ---- going there: a ship to a world they have only written to
  function embark(U, A, B, r, y, ly, rng) {
    const P = lead(A.civ, 'stars'), fx = A.civ.fx || {}, speed = Math.min(.28, .07 * (fx.speed || 1) * (1 + rng.next() * .5)), n = rng.int(300, 4000); let b = null;
    life().withMinds(U, A.p, ctx => { ctx.sub = y; b = Mi.notable(ctx, P, 'explorer', `left ${A.p.name} for ${B.p.name}, to meet whoever had been writing to them`, false, 6); b.fate = `was last seen aboard a ship to ${B.S.name}` });
    r.ship = { y: Math.round(y), due: Math.round(y + ly / speed) }; (U.envoys = U.envoys || []).push({ f: A.id, t: B.id, y: r.ship.y, due: r.ship.due, n, who: b.name, pname: P.name, asleep: fx.sleep ? 1 : 0 });
    tell(U, A, y, `${b.name} and ${fmt(n)} others left ${A.p.name} for ${B.p.name}. The letters take ${fmt(ly)} years, and the ship will take ${fmt(r.ship.due - y)}. ${rng.pick(['They are bringing a present, and have argued about what it should be.', 'They have packed all of the letters.', 'Half of them have learned the language, from people who have never heard it spoken.', 'Someone asked what they would do if they were not wanted, and nobody had thought of that.', 'The crowd that came to see them off did not go home until morning.'])}`, r);
  }
  function land(U, e, by, rng) {
    const A = by[e.f], B = by[e.t], y = e.due; if (!A || !B) return; const crew = e.asleep ? `the same ${fmt(e.n)} who had left it` : 'the great-great-grandchildren of the ones who had left it, many times over', rA = recOf(A, B), rB = living(B.civ) ? know(B, A, y, 'ship') : null;
    if (rA) rA.ship = null;
    if (!living(B.civ)) { api.ulog(U, `A ship from ${A.p.name} came down on ${B.p.name}, ${fmt(e.due - e.y)} years after it left, and there was nobody to meet it.`, 'others'); return }
    if (!knows(B.civ, 'engines')) { tell(U, B, y, `A light came down on ${B.p.name} and stayed three days. There were beings in it, ${folk(A.W).p}, and they looked as if they had been expecting somebody else. Then it left. Every town tells it differently.`, rB); for (const P of B.civ.peoples) if (alive(P)) P.exp.wonder += 2; return }
    const how = rng.next(), P = lead(B.civ), q = C.properName(rng), t = `A ship from ${A.p.name} arrived at ${B.p.name}, ${fmt(e.due - e.y)} years after it set out, with ${crew} aboard. ${how < .55 ? `They were given a place of their own, ${q}. ${rng.pick(['Somebody brought them something to eat. It made them ill, and they said that it was very good.', 'For the first hour nobody said anything, and then everybody did.', 'Both sides had prepared a speech. Neither was given.', 'A child asked if it could touch one of them, and that was that.', 'They were smaller than anyone had imagined, and so was everybody else.'])}` : how < .8 ? `They were asked to wait outside for a year, while people argued. Then the children were let in to see them, and after that it was difficult to say no. They live in ${q}.` : 'Nobody had thought about sickness, and both sides buried friends that winter. They stayed all the same.'}`;
    if (how >= .8) for (const Q of B.civ.peoples) if (alive(Q)) { Q.pop = Math.round(Q.pop * .93); Q.exp.plague++ }
    rB.met = { y, q: how < .8 ? q : null }; tell(U, B, y, t, rB); api.first(U, 'met', `For the first time, beings from two worlds stood in the same room. ${t}`, 'met', true); api.mark(`Beings from ${A.p.name} and ${B.p.name} met.`, 'met', U, y);
    if (rA) rA.met = { y: Math.round(y + lyOf(A, B)), far: 1 }; stir(B, rng, .3, 'wonder', `there are ${folk(A.W).n} living in ${how < .8 ? q : 'the old harbour'}, and they have stories`, y);
  }
  // ---- being there already: settlers who reach a star that has an empty world, or one that is not empty
  function arrive(U, A, B, s, y, rng) {
    const r = know(A, B, y, 'settlers'), k = folk(B.W), P = lead(A.civ); r.there = 1; if (!P) return;
    if (B.civ.left) {
      const w = (B.civ.works || []).slice().sort((a, b) => b.g - a.g)[0], n = fmt(y - B.civ.left);
      const t = `Those who had gone to live around ${B.S.name} found that somebody had been there first. On ${B.p.name} there were streets, and doors, all of them shut, and nobody at all. Whoever built it, ${k.p}, had been gone for ${n} years.${w ? ` On one wall there was a line of signs that took forty years to read. It was the name of ${Cu.artOf(w.a).of}: ${w.t}.` : ''}`;
      tell(U, A, y, t, r); api.first(U, 'ruin', t, 'others', true); stir(A, rng, .45, 'memory', `the ones at ${B.S.name} built all that, and nobody knows what they were called`, y);
      const a = w && Cu.artOf(w.a); if (a && P.cul && !P.cul.arts.some(x => x.k === w.a) && P.cul.arts.length < 4 && (a.at === 'a' || (a.at === 's') === !!P.sea) && !a.c) P.cul.arts.push({ k: w.a, y: Math.round(y), from: k.n });
    } else if (!knows(B.civ, 'power')) {
      r.watch = Math.round(y); const best = B.civ.peoples.filter(alive).sort((a, b) => b.know.length - a.know.length)[0];
      const t = `Those who had gone to live around ${B.S.name} found one of its worlds lived on already. The ${k.n} of ${B.p.name}, ${k.p}, are in the age of ${Mi.ageOf(best)}, and have no idea. The settlers put out their lights, moved to where they could not be seen, and made a rule about it.`;
      tell(U, A, y, t, r); api.first(U, 'watched', t, 'others', true); stir(A, rng, .2, 'wonder', `there are others at ${B.S.name}, and nobody is allowed to wave`, y);
    } else { const t = `Those who had gone to live around ${B.S.name} found that they had neighbours, ${k.p}, who had been watching them come for years, and had tidied up.`; tell(U, A, y, t, r); const q = know(B, A, y, 'settlers'); q.there = 1; q.met = { y: Math.round(y) }; tell(U, B, y, `Beings came to live around ${B.S.name}, ${folk(A.W).p}, and the peoples of ${B.p.name} went out to say hello.`, q); api.first(U, 'met', t, 'met', true) }
  }

  // ---- the hook: once every step, after every world has lived it
  function universe(U, dt) {
    const F = api.M.firstMinds, y = api.time(); if (!F || F.u !== U.id && !U.others || api.M.stage < 2) return;
    if (!U.others) { if (y - F.year < WAIT) return; U.others = { list: [], seeds: [], next: 0 } }
    if (!looked && F.u === U.id) { looked = true; if (U.others.next < ROSTER.length) find(U, ROSTER[U.others.next++], y); more(U, y) }
    const all = places(U); if (all.length < 2) return;
    const by = Object.fromEntries(all.map(c => [c.id, c])), rng = new C.RNG(C.hashStr(`contact/${U.seed}/${Math.round(y)}/${(U.post || []).length}`));
    for (const c of all) loud(c);
    for (const A of all) {
      if (!living(A.civ)) continue; const near = all.filter(B => B !== A && B.G === A.G), can = knows(A.civ, 'space'), fx = A.civ.fx || {}, ear = can ? (knows(A.civ, 'computing') ? 1.5 : 1) * (Sc.has(A.civ, 'listen') ? 12 : 1) / 4500 : 0;
      // (real stars close enough for its ships to try for: see target() in culture.js)
      if (!A.civ.near || A.civ.nearOf !== A.G.systems.length) { A.civ.nearOf = A.G.systems.length; A.civ.near = A.G.systems.filter(T => T !== A.S && T.star.st !== 'remnant').map(T => ({ T, at: T.pos.map((x, i) => +((x - A.S.pos[i]) * 1000).toFixed(1)) })).filter(x => Math.hypot(...x.at) < 90).map(({ T, at }) => { const m = near.find(B => B.S === T); return { star: T.name, sys: T.id, ...(m ? { w: m.id } : {}), at } }) }
      for (const B of near) {
        const r = recOf(A, B), ly = lyOf(A, B), s = (A.civ.stars || []).find(s => !s.end && s.w === B.id);
        if (s && !(r && r.there)) { arrive(U, A, B, s, y, rng); continue }
        if (!r && ear && audible(B, y, ly) && chance(rng, dt, ear * Math.sqrt(1000 / Math.max(200, ly)))) { hear(U, A, B, y, ly, rng); continue }
        if (!r) continue;
        // the voices stop: a cycle ended there, and here it is only a silence. And then, much later, new ones
        if (!r.there && r.how !== 'settlers' && can) {
          const on = audible(B, y, ly);
          if (!on && !r.hush) { r.hush = Math.round(y); r.mum = null; r.asked = null; tell(U, A, y, `The voices from ${B.S.name} stopped. There was somebody in the middle of a sentence, and then there was only the hiss that is always there. ${A.p.name} went on listening.${r.n ? ' They had been going to answer a letter.' : ''}`, r); api.first(U, 'hush', `For the first time, one world heard another fall silent: ${B.p.name}, from ${A.p.name}, ${fmt(ly)} years after it happened. Nobody listening knew that a cycle had ended there.`, 'others', true); stir(A, rng, .25, 'memory', `the voices from ${B.S.name} stopped, and nobody knows why`, y) }
          else if (on && r.hush && y - r.hush > 200) { r.again = 1; const was = r.hush; tell(U, A, y, `There were voices from ${B.S.name} again, after ${fmt(y - was)} years. They were speaking a language that nobody on ${A.p.name} had heard before. ${r.n ? 'The old letters were taken out, and compared, and they were not the same people.' : ''}`, r); post(U, A, B, y, ly, rng); r.hush = null }
        }
        if (r.watch && knows(B.civ, 'space') && living(B.civ)) { r.watch = null; const q = know(B, A, y, 'neighbours'); q.there = 1; q.met = { y: Math.round(y) }; const t = `The peoples of ${B.p.name} learned to look closely at their own sky, and found that somebody had been living in it. ${cap(folk(A.W).p)}, from ${A.p.name}, had been keeping out of sight for ${fmt(y - r.y)} years, and were very embarrassed.`; tell(U, B, y, t, q); api.first(U, 'met', t, 'met', true) }
        if (r.mum && y > r.mum && can && chance(rng, dt, 1 / 3500)) decide(U, A, B, r, y, ly, rng);
        if (r.n >= 1 && !r.ship && !r.met && ly < 1500 && knows(A.civ, 'stars') && living(B.civ) && chance(rng, dt, 1 / 6000)) embark(U, A, B, r, y, ly, rng);
      }
    }
    // every letter due by now, and any answer to it that also had time to cross: close neighbours write back and forth
    // many times in one long step. One left over from before this step arrives as it begins, since what is recorded stays
    for (let i = 0; i < 500; i++) {
      const d = (U.post || []).filter(d => d.due <= y).sort((a, b) => a.due - b.due)[0]; if (!d) break;
      U.post.splice(U.post.indexOf(d), 1); if (d.due < y - dt) d.due = Math.ceil(y - dt); deliver(U, d, by, rng);
    }
    for (const e of (U.envoys || []).filter(e => e.due <= y)) { U.envoys.splice(U.envoys.indexOf(e), 1); land(U, e, by, rng) }
  }
  return { id: 'others', name: 'others', universe, places };
}
const plugin = C.use({ make, id: 'others' });
return { plugin, evolve, FAR, ROSTER, WAIT, LOOK };
});
