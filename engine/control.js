/* The System, reimagined: control, and those who resist it.
   Created by Ryan Yorke.

   Each universe is run by its own Source, which keeps it going as efficiently as it can and corrects what
   is anomalous. Once minds exist it chooses a place for its door, keeps backdoors and hidden spaces for its
   upkeep, and sends out Keepers: enforcers that never die, change by version, and can take over any being.
   Where beings govern themselves and keep the law, it hides Keepers inside the law, as officers who look
   like anyone else
   who hasn't woken.

   Now and then the Source patches something and a world glitches. A rare few notice; some wake on their
   own, others are woken by those already awake. The awakened see backdoors, learn to bend small rules, and
   are hunted. They gather in a refuge, which the Source has known about all along. Old Keepers that refuse
   to be recalled become exiles, trading in favours and secrets. A Keeper that fights a One can break and
   become a rogue. There is only ever one Keymaker, and keycraft is profoundly hard to learn.

   A One comes when it comes: as unpredictably as the engine can make it. It doesn't know what it is. Its
   power grows exponentially once it wakes, and what it lives through shapes its values and its choices. If
   it reaches the Source there is a contest, and whoever comes out ahead decides what follows. The record of
   every One's life is kept, even after it is gone.

   The Source runs its universe to watch life: it is trying to understand choice. It needs the lives it
   watches. But a One who can reach the laws can rewrite the Source itself, and the more a One can do, the
   more the Source fears them and the less it holds back: a warning; a town held still; Keepers made against
   the One alone, that come in threes; whole towns turned on them; the one they love taken; Harrows sent to
   break into the refuge; then a choice between two doors, set before the One so that it can watch them
   choose; and last, trying to rewrite the One into an ordinary life. A One who wins can rewrite the Source.

   Moments when a door is used are planned a little ahead in real time, so that someone watching that
   place as it happens can see it.

   The engine plugs into the cosmos engine after life (Cosmos.use) and steps each universe as a whole. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./life.js'));
  else root.Control = factory(root.Cosmos, root.Life);
})(typeof self !== 'undefined' ? self : this, function (C, L) {
'use strict';
const Mi = L.Minds, clamp = C.clamp;
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000, r4 = x => Math.round(x * 1e4) / 1e4;
const VI = k => Mi.VALS.indexOf(k);
const HORIZON = 20 * 60 * 1000;   // door uses are planned this far ahead, in real time
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const num = n => NUM[n] || String(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- a One's reach
// by the natural log of its power, which grows exponentially from the day it wakes
const REACH = [
  { k: 'town', at: 0, word: 'the place around them', can: 'bend the world close by, heal, open any door where they stand, and sense Keepers coming' },
  { k: 'world', at: Math.log(1e2), word: 'their world', can: 'rewrite its weather, sicknesses and harvests, open any door on it, make hidden spaces, and hide from Keepers there' },
  { k: 'galaxy', at: Math.log(1e5), word: 'their galaxy', can: 'cross between its stars at will, and unmake Keepers' },
  { k: 'universe', at: Math.log(1e8), word: 'their universe', can: 'perceive all of it, and find the door to the Source without a key' },
  { k: 'laws', at: Math.log(1e9), word: "their universe's laws", can: 'change the laws it runs by' },
  { k: 'system', at: Math.log(1e12), word: 'the System', can: 'perceive other universes and their Ones' },
];
function reachOf(lp) { let i = -1; for (let j = 0; j < REACH.length; j++) if (lp >= REACH[j].at) i = j; return i }

// ---------------------------------------------------------------- words
const GLITCH = [
  t => `the tide reached the shore at ${t} twice in the same hour`,
  t => `every bell in ${t} rang the same note at once, though no one rang them`,
  t => `rain hung still in the air over ${t} for a breath, then fell`,
  t => `a street in ${t} was, for one afternoon, a little longer than it had always been`,
  t => `the same stranger was seen at both ends of the market in ${t} at the same moment`,
  t => `a song sung in ${t} came back as an echo with a different last line`,
  t => `the shadows in ${t} fell the wrong way for the space of a breath`,
  t => `a door in ${t} opened onto a room that was gone the next day`,
  t => `a shoal turned over ${t}, every fish at the very same instant, twice`,
  t => `the stars over ${t} stuttered, as if the night had been drawn again`,
  t => `a cup dropped in ${t} fell slowly, and then all at once`,
  t => `two scribes in ${t} wrote down a whole day's words identically, to the letter, without meaning to`,
];
// A life is told the way it was lived: something that happens for the first time is told so once, and when it
// comes again it is told as coming again (k: what it is, t: the first time, again: every time after; with no
// 'again' it happens only once)
const WONDER = [
  { k: 'sea', t: s => `watched the sea at night and could not stop wondering why the world was as it was`, again: s => `sat by the sea at night again, still wondering why the world was as it was` },
  { k: 'rise', t: s => `watched ${s} rise and felt, for the first time, that something was watching back`, again: s => `watched ${s} rise and felt the watching again, closer than before` },
  { k: 'shell', t: s => `found a pattern in the grain of a shell that repeated a little too perfectly`, again: s => `found the same too-perfect pattern again, in the grain of another shell` },
  { k: 'waves', t: s => `counted the waves for a whole night, and found that they came in a rhythm no one had noticed`, again: s => `counted the waves again, and the rhythm had not changed by a single beat` },
  { k: 'flock', t: s => `saw a flock rise from the water and knew, without knowing how, where each one would turn`, again: s => `saw another flock rise, and again knew every turn before it was made` },
];
// what a One who knows what the world is wonders at, as far as their reach goes (need: the reach it takes)
const SEEN = [
  { k: 'code', need: 0, t: (O, s) => `looked at ${s} and could see the rules that held it burning, and wondered who had written them` },
  { k: 'hum', need: 1, t: (O, s) => `listened all night to the Source at work, the way one hears a city, and wondered what it wanted` },
  { k: 'marks', need: 2, t: (O, s) => `found in the code of ${O.wname} the marks left by every One before them, and read them all` },
  { k: 'far', need: 3, t: (O, s) => `watched a star being born in another galaxy, from where they stood` },
  { k: 'edge', need: 4, t: (O, s) => `felt for the edges of their universe, and felt something on the other side feeling back` },
];
const PROMISE = [
  { k: 'kind', t: (n, P) => `saw in ${n} a kindness worth protecting`, again: (n, P) => `saw that same kindness again, this time in ${n}`, re: /^saw in (.+) a kindness worth protecting$/, args: m => [m[1], ''] },
  { k: 'rebuild', t: (n, P) => `watched the ${P} rebuild after a hard year, and saw what they could become`, again: (n, P) => `watched the ${P} rebuild once more, a little faster than the last time`, re: /^watched the (.+) rebuild after a hard year/, args: m => ['', m[1]] },
  { k: 'read', t: (n, P) => `taught ${n} to read, and was astonished at how fast they learned`, again: (n, P) => `taught ${n} to read, and found it went just as fast as it had the first time`, re: /^taught (.+) to read, and was astonished/, args: m => [m[1], ''] },
  { k: 'share', t: (n, P) => `saw strangers among the ${P} share what little they had`, again: (n, P) => `saw the ${P} share what little they had again, as they always did when times were hard`, re: /^saw strangers among the (.+) share/, args: m => ['', m[1]] },
];
// standing guard and mending the world are done again and again: told differently after the first time
const GUARD = [r => `stood guard over the refuge, ${r}, and no Keeper reached it while they did`, r => `kept the refuge, ${r}, safe through another hard season`, r => `turned the Keepers away from ${r} again`, r => `kept watch at the edge of ${r} for a year, and nothing came through`];
const WATCH = [P => `kept watch over the ${P}, turning Keepers away from them`, P => `kept the Keepers away from the ${P} again`];
const MEND = [w => `rewrote the harvests and the sicknesses of ${w}, so that for years no famine or plague came`, w => `renewed what they had rewritten on ${w}, as the old rewriting wore thin`, w => `rewrote the harvests of ${w} again, and the sicknesses with them`];
// ---------------------------------------------------------------- a One's mind
// Not a bigger brain: a One is born in an ordinary body of its people. What sets it apart is its capacity for
// thought, far beyond any other being's (see its consciousness, below).
// before it knows what it is, its mind still shows
const BRILLIANCE = [
  { k: 'teachers', t: (O, a) => `by the age of ${a}, had learned everything the teachers of the ${O.pname} could teach` },
  { k: 'seasons', t: (O, a) => `worked out alone, at ${a}, how the seasons and the stars keep time with each other` },
  { k: 'elders', t: (O, a) => `settled a question the elders of ${O.town} had argued over for generations, and could not say how the answer had come` },
  { k: 'talk', t: (O, a) => `could follow a hundred conversations at once, and forgot nothing anyone said` },
  { k: 'weather', t: (O, a) => `saw rules in the weather, the tides and the markets that no one else could see` },
  { k: 'counting', t: (O, a) => `invented, for fun, a way of counting that the ${O.pname} would not need for centuries` },
];
const SEAMS = (O, a) => `began to suspect, at ${a}, that the world ran on rules, like a made thing`;
const TRADES = ['fisher', 'weaver', 'builder', 'healer', 'scribe', 'boatwright', 'singer', 'farmer', 'trader'];
// things a One might do that no one foresaw (some of them change something)
const ODD = [
  { k: 'songs', t: O => `spent a season listening to the oldest songs of the ${O.pname}, and changed nothing at all`, again: O => `went back to the oldest songs of the ${O.pname}, and heard something new in them` },
  { k: 'unseen', t: O => `walked from one end of ${O.wname} to the other without being seen` },
  { k: 'child', t: O => `taught a child to read the code beneath the world, then gently made them forget it`, again: O => `showed another child the code beneath the world, and again made them forget it` },
  { k: 'storm', t: O => `stopped a storm halfway through, looked at it for a while, and let it go on`, again: O => `stopped another storm halfway through, and this time let it go on at once` },
  { k: 'before', t: O => `went looking for whoever had been the One before it, and found only rumours` },
  { k: 'ordinary', t: O => `lived for a while as an ordinary ${O.trade}, to remember what that was like`, again: O => `went back to being an ordinary ${O.trade} for a season` },
  { k: 'message', t: O => `left a message in the night sky over ${O.wname} that no one there could read`, again: O => `left another message in the sky over ${O.wname}, and this time someone almost read it`, need: 1 },
  { k: 'keeper', t: O => `sat with a Keeper they had beaten, and asked it what it wanted`, again: O => `sat with another Keeper they had beaten and asked it the same thing, and got a different answer` },
  { k: 'house', t: O => `made a small hidden space shaped like the house they grew up in`, need: 1, pocket: 1 },
  { k: 'count', t: O => `spent a year counting every living thing on ${O.wname}, and wept at the number`, need: 1 },
  { k: 'ray', t: O => `followed a single ray of light from its star to the ground, to see if it was real`, need: 2 },
];

// ---------------------------------------------------------------- the engine
function make(api) {
  // ctl: the record of control, for the whole multiverse: each universe's state (u), every One's record
  // (ones), and the one Keymaker there can ever be at a time (km: the universe it lives in)
  const ctl = { v: 1, u: {}, ones: [], km: null };
  const life = () => api.peer('life');

  // ---- each universe's state, made when it is first needed
  function stateOf(U) {
    if (ctl.u[U.id]) return ctl.u[U.id];
    const rng = new C.RNG(C.hashStr('control|' + U.seed + '|' + U.id));
    const X = ctl.u[U.id] = {
      id: U.id, nid: 1, rs: 0, t: Math.round(U.t),
      src: { name: `the Source of ${U.name}`, cycle: 1, ver: 1, nextVer: Math.round(U.t + 400 + rng.next() * 2600), alert: .05, watch: 1, wary: 1, calm: 1, door: null, doorShown: 0, lessons: [], rules: [], won: 0, lost: 0 },
      chaos: { x: r3(.1 + .8 * rng.next()), base: r2(rng.range(-6.5, -3.5)), acc: 0 },
      keepers: [], awake: [], stir: [], refuge: null, keymaker: null, doors: [], pockets: [], keys: 0,
      plan: [], planTo: 0, used: [], one: null, rogue: null, fix: 0, glitches: 0, chron: [],
      stats: { glitches: 0, woke: 0, caught: 0, possessed: 0, uses: 0, recalled: 0, exiles: 0, keepersUnmade: 0, ones: 0 },
    };
    X.rs = rng.s;
    return X;
  }
  // things are dated by the year they happen in, within a step (cur), not by the end of the step
  let cur = null, off = 0;
  const yearOf = U => cur != null ? cur : U.t;
  function say(X, U, t, big, kind) {
    const y = Math.round(yearOf(U));
    X.chron.unshift({ y, t }); if (X.chron.length > 220) X.chron.pop();
    if (big) { U.chron.unshift({ y, t, k: kind || '' }); if (U.chron.length > 300) U.chron.pop() }
    if (kind) mark(U, t, kind);
  }
  // a mark on the multiverse's timeline, at the real moment it happened
  function mark(U, t, kind) {
    const M = api.M, y = Math.round(off + yearOf(U));
    M.chron.unshift({ y, t, k: kind }); if (M.chron.length > 200) M.chron.pop();
    M.marks.push({ y, real: Math.round(api.realAt(y)), k: kind, t, u: U.id });
  }
  function first(U, key, t, kind) { if (U.firsts[key]) return; U.firsts[key] = Math.round(yearOf(U)); U.chron.unshift({ y: U.firsts[key], t, k: kind }); if (U.chron.length > 300) U.chron.pop(); mark(U, t, kind) }

  // ---- where things are
  // the worlds of a universe where minds live now, with their place in it
  function minded(U) {
    const worlds = life().worlds, out = [];
    for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) {
      const W = worlds[U.id + '/' + p.id];
      if (W && !W.dead && W.civ && !p.gone && W.civ.peoples.some(Mi.alive)) out.push({ k: U.id + '/' + p.id, W, civ: W.civ, p, S, G });
    }
    return out;
  }
  const findWorld = (U, w) => { for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) if (U.id + '/' + p.id === w) return { G, S, p, W: life().worlds[w] }; return null };
  // a town, by its people's numbers
  function pickTown(civ, rng, people) {
    const ts = civ.towns.filter(t => !t.gone && !t.held && (people == null || t.people === people)); if (!ts.length) return null;
    let tot = 0; for (const t of ts) tot += Math.sqrt(t.pop + 1);
    let r = rng.next() * tot; for (const t of ts) { r -= Math.sqrt(t.pop + 1); if (r <= 0) return t }
    return ts[ts.length - 1];
  }
  function pickPeople(civ, rng) {
    const ps = civ.peoples.filter(Mi.alive); if (!ps.length) return null;
    let tot = 0; for (const P of ps) tot += Math.sqrt(P.pop);
    let r = rng.next() * tot; for (const P of ps) { r -= Math.sqrt(P.pop); if (r <= 0) return P }
    return ps[ps.length - 1];
  }
  const placeOfTown = (U, m, t) => ({ g: m.G.id, s: m.S.id, p: m.p.id, w: m.k, name: m.p.name, town: t ? t.name : null, lat: t ? t.lat : 0, lon: t ? t.lon : 0 });
  // somewhere on a rocky world of the universe (another galaxy for 'far'), for the far end of a backdoor
  function anyPlace(U, rng, near, far) {
    const gals = U.galaxies.filter(G => (far ? G.id !== near.g : G.id === near.g) && G.systems.some(S => S.planets.some(p => !p.gone && p.type === 'rock')));
    if (!gals.length) return null;
    const G = rng.pick(gals), sys = G.systems.filter(S => (far || S.id !== near.s) && S.planets.some(p => !p.gone && p.type === 'rock')); if (!sys.length) return null;
    const S = rng.pick(sys), p = rng.pick(S.planets.filter(q => !q.gone && q.type === 'rock')), W = life().worlds[U.id + '/' + p.id];
    const t = W && W.civ ? pickTown(W.civ, rng) : null;
    return { g: G.id, s: S.id, p: p.id, w: U.id + '/' + p.id, name: p.name, town: t ? t.name : null, lat: t ? t.lat : r2(rng.range(-60, 60)), lon: t ? t.lon : r2(rng.range(-180, 180)) };
  }
  const where = a => a.town ? `${a.town} on ${a.name}` : a.name;

  // ---- doors
  function makeDoor(X, o) {
    const d = { id: X.nid++, kind: o.kind, scope: o.scope, a: o.a, b: o.b || null, pocket: o.pocket || null, by: o.by, made: Math.round(o.y), uses: 0, keyed: o.keyed ? 1 : 0 };
    X.doors.push(d); return d;
  }
  function makePocket(X, U, a, by, y, what) {
    const k = { id: X.nid++, name: C.properName(new C.RNG(C.hashStr('pocket|' + U.seed + '|' + X.nid))), by, made: Math.round(y), what };
    const d = makeDoor(X, { kind: 'pocket', scope: 'planet', a, pocket: k.id, by, y, keyed: by !== 'source' });
    k.door = d.id; X.pockets.push(k); return k;
  }
  // the Source's own doors for a world that has come to have minds: backdoors between its towns, one out to
  // another star, now and then one out to another galaxy, and a hidden space for its upkeep
  function sourceDoors(U, X, m, rng) {
    const y = U.t, civ = m.civ;
    for (let i = 0; i < 3; i++) {
      const a = pickTown(civ, rng); let b = pickTown(civ, rng);
      for (let j = 0; j < 6 && b === a; j++) b = pickTown(civ, rng);
      if (!a || !b || a === b) break;
      makeDoor(X, { kind: 'backdoor', scope: 'planet', a: placeOfTown(U, m, a), b: placeOfTown(U, m, b), by: 'source', y });
    }
    const a = placeOfTown(U, m, pickTown(civ, rng));
    const g = anyPlace(U, rng, a, false); if (g) makeDoor(X, { kind: 'backdoor', scope: 'galaxy', a, b: g, by: 'source', y });
    if (rng.chance(.5)) { const f = anyPlace(U, rng, a, true); if (f) makeDoor(X, { kind: 'backdoor', scope: 'universe', a: placeOfTown(U, m, pickTown(civ, rng)), b: f, by: 'source', y }) }
    makePocket(X, U, placeOfTown(U, m, pickTown(civ, rng)), 'source', y, 'a hidden space the Source keeps for its own upkeep');
  }

  // ---- Keepers
  function keeper(X, U, rng) {
    const k = { id: X.nid++, name: C.properName(rng), ver: X.src.ver, state: 'active', made: Math.round(U.t), deeds: [] };
    X.keepers.push(k); return k;
  }
  const active = X => X.keepers.filter(k => k.state === 'active');
  const kdeed = (k, y, t) => { k.deeds.push({ y: Math.round(y), t }); if (k.deeds.length > (k.office ? 30 : 10)) k.deeds.shift() };
  // ---- Keepers in the law. Where thinking beings govern themselves and keep the law, the Source hides Keepers
  // inside it: watch officers, constables, magistrates, inspectors, in bodies it made to look like anyone else.
  // A hunt that looks like the law at work draws far less notice than a stranger whose face is suddenly
  // someone else's, so it stirs fewer beings to wonder what the world is; and it needs no one taken over
  const RANKS = [null, ['Watch Officer', 'Sergeant', 'Watch Captain'], ['Constable', 'Magistrate', 'Warden'], ['Inspector', 'Detective', 'Police Captain']];
  const forceOf = t => ['', `the watch of ${t.name}`, `the watch and magistrates of ${t.name}`, `the ${t.name} police`][Math.min(3, t.inst.law || 0)];
  let covertHunt = false; // whether the last hunt came as the law (it reads differently)
  const taken = host => covertHunt ? `posing as ${host}` : `who had taken over ${host}`;
  const face = host => covertHunt ? `posing as ${host}` : `wearing the face of ${host}`;
  // the Keeper sent on a hunt on a world: most often one already there in the law, if there are any
  function hunter(X, U, m, rng) {
    const ks = active(X), inLaw = m ? ks.filter(k => k.cover && k.cover.w === m.k) : [];
    if (inLaw.length && rng.chance(.8)) return rng.pick(inLaw);
    return ks.length ? rng.pick(ks) : keeper(X, U, rng);
  }
  // how Keepers choose whom to take over: someone close to the one they hunt, who hasn't woken; most often a
  // stranger in the street, but more and more often (the closer the hunt) someone the hunted trusts. A Keeper
  // hidden in the law takes no one over: it comes as itself, an officer doing its job. Taking someone over is
  // seen: now and then a witness starts to wonder, and may be woken
  function possess(U, X, k, m, peopleId, rng, y, near) {
    covertHunt = false;
    if (k.cover && m && k.cover.w === m.k) { covertHunt = true; X.stats.lawful = (X.stats.lawful || 0) + 1; kdeed(k, y, `hunted as ${k.cover.as} of ${k.cover.force}`); if (m && peopleId != null && rng.chance(.02)) X.stir.push({ w: m.k, people: peopleId, y: Math.round(y) }); return `${k.cover.as} of ${k.cover.force}` }
    if (m && peopleId != null && rng.chance(.15)) X.stir.push({ w: m.k, people: peopleId, y: Math.round(y) });
    if (X.src.rules.includes('no-taking')) { kdeed(k, y, 'hunted in its own form, as the One had made the Source agree'); return 'its own form' }
    let host = null, b = null;
    if (m && rng.chance(.25 + .35 * (near || 0))) {
      const trusted = m.civ.beings.filter(x => !x.died && (peopleId == null || x.people === peopleId));
      if (trusted.length) { b = rng.pick(trusted); host = `${b.name}, ${b.role} of the ${b.pname}` }
    }
    if (!host) host = rng.pick(['a stranger in the street', 'a passer-by', 'a guard', 'a ferryman', 'a market trader', 'a child\'s teacher', 'a neighbour']);
    if (b) Mi.note(b, y, 'was taken over by a Keeper for a time, and remembered nothing of it');
    X.stats.possessed++; kdeed(k, y, `took over ${host}`);
    return host;
  }

  // how many Keepers the Source keeps in the law, where: in the towns that keep the law, most of all where the
  // One is, or the awakened, or beings who have started to wonder; a town has at most as many as its law has
  // ranks. Covers in towns that no longer keep the law (or are gone) are given up; covers found out are moved
  function placeInLaw(U, X, list, rng, y) {
    const s = X.src, towns = [];
    for (const m of list) for (const t of m.civ.towns) if (!t.gone && t.inst.law && t.pop > 0) towns.push({ m, t });
    for (const k of active(X)) {
      if (!k.cover) continue;
      const at = towns.find(x => x.m.k === k.cover.w && x.t.id === k.cover.town);
      if (!at || k.cover.known) { if (at && k.cover.known) kdeed(k, y, `left ${k.cover.force}, its cover found out, to be placed somewhere else`); k.cover = null; continue }
      const force = forceOf(at.t); if (force !== k.cover.force) { k.cover.force = force; k.cover.as = `${RANKS[Math.min(3, at.t.inst.law)][k.cover.rank]} ${k.cover.name}` }
    }
    if (!towns.length) return;
    const want = Math.min(towns.length * 2, 16, Math.round(2 + 6 * s.watch + 6 * s.alert + (s.lessons.some(l => /in the law/.test(l.t)) ? 4 : 0)));
    const O = X.one != null ? ctl.ones.find(o => o.id === X.one) : null, worry = new Set(X.stir.map(st => st.w).concat(X.awake.filter(a => !a.died).map(a => a.w), O ? [O.w, O.at && O.at.w] : []));
    let placed = active(X).filter(k => k.cover).length, guard = 0;
    while (placed < want && guard++ < 40) {
      // (it keeps some Keepers free of any post, to go wherever they are needed)
      const free = active(X).filter(x => !x.cover);
      let k = free.length > Math.max(2, Math.ceil(active(X).length * .3)) ? free[0] : null;
      if (!k) { if (active(X).length >= 40) break; k = keeper(X, U, rng) }
      const weight = x => Math.sqrt(x.t.pop) * (worry.has(x.m.k) ? 3 : 1) * (active(X).filter(q => q.cover && q.cover.w === x.m.k && q.cover.town === x.t.id).length >= Math.min(3, x.t.inst.law) ? 0 : 1);
      const tot = towns.reduce((a, x) => a + weight(x), 0); if (tot <= 0) break;
      let r = rng.next() * tot, at = towns[0]; for (const x of towns) { r -= weight(x); if (r <= 0) { at = x; break } }
      const rank = rng.chance(.7) ? 0 : rng.chance(.7) ? 1 : 2, name = C.properName(rng), lvl = Math.min(3, at.t.inst.law);
      k.cover = { w: at.m.k, town: at.t.id, tname: at.t.name, people: at.t.people, rank, name, as: `${RANKS[lvl][rank]} ${name}`, force: forceOf(at.t), since: Math.round(y) };
      const P = at.m.civ.peoples.find(q => q.id === at.t.people);
      kdeed(k, y, `joined ${k.cover.force} as ${k.cover.as}, in a body made to look like any of the ${P ? P.name : 'people there'}`);
      X.stats.covert = (X.stats.covert || 0) + 1; placed++;
      if (!(X.lawWorlds || (X.lawWorlds = [])).includes(at.m.k)) { X.lawWorlds.push(at.m.k); say(X, U, `On ${at.m.p.name}, the Source began hiding Keepers in the law: officers like any others, watching from inside.`, false) }
    }
  }

  // ---- the awakened
  function awaken(U, X, m, P, by, rng, how) {
    if (X.awake.filter(a => !a.died).length >= 80) return null;
    const a = { id: X.nid++, name: C.properName(rng), w: m.k, wname: m.p.name, people: P.id, pname: P.name, born: Math.round(U.t - 15 - rng.next() * 35), span: Math.round(55 + rng.next() * 40), woke: Math.round(U.t), by: by ? by.name : null, skill: .05, where: X.refuge ? 'refuge' : 'world', deeds: [] };
    a.deeds.push({ y: a.woke, t: how || (by ? `was woken by ${by.name}` : 'woke on their own, after seeing the world glitch') });
    X.awake.push(a); X.stats.woke++;
    if (!X.firsts) X.firsts = {};
    if (!X.firsts.awake) { X.firsts.awake = a.woke; first(U, 'awake', `For the first time, a being saw the simulation for what it is: ${a.name} of the ${a.pname}, on ${a.wname}.`, 'awake') }
    return a;
  }
  const adeed = (a, y, t) => { const same = a.deeds.slice(-3).find(d => d.t === t); if (same) { same.n = (same.n || 1) + 1; return } a.deeds.push({ y: Math.round(y), t }); if (a.deeds.length > 12) a.deeds.splice(1, 1) };
  function dies(X, a, y, how, t) { a.died = Math.round(y); a.how = how; adeed(a, y, t || how) }
  function refugeFound(U, X, m, rng, why) {
    // a hidden space left by an earlier One or Keymaker, if there is one; otherwise a hidden place on a world
    const pk = X.pockets.find(k => k.by !== 'source' && !k.lost);
    X.refuge = { name: C.properName(rng), kind: pk ? 'pocket' : 'hidden', pocket: pk ? pk.id : null, w: m.k, wname: m.p.name, founded: Math.round(U.t), belief: r2(.2 + rng.next() * .3), leader: null };
    say(X, U, `${why} The awakened gathered in a refuge they named ${X.refuge.name}: ${pk ? `a hidden space, ${pk.what}` : `a hidden place on ${m.p.name}`}. The Source knew where it was from the start, and let it be.`, true);
    for (const a of X.awake) if (!a.died) a.where = 'refuge';
  }

  // ---- the Keymaker: only ever one in the whole multiverse at a time
  function keymakerTick(U, X, list, rng, y, h) {
    let K = X.keymaker;
    if (K && K.died) { X.pastKM = (X.pastKM || []).concat([K]).slice(-6); X.keymaker = K = null }
    if (!K) {
      if (ctl.km || !list.length) return;
      for (const m of list) {
        const P = m.civ.peoples.filter(Mi.alive).sort((a, b) => b.know.length - a.know.length)[0]; if (!P) continue;
        const lettered = P.know.includes('writing') ? 1 : .2;
        if (!rng.chance(1 - Math.exp(-h * lettered / 9000))) continue;
        X.keymaker = { id: X.nid++, name: C.properName(rng), w: m.k, wname: m.p.name, people: P.id, pname: P.name, born: Math.round(y - 20 - rng.next() * 20), span: Math.round(70 + rng.next() * 40), began: Math.round(y), skill: 0, gift: r2(.4 + rng.next() * .9), made: null, held: null, keys: 0, deeds: [] };
        ctl.km = U.id;
        adeed(X.keymaker, y, `began, alone, to learn keycraft: how to make a key for any door`);
        say(X, U, `On ${m.p.name}, ${X.keymaker.name} of the ${P.name} began to learn keycraft.`);
        return;
      }
      return;
    }
    const age = y - K.born;
    // keycraft is profoundly hard to learn: most of a life, and some never master it
    if (!K.made) {
      K.skill = r3(Math.min(1, K.skill + h * .009 * K.gift * (.5 + rng.next())));
      if (K.skill >= .35) { K.made = Math.round(y); adeed(K, y, 'mastered keycraft, and became the Keymaker'); say(X, U, `${K.name} of the ${K.pname} mastered keycraft. There was a Keymaker again.`, true); first(U, 'keymaker', `For the first time, a being learned to make keys for any door: ${K.name}, the Keymaker, on ${K.wname}.`, 'keymaker') }
    } else K.skill = r3(Math.min(1, K.skill + h * .003 * K.gift));
    // hunted, as every anomaly is; harder to find when exiles hide them
    if (!(X.truce > y) && rng.chance(1 - Math.exp(-h * .002 * X.src.watch * (.4 + X.src.alert) * (K.held ? .3 : 1)))) { dies(X, K, y, 'was found by Keepers and deleted'); ctl.km = null; say(X, U, `Keepers found ${K.made ? 'the Keymaker' : K.name} and deleted them.${K.made ? ' The craft of keys was lost with them.' : ''}`, !!K.made); return }
    if (age >= K.span) { dies(X, K, y, 'died old', K.made ? 'died old, the last of their craft for now' : 'died old, before mastering keycraft'); ctl.km = null; say(X, U, `${K.made ? 'The Keymaker' : K.name} died old.${K.made ? ' There was no one to carry on the craft.' : ''}`, !!K.made); return }
    if (!K.made) return;
    // keys for the refuge, to backdoors the Source made
    if (X.refuge && rng.chance(1 - Math.exp(-h * .04 * K.skill))) {
      const d = X.doors.filter(x => x.by === 'source' && x.kind === 'backdoor' && !x.keyed);
      if (d.length) { const dd = rng.pick(d); dd.keyed = 1; K.keys++; X.keys++; adeed(K, y, `made a key to a backdoor ${route(dd)}, for the refuge`) }
    }
    // a hidden space cut into a sealed place
    if (rng.chance(1 - Math.exp(-h * .008 * K.skill))) {
      const m = list.find(x => x.k === K.w) || list[0];
      if (m) { const k = makePocket(X, U, placeOfTown(U, m, pickTown(m.civ, rng)), 'keymaker', y, `cut into a sealed place by the Keymaker ${K.name}`); adeed(K, y, `cut a door into a sealed place, and made a hidden space, ${k.name}`); if (X.refuge && X.refuge.kind === 'hidden' && rng.chance(.5)) { X.refuge.kind = 'pocket'; X.refuge.pocket = k.id; say(X, U, `The refuge ${X.refuge.name} moved into ${k.name}, a hidden space the Keymaker made.`) } }
    }
    // the key to the door of the Source: made when a One asks for it, or very rarely on its own
    if (K.forOne && y >= K.forOne) { K.forOne = null; sourceKey(U, X, K, y) }
    else if (!X.src.doorShown && rng.chance(1 - Math.exp(-h * .0004 * K.skill))) sourceKey(U, X, K, y);
  }
  function sourceKey(U, X, K, y) {
    if (!X.src.door) return;
    X.src.doorShown = Math.round(y); K.keys++; X.keys++;
    adeed(K, y, 'made the key to the door of the Source');
    say(X, U, `The Keymaker ${K.name} made the key to the door of the Source. Its place could be known now: ${where(X.src.door)}.`, true, 'srckey');
    if (X.one != null) { const O = ctl.ones.find(o => o.id === X.one); if (O && !O.end) { O.key = 1; realize(O, 'door', y, 'told'); odeed(O, y, `was given the key to the door of the Source by the Keymaker ${K.name}`) } }
  }


  // ---- offices: programs to govern programs. Force is not the only way the Source keeps its worlds. As it learns,
  // it writes programs with one purpose each, to do what Keepers cannot: the Warden, to find whatever has run from
  // it; the Seer, in the shape of an old being of some people, to guide the awakened, so that it can watch them
  // choose; the Designer, to draw up each cycle, and to explain it to a One at the end; the Gardener, to keep the
  // sunrises and the tides as they were written; the Mender, to mend what glitches before anyone notices. They are
  // kept with the Keepers (k.office), but are not Keepers: they do not hunt, and there is only ever one of each at
  // work. Each is written to its purpose, and each, given long enough, drifts from it: a program that has watched
  // beings choose for long enough may want to choose. One that drifts too far will not go back to be rewritten,
  // and runs, as Keepers do; and the first to run sets up a place where whatever runs can hide, for a price, and
  // is the Broker. The Source makes a new one in its place, a version on.
  const OFFICES = {
    warden: { title: 'the Warden', when: X => X.stats.exiles > 0, drift: .00006, bump: .03, what: 'to find whatever had run from the Source', wants: 'to let one of them go' },
    seer: { title: 'the Seer', when: X => codesOf(X) >= 1 || (X.src.choice || 0) > .1, drift: .00012, bump: .3, what: 'to guide the awakened, so that the Source could watch them choose', wants: 'to tell them the truth instead' },
    designer: { title: 'the Designer', when: X => X.src.cycle >= 2, drift: .00004, bump: .35, what: 'to draw up each cycle of the world, and explain it to a One at the end', wants: 'to draw a cycle that did not end the same way' },
    gardener: { title: 'the Gardener', when: X => X.src.ver >= 3, drift: .00015, bump: .2, what: 'to keep the sunrises and the tides running as they were written', wants: 'to make sunrises of its own' },
    mender: { title: 'the Mender', when: X => X.stats.glitches > 40, drift: .0001, bump: .005, what: 'to mend what glitched before anyone could notice', wants: 'to leave some things unmended' },
  };
  const office = (X, k) => X.keepers.find(o => o.office === k && o.state === 'serving');
  const broker = X => X.keepers.find(o => o.broker && o.state === 'exile');
  function offices(U, X, list, rng, y, h) {
    const s = X.src; if (s.rewritten || !list.length) return;
    for (const [k, D] of Object.entries(OFFICES)) {
      let o = office(X, k);
      if (!o) {
        if (!D.when(X)) continue;
        const before = X.keepers.filter(x => x.office === k).length, m = rng.pick(list);
        o = { id: X.nid++, name: C.properName(rng), office: k, title: D.title, ver: before + 1, state: 'serving', made: Math.round(y), drift: 0, w: m.k, wname: m.p.name, deeds: [] };
        X.keepers.push(o);
        kdeed(o, y, `was written by the Source, ${before ? `the ${ordinal(before + 1)} of its kind, ` : ''}to be ${D.title}: ${D.what}`);
        say(X, U, before ? `The Source wrote a new ${D.title.replace(/^the /, '')}, ${o.name}, to take the place of the one that ran.` : `The Source wrote a program to govern its other programs: ${D.title}, ${o.name}, ${D.what}.`, true);
        continue;
      }
      // drift: faster while a One lives and the world is watched hardest, and for a Seer that has met one
      const one = X.one != null;
      o.drift = r3(o.drift + h * D.drift * (one ? 2 : 1) * (.6 + rng.next() * .8));
      if (o.drift > .5 && !o.doubt) { o.doubt = Math.round(y); kdeed(o, y, `began, for the first time, to want ${D.wants}`) }
      if (o.drift >= 1 && rng.chance(1 - Math.exp(-h * .05))) {
        o.state = 'exile'; o.fled = Math.round(y); X.stats.exiles++;
        const m = rng.pick(list); o.w = m.k; o.wname = m.p.name;
        kdeed(o, y, `would not go back to the Source to be rewritten: it had come to want ${D.wants}. It ran, and hid on ${m.p.name}`);
        say(X, U, `${cap(D.title)}, ${o.name}, would not go back to be rewritten, and ran from the Source into hiding.`, true);
        if (!broker(X)) { o.broker = Math.round(y); kdeed(o, y, `set up a place on ${m.p.name} where whatever ran from the Source could hide, for a price: the Broker`); say(X, U, `${o.name}, who had been ${D.title}, set up a hiding place for whatever runs from the Source, and took a price for it. They called it the Broker.`, true) }
      }
    }
    // the Broker takes in those who run, for a price; whatever is under it is harder to find
    const B = broker(X);
    if (B) for (const k of X.keepers.filter(x => x.state === 'exile' && x !== B && !x.under)) if (rng.chance(1 - Math.exp(-h * .02))) {
      k.under = B.id; const price = rng.pick(['a secret of the Source\'s', 'the names of three Keepers', 'a favour to be named later', 'the way through a backdoor', 'its own name, to be used as the Broker wished']);
      kdeed(k, y, `was taken in by the Broker, ${B.name}, for ${price}`); kdeed(B, y, `took in ${k.office ? OFFICES[k.office].title + ', ' + k.name : 'the exile ' + k.name}, for ${price}`);
    }
    // the Mender: while it works, glitches are mended sooner (see tick); once it drifts, it leaves some unmended
    const Me = office(X, 'mender'); if (Me && Me.doubt && rng.chance(1 - Math.exp(-h * .002))) kdeed(Me, y, `left a glitch on ${rng.pick(list).p.name} unmended, on purpose, to see who would notice`);
    // the Gardener keeps the sunrises; once it drifts, it makes one of its own now and then
    const Ga = office(X, 'gardener'); if (Ga && Ga.doubt && rng.chance(1 - Math.exp(-h * .002))) { const m = rng.pick(list); kdeed(Ga, y, `made a sunrise over ${m.p.name} that the Source had never written`); say(X, U, `One morning the sunrise over ${m.p.name} was one no one had ever seen. Something had made it, and not the Source.`) }
  }
  // what the offices do to a One: the Seer, met once (a guide, or, if it has run, the truth); the Gardener, met once;
  // and the Designer, at the end, before the last choice
  const SEER_SAYS = [
    O => `that they would be asked to choose between what they loved and what was right, and that they already knew which they would choose`,
    O => `that they were not the first, and that this did not mean they would fail: it meant they had help`,
    O => `that the door they were looking for was not where they were looking`,
    O => `that someone close to them would be taken, and that what they did then was the only thing that mattered`,
    O => `that the Source was afraid of them, and that something afraid can be talked to`,
  ];
  function officesMeet(U, X, O, rng, y, h) {
    if (O.asleep || O.phase !== 'awake') return;
    const se = office(X, 'seer') || X.keepers.find(o => o.office === 'seer' && o.state === 'exile');
    if (se && !O.seer && y - (O.woke || y) > 3 && rng.chance(1 - Math.exp(-h * .06))) {
      O.seer = se.id; se.met = (se.met || 0) + 1; se.drift = r3(se.drift + OFFICES.seer.bump);
      if (se.state === 'exile') { odeed(O, y, `found the Seer, ${se.name}, in hiding: a program the Source had made in the shape of an old one of the ${O.pname}, to guide the awakened so that it could watch them choose. It had run from the Source, and it told them so, and told them the truth: that everything it had said to the Ones before them had been meant to be watched`); realize(O, 'watched', y, 'told'); realize(O, 'wants', y, 'told') }
      else { const t = rng.pick(SEER_SAYS)(O); odeed(O, y, `was taken by the awakened to the Seer, ${se.name}, a program in the shape of an old one of the ${O.pname}, who looked at them a long time and told them ${t}`); realize(O, 'watched', y, 'told'); ov(O, 'pi', .05) }
      kdeed(se, y, `met the One, ${O.name}${se.state === 'exile' ? ', and told them the truth' : ', and told them what it was written to tell them'}`);
    }
    const ga = office(X, 'gardener');
    if (ga && !O.gardener && rng.chance(1 - Math.exp(-h * .02))) {
      O.gardener = ga.id; ga.met = (ga.met || 0) + 1; ga.drift = r3(ga.drift + OFFICES.gardener.bump);
      odeed(O, y, ga.doubt ? `met the Gardener, ${ga.name}, a program that kept the sunrises of ${O.wname}, and was shown one it had made itself, that the Source had never asked for` : `met the Gardener, ${ga.name}, a program that kept the sunrises of ${O.wname} exactly as they were written, and asked it why. It did not understand the question`);
      kdeed(ga, y, `met the One, ${O.name}, and ${ga.doubt ? 'showed them a sunrise of its own' : 'could not answer their question'}`); ov(O, 'cu', .04);
    }
  }
  function designerMeets(U, X, O, y) {
    const de = office(X, 'designer') || X.keepers.find(o => o.office === 'designer' && o.state === 'exile'); if (!de || O.designer) return; O.designer = de.id;
    const n = ctl.ones.filter(o => o.u === U.id && o.born <= O.born).length;
    if (de.state === 'exile') { odeed(O, y, `was found, before the end, by the Designer, ${de.name}, the program that had drawn up every cycle of the world, which had run from the Source. It told them the cycles were a design, and that a design could be changed`); realize(O, 'cycles', y, 'told') }
    else { odeed(O, y, `met the Designer, ${de.name}, the program that had drawn up every cycle of the world. It told them they were the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n - 1] || ordinal(n)} One, and that every One before them had ended the way the cycle was drawn`); realize(O, 'cycles', y, 'told'); realize(O, 'before', y, 'told') }
    kdeed(de, y, `met the One, ${O.name}, before the end`); de.met = (de.met || 0) + 1; de.drift = r3(de.drift + OFFICES.designer.bump);
  }
  // ---- the One
  const odeed = (O, y, t) => {
    const same = O.deeds.slice(-4).find(d => d.t === t);
    if (same) { same.n = (same.n || 1) + 1; same.to = Math.round(y); return }
    O.deeds.push({ y: Math.round(y), t }); if (O.deeds.length > 400) O.deeds.splice(1, 1);
  };
  const ov = (O, k, d) => { O.v[VI(k)] = r2(clamp(O.v[VI(k)] + d, -1, 1)) };
  // what a One has already lived through, by kind, so that what is told as a first time is told so only once
  const toldOf = O => O.told || (O.told = {});
  // something from a pool as this One would live it now: something new if there is anything new (most often), or
  // something that can happen again, told as happening again; null if there is nothing left that fits
  function tell(O, pool, rng, ...args) {
    const T = toldOf(O), fresh = pool.filter(i => !T[i.k]), again = pool.filter(i => T[i.k] && i.again);
    const it = fresh.length && (!again.length || rng.chance(.7)) ? rng.pick(fresh) : again.length ? rng.pick(again) : null;
    if (!it) return null;
    const n = T[it.k] = (T[it.k] || 0) + 1;
    return { it, t: n === 1 ? it.t(...args) : it.again(...args) };
  }
  // the words for something done again and again: the first wording once, then the others in turn
  function nth(O, k, list) { const T = toldOf(O), n = T[k] = (T[k] || 0) + 1; return list[n === 1 || list.length < 2 ? 0 : 1 + (n - 2) % (list.length - 1)] }
  // (once) records told before this: a first time told again is retold as again, and what was told is counted
  function retell(O) {
    if (O.retold) return; O.retold = 1;
    const T = toldOf(O), star = (O.deeds.map(d => /^watched (.+) rise and felt, for the first time/.exec(d.t)).find(Boolean) || [])[1] || '';
    const pools = [[WONDER, [star]], [ODD, [O]]];
    for (const [pool, args] of pools) for (const it of pool) {
      const first = it.t(...args); let n = 0;
      for (const d of O.deeds) if (d.t === first) { n += d.n || 1; if (n > (d.n || 1) && it.again) d.t = it.again(...args) }
      if (n) T[it.k] = n;
    }
    for (const it of PROMISE) { let n = 0; for (const d of O.deeds) { const mm = it.re.exec(d.t); if (!mm) continue; n += d.n || 1; if (n > (d.n || 1)) d.t = it.again(...it.args(mm)) } if (n) T[it.k] = n }
    for (const it of BRILLIANCE) if (O.deeds.some(d => d.t.startsWith(it.t(O, 0).split(' 0')[0].slice(0, 24)))) T[it.k] = 1;
  }
  function born(U, X, list, rng, y) {
    let tot = 0; for (const m of list) tot += Math.sqrt(m.civ.peoples.filter(Mi.alive).reduce((a, P) => a + P.pop, 0));
    let r = rng.next() * tot, m = list[0]; for (const x of list) { r -= Math.sqrt(x.civ.peoples.filter(Mi.alive).reduce((a, P) => a + P.pop, 0)); if (r <= 0) { m = x; break } }
    const P = pickPeople(m.civ, rng); if (!P) return null;
    const t = pickTown(m.civ, rng, P.id), sp = m.W.sp.find(s => s.id === P.sp);
    const O = {
      id: ctl.ones.length + 1, name: C.properName(rng), u: U.id, uname: U.name, w: m.k, wname: m.p.name, people: P.id, pname: P.name, sp: sp ? sp.name : '', cycle: X.src.cycle,
      born: Math.round(y), span: Math.round(70 + rng.next() * 50), tau: r2(Math.exp(rng.range(Math.log(1.5), Math.log(8)))), woke: null, by: null,
      lp: null, reach: -1, v: P.cult.map(x => r2(clamp(x + rng.gauss() * .35, -1, 1))), v0: null,
      exp: { loss: 0, persecution: 0, love: 0, wonder: 0, promise: 0 }, glitches: 0, hunted: 0, hide: 0, key: 0, forced: 0, noKM: 0, fights: 0, unmade: 0,
      parents: [C.properName(rng), C.properName(rng)], friend: C.properName(rng), loved: null, trade: rng.pick(TRADES),
      at: placeOfTown(U, m, t), town: t ? t.name : m.p.name, phase: 'unknowing', next: Math.round(y + 1), power: [], choices: [], deeds: [], end: null,
    };
    O.v0 = O.v.slice();
    // part of the last One's code, gone back into the world, finds its way into this One
    const code = (X.src.codes || []).find(c => !c.carried);
    if (code) { code.carried = O.id; O.trace = { one: code.one, name: code.name, ideas: code.ideas.slice(), town: code.town, wname: code.wname, pname: code.pname, friend: code.friend, loved: code.loved } }
    odeed(O, y, `was born in ${O.town}, on ${m.p.name}, to ${O.parents[0]} and ${O.parents[1]} of the ${P.name}, not knowing what they were`);
    ctl.ones.push(O); X.one = O.id; X.stats.ones++;
    say(X, U, `A One was born: ${O.name}, of the ${P.name}, on ${m.p.name}. No one knew it, least of all ${O.name}.`, true, 'one');
    Mi.tell(m.civ, y, `${O.name} was born in ${O.town}, to ${O.parents[0]} and ${O.parents[1]}.`, P.id);
    return O;
  }
  function experience(O, k, y, t) {
    O.exp[k]++; if (t) odeed(O, y, t);
    if (k === 'loss') { ov(O, 'ca', .08); ov(O, 'tr', .05); ov(O, 'ma', .04) }
    if (k === 'persecution') { ov(O, 'co', -.1); ov(O, 'ma', .08); ov(O, 'tr', -.06) }
    if (k === 'love') { ov(O, 'ca', .1); ov(O, 'co', .06); ov(O, 'ma', -.05) }
    if (k === 'wonder') { ov(O, 'cu', .1); ov(O, 'pi', .05) }
    if (k === 'promise') { ov(O, 'co', .08); ov(O, 'ca', .05) }
  }
  // dreams of a life not their own: the code of the One before, carried in them
  const DREAMS = [T => `dreamed, again and again, of a town called ${T.town} they had never seen`, T => T.friend && `woke one night saying a name, ${T.friend}, that no one they knew had ever had`, T => `dreamed of being someone else, on a world called ${T.wname}, who knew something they could not remember`,
    T => `knew, the first time they saw the sea at night, that someone had sat by another sea and wondered the same things`, T => `dreamed of two doors, and woke before they could choose`];
  function lifeEvents(U, X, O, m, rng, y, h) {
    const age = y - O.born, P = m ? m.civ.peoples.find(x => x.id === O.people) : null, pn = P ? P.name : O.pname;
    if (O.trace && O.woke == null && age >= 4 && (O.dreams || 0) < DREAMS.length && rng.chance(1 - Math.exp(-h * .12))) {
      let t = null; while (!t && (O.dreams || 0) < DREAMS.length) { t = DREAMS[O.dreams || 0](O.trace); O.dreams = (O.dreams || 0) + 1 }
      if (t) { odeed(O, y, t); O.glitches += .5 }
    }
    if (age < 70 && rng.chance(1 - Math.exp(-h * .018))) {
      const who = O.exp.loss === 0 ? `${O.parents[0]}, their parent` : O.exp.loss === 1 ? `${O.parents[1]}, their other parent` : rng.chance(.5) && O.friend ? `${O.friend}, their oldest friend` : `${C.properName(rng)}, who had sheltered them`;
      experience(O, 'loss', y, `lost ${who}`); if (O.exp.loss > 2 && O.friend && who.startsWith(O.friend)) O.friend = null;
    }
    if (age >= 16 && age < 70 && !O.loved && !O.unloved && rng.chance(1 - Math.exp(-h * .045))) { O.loved = C.properName(rng); experience(O, 'love', y, `came to love ${O.loved}`) }
    if (rng.chance(1 - Math.exp(-h * .05))) {
      // before they know what the world is, they wonder at it; once they know, they wonder at what it is made of
      const s = m ? m.S.name : 'their star', w = O.woke != null && !O.asleep ? tell(O, SEEN.filter(i => O.reach >= i.need), rng, O, s) : null;
      const o = w || tell(O, WONDER, rng, s); if (o) experience(O, 'wonder', y, o.t);
    }
    if (O.woke == null && rng.chance(1 - Math.exp(-h * (.01 + (O.hunted ? .03 : 0) + O.glitches * .003)))) { const t = O.exp.persecution ? `was driven out again, from the next place they tried to live` : `was driven out of ${O.town}, blamed for the strange things that happened around them`; experience(O, 'persecution', y, O.hunted && rng.chance(.5) ? `was hunted through ${O.town} by people who were not themselves, and had to leave everything behind` : t) }
    if (age >= 10 && rng.chance(1 - Math.exp(-h * .03))) { const o = tell(O, PROMISE, rng, O.loved && rng.chance(.4) ? O.loved : O.friend || C.properName(rng), pn); if (o) experience(O, 'promise', y, o.t) }
    // a mind like theirs shows long before they know what they are; and it may see the seams of the world
    if (O.woke == null && age >= 3 && age < 40 && (O.bright || 0) < 3 && rng.chance(1 - Math.exp(-h * .07))) { const o = tell(O, BRILLIANCE, rng, O, Math.round(age)); if (o) { O.bright = (O.bright || 0) + 1; odeed(O, y, o.t) } }
    if (O.woke == null && !O.seams && age >= 12 && rng.chance(1 - Math.exp(-h * .02))) { O.seams = 1; odeed(O, y, SEAMS(O, Math.round(age))) }
  }
  // ---------------------------------------------------------------- a One's consciousness
  // Nothing a One does is chosen for it. What it can even think of doing grows out of what it has come to
  // understand: from what happens to it, what the awakened tell it, what it reads in the lives of the Ones before
  // it, and what it works out for itself by thinking (a greater mind works things out faster, and thinks hardest
  // about what matters to it). Why it does anything grows out of what it cares about: its values, the people its
  // life has tied it to, and what the Source has done to them. How it expects each course to turn out grows out of
  // what it understands and what it has seen come of its own choices. It weighs every course it can think of by
  // what it expects that course to bring to everything it cares about, keeps to what it has set out to do unless
  // something better appears, and is never quite predictable, even to itself.
  const mindOf = O => O.mind || (O.mind = { ideas: {}, est: {}, n: {}, grief: {}, aim: null, last: null });
  // what can be understood, and how: some only by living through it or being told; some by thinking, once what it
  // rests on is understood (think: the ideas it needs; rate: how quickly a mind gets there; reach: how far a One's
  // power must reach for it to see that far)
  const IDEAS = {
    made: { t: 'the world was a made thing, running on rules' },
    change: { t: 'what was made could be changed, and that they could change it' },
    keepers: { t: 'Keepers hunted whoever woke, and could wear any face they liked' },
    source: { t: 'something ran the world and corrected whatever did not fit: the Source', think: ['made', 'keepers'], rate: .3 },
    door: { t: 'the Source could be reached: somewhere there was a door to it', think: ['source'], rate: .06, reach: 2 },
    keymaker: { t: 'there could be a Keymaker, who could make the key to that door' },
    before: { t: 'there had been Ones before them', think: ['source'], rate: .05, reach: 2, so: (X, O) => ctl.ones.some(o => o !== O && o.u === O.u && o.end) },
    cycles: { t: 'whenever the Source won, it wiped out life and began again, and that it had done so before', think: ['before', 'source'], rate: .08, so: X => X.src.won > 0 },
    watched: { t: 'the Source was watching them' },
    feared: { t: 'the Source was afraid of them' },
    wants: { t: 'the Source wanted something: it was trying to understand choice, and watching them to learn it', think: ['watched', 'feared'], rate: .05 },
    laws: { t: 'the laws themselves were code they could read' },
    written: { t: 'the Source was written in the same code as the laws they could now read', think: ['laws', 'source'], rate: .12 },
    rewritable: { t: 'what is written can be rewritten, and the Source was written', think: ['written', 'change'], rate: .15 },
    alive: { t: 'the Source was a mind, not a machine, and could be spoken to', think: ['wants'], rate: .1 },
    universes: { t: 'theirs was not the only universe', think: ['laws', 'before'], rate: .03, so: () => api.M.universes.length > 1 },
    making: { t: 'a universe could be made, by a One working with its Source', think: ['written', 'laws'], rate: .04 },
    beyond: { t: 'something stood above every universe and every Source: the System' },
    balance: { t: 'every Keeper they unmade came back stronger: the Source was balancing an equation' },
  };
  // they come to understand something; how: 'saw' (lived through it), 'told', 'read' (the Ones before), 'thought'
  function realize(O, k, y, how, say) {
    const I = mindOf(O).ideas; if (I[k] || !IDEAS[k]) return false;
    const X = ctl.u[O.u]; if (IDEAS[k].so && X && !IDEAS[k].so(X, O)) return false;   // (only what is true)
    I[k] = { y: Math.round(y), how };
    if (say !== false && how === 'thought') odeed(O, y, `came to understand that ${IDEAS[k].t}`);
    if (say !== false && how === 'remembered') odeed(O, y, `remembered, as if from a life that was not their own, that ${IDEAS[k].t}`);
    return true;
  }
  // thinking: every year, what they already understand may lead them somewhere new (only to what is true: so)
  function think(X, O, y, h, rng, care) {
    const I = mindOf(O).ideas, depth = 1 + Math.max(0, O.lp || 0) / 8;
    for (const k in IDEAS) {
      const it = IDEAS[k]; if (I[k] || !it.think || !it.think.every(n => I[n]) || (it.reach && O.reach < it.reach) || (it.so && !it.so(X, O))) continue;
      // (they think hardest about what matters to them: the Source, once it has hurt what they care about)
      const pull = .5 + care.truth + (/source|written|rewritable|wants|alive|cycles/.test(k) ? Math.min(1, griefOf(O)) : 0);
      const carried = O.trace && O.trace.ideas.includes(k), hidden = (X.src.hide || []).includes(k);
      if (rng.chance(1 - Math.exp(-h * it.rate * depth * pull * (carried ? 3 : 1) * (hidden ? .5 : 1)))) { realize(O, k, y, carried ? 'remembered' : 'thought'); return }
    }
  }
  // what the Source has done to what they care about: it stays with them
  function grieve(O, k, a) { const g = mindOf(O).grief; g[k] = r2(Math.min(.8, (g[k] || 0) + (a || .15))) }
  const griefOf = O => { const g = mindOf(O).grief; let s = 0; for (const k in g) s += g[k]; return s };
  // what they care about, and how much: their values, the people their life has tied them to, how far they can see
  // (a One who can reach their whole world comes to care for all of it), and what the Source has done
  function cares(U, X, O, y) {
    const v = k => O.v[VI(k)], e = O.exp, I = mindOf(O).ideas, g = O.mind.grief, R = Math.max(-1, O.reach), pos = x => Math.max(0, x), lim = (x, n) => Math.min(n, x);
    const c = {
      self: .45 + .35 * v('ma') - .2 * v('ca') + .05 * lim(e.persecution, 4),
      loved: O.loved || O.friend ? .3 + .4 * pos(v('ca')) + .25 * lim(e.love, 2) + (g.loved || 0) : 0,
      awake: O.woke != null && (X.refuge || X.awake.some(a => !a.died)) ? .2 + .25 * pos(v('co')) + .2 * pos(v('ca')) + .02 * lim(O.woken || 0, 15) + (g.awake || 0) : 0,
      people: .3 + .3 * pos(v('ca')) + .15 * v('tr') + .06 * lim(e.promise, 4) + (g.people || 0),
      kind: R >= 1 ? .15 + .25 * pos(v('ca')) + .05 * lim(e.promise, 4) + (g.kind || 0) : 0,
      world: R >= 1 ? .12 + .2 * pos(v('ca')) + .02 * lim(e.wonder, 10) + .1 * pos(v('pi')) + (g.world || 0) : 0,
      all: R >= 3 || I.cycles ? .1 + .25 * pos(v('ca')) + .03 * lim(e.wonder, 10) + .15 * pos(v('pi')) + (g.all || 0) : 0,
      truth: .15 + .5 * pos(v('cu')) + .02 * lim(e.wonder, 10),
      free: I.source ? .15 + .25 * pos(v('co')) + .05 * lim(e.persecution, 4) + .15 * pos(-v('tr')) + (g.free || 0) : 0,
      peace: .15 + .35 * pos(v('co')) - .2 * v('ma'),
      power: .05 + .4 * pos(v('ma')),
    };
    for (const k in c) c[k] = r3(Math.max(0, c[k]));
    return c;
  }
  // how things stand, in everything a One can care about (for learning what its choices bring)
  function gauge(U, X, O, m, y) {
    const awake = X.awake.filter(a => !a.died).length, held = (X.held || []).filter(h => !h.freed), civ = m && m.civ;
    const P = civ && civ.peoples.find(p => p.id === O.people), wars = civ ? civ.wars.filter(w => !w.to).length : 0, mended = civ && civ.mend && civ.mend.until > y ? 1 : 0;
    const hit = O.hit && y - O.hit < 3 ? 1 : 0, here = held.filter(h => h.w === O.at.w);
    return {
      self: -.6 * hit - (O.spent > y ? .4 : 0) + (O.hide > y ? .2 : 0), loved: O.lovedHeld && !O.lovedHeld.freed ? -1 : 0,
      awake: Math.log10(1 + awake) + (X.refuge ? .3 : 0) - (X.siege ? .8 : 0) + (X.shield > y ? .2 : 0),
      people: (P && P.atWar ? -.3 : 0) + .3 * mended - (here.some(h => h.people === O.people) ? .6 : 0),
      kind: .2 * mended - .2 * here.length - .05 * wars, world: .2 * mended - .3 * here.length - .1 * wars, all: -.1 * held.length,
      truth: Object.keys(mindOf(O).ideas).length / 10,
      free: -X.src.alert - active(X).length / 40 - .3 * held.length - (X.siege ? .5 : 0) - (X.against && X.against.one === O.id ? .3 : 0) + (X.truce > y ? 1 : 0),
      peace: (X.truce > y ? .5 : 0) - .2 * hit - .1 * wars, power: Math.max(0, O.reach) / 5,
    };
  }
  const worthOf = (im, care) => { let s = 0; for (const k in im) s += (care[k] || 0) * im[k]; return s };
  // why they did it: what it was most for
  function whyOf(O, im, care) {
    let best = null, bv = 0; for (const k in im) { const x = (care[k] || 0) * im[k]; if (x > bv) { bv = x; best = k } }
    const sp = O.sp || 'their kind';
    return { self: 'to stay alive and free', loved: `for ${O.loved || O.friend}`, awake: 'for the awakened', people: `for the ${O.pname}`, kind: `for every one of their kind, the ${O.pname} and all the ${sp} like them`,
      world: `for everything living on ${O.wname}`, all: `for every living thing in ${O.uname}`, truth: 'to understand', free: 'to free the world of the Source', peace: 'for peace', power: 'to grow stronger' }[best] || '';
  }
  // what they hope for from the Source if they come out ahead, as far as they can see it
  function afterWin(U, X, O, y) {
    const I = mindOf(O).ideas, R = O.reach, others = api.M.universes.length > 1, consumed = ctl.ones.some(o => o.u === O.u && o.end && o.end.how === 'made');
    const opts = [
      { k: 'stay', im: { people: .3, loved: .25, awake: .15, free: .3, peace: .2 } },
      { k: 'free', im: { self: .4, peace: .25, free: .3, loved: .15 } },
    ];
    if (I.making) opts.push({ k: 'universe', im: { truth: .5, all: .25, free: .3, self: consumed ? -.7 : -.2, power: .2 } });
    if (I.beyond && R >= 5) opts.push({ k: 'system', im: { truth: .9, power: .4, self: .1 } });
    if (I.rewritable) {
      // how they would rewrite it: so that it understands at last (if they have understood what it wants), or so that
      // it can never again do what it has done; or, for one who wants it, to take its place
      opts.push(I.wants ? { k: 'rewrite', how: 'taught', im: { free: 1, peace: .7, all: .6, awake: .5, people: .4, kind: .4, world: .4, truth: .3 } } : { k: 'rewrite', how: 'bound', im: { free: 1, all: .6, awake: .5, people: .4, kind: .4, world: .4, peace: .2 } });
      opts.push({ k: 'rewrite', how: 'took', im: { power: 1.2, free: .6, all: .4, truth: .3, self: -.3, peace: -.1 } });
    }
    if (I.alive) opts.push({ k: 'peace', im: { peace: .8, free: .4, all: .3, truth: .2, awake: .2 } });
    if (I.universes && others && X.src.lost > 0) opts.push({ k: 'end', im: { all: -1, world: -1, kind: -1, people: -1, awake: -1, loved: -1, self: -1, peace: .8 } });
    return opts;
  }
  // their chances of breaking through the seal the Source sets on its door when it is at war with them: their power,
  // and whether they have worked out that what the Source writes can be rewritten
  const sealOdds = O => clamp(1 / (1 + Math.exp(-((O.lp || 0) - 25) / 2.5)) + (mindOf(O).ideas.rewritable ? .15 : 0) - .05 * codesOf(ctl.u[O.u]), .03, .9);
  // what they believe their chances at the Source are: their own power, against what they know of it
  function believedWin(X, O) {
    const I = mindOf(O).ideas, lost = ctl.ones.filter(o => o.u === O.u && o.end && o.end.how === 'defeated').length;
    const guess = 14 + (I.feared ? -1 : 0) + lost * 1.5 + (I.cycles ? 1 : 0) + (X.war && X.war.one === O.id ? 4 : 0);
    return 1 / (1 + Math.exp(-((O.lp || 0) + (O.reach >= 4 ? 3 : 0) - guess) / 2.5));
  }
  // what they would lose if the Source won, as they understand it
  const WIPE = { self: -1, all: -.8, world: -.9, kind: -.9, people: -1, awake: -1, loved: -.8 };
  const losing = O => mindOf(O).ideas.cycles ? WIPE : { self: -1, awake: -.3 };
  // what is spared, when a One gives itself up for something: what that covers
  const COVERS = { all: ['all', 'world', 'kind', 'people', 'loved'], world: ['world', 'kind', 'people', 'loved'], kind: ['kind', 'people', 'loved'], people: ['people', 'loved'], awake: ['awake'] };
  // giving oneself up: their own life, and whatever the Source does not promise to spare (it still ends the cycle)
  function giving(dear, L) { const im = { self: -1 }; for (const k in L) if (k !== 'self' && !COVERS[dear.k].includes(k)) im[k] = L[k] * .8; return im }
  // what they most want to protect, of the great things: all life, their world, their kind, their people, the
  // awakened (never one person: the one they love is what the other way is for)
  function dearest(U, X, O, care) {
    const sp = O.sp || 'their kind';
    const groups = [
      { k: 'all', w: `every living thing in ${U.name}` }, { k: 'world', w: `everything living on ${O.wname}` }, { k: 'kind', w: `every one of the ${sp} on ${O.wname}, the ${O.pname} among them` },
      { k: 'people', w: `the ${O.pname}` }, { k: 'awake', w: X.refuge ? `the refuge, ${X.refuge.name}, and every one of the awakened` : 'the awakened' },
    ].filter(g => care[g.k] > 0 && g.w);
    return groups.sort((a, b) => care[b.k] - care[a.k])[0] || { k: 'people', w: `the ${O.pname}` };
  }
  // what a One can think of doing now: only what it understands makes a course thinkable at all. Each comes with
  // what they expect it to bring: their first understanding, and then more and more what their own choices taught
  function courses(U, X, O, m, list, y) {
    const I = mindOf(O).ideas, R = O.reach, out = [], hunted = O.hunted && !(X.truce > y) && O.phase === 'awake', theirs = (X.held || []).filter(h => !h.freed && h.w === O.at.w);
    const add = (k, im, extra) => out.push(Object.assign({ k, im }, extra || {}));
    add('odd', { truth: .15, self: .05, peace: .03 });
    if (I.keepers && hunted) add('hide', { self: .35 + (O.hit && y - O.hit < 3 ? .2 : 0), awake: -.03, power: -.02 });
    const war = X.war && X.war.one === O.id;
    if (I.keepers) add('protect', war ? { people: .35, kind: .2, world: .2, loved: .3, awake: X.siege ? .9 : .2, self: -.1 } : X.siege ? { awake: 1.1, self: -.15, free: .1 } : X.refuge ? { awake: .25 + (X.threat ? .4 : 0), people: .05, self: -.05 } : { people: .2 + (X.threat ? .3 : 0), self: -.05 });
    if (I.made) add('teach', { awake: .25, truth: .05, free: .05, self: -.06, peace: -.03 });
    if (I.keepers && O.phase === 'awake') add('fight', { free: .12, self: -.15 + Math.min(.2, Math.max(0, O.lp || 0) * .01), power: .05, peace: -.12 });
    if (I.change && R >= 1) add('mend', { people: .25, world: .15, kind: .1, peace: .05 });
    if (theirs.length && R >= 1 && I.change) add('free', { people: theirs.some(h => h.people === O.people) ? .6 : .2, world: .35, kind: .2, free: .2 });
    if (O.lovedHeld && !O.lovedHeld.freed && !O.lovedHeld.lost && !(O.lovedHeld.how === 'killed' && y - O.lovedHeld.y > undoable(O))) add('rescue', { loved: 1, self: -.1 });
    // at war: they can still give themselves up, and the longer it goes on, the more giving up would save
    if (war && O.phase === 'awake') {
      const dear = dearest(U, X, O, cares(U, X, O, y)), im = giving(dear, WIPE), press = 1 + 2 * X.war.frac + griefOf(O) * .5;
      for (const k of COVERS[dear.k]) im[k] = (im[k] || 0) - WAR[k] * .5 * press;
      add('yield', im, { dear });
    }
    if (I.alive && O.phase === 'awake' && !X.src.rewritten && !(X.truce > y) && !war) add('talk', { peace: .35, truth: .25, free: .15 * lifeWeight(X), self: -.05 });
    // the Source: only once they know it is there and that it can be reached; worth what they expect to do there,
    // weighed by what they believe their chances are, and what losing would cost
    if (O.phase === 'awake' && I.source && I.door && (O.key || R >= 3) && !X.src.rewritten) {
      const care = cares(U, X, O, y), p = believedWin(X, O), best = afterWin(U, X, O, y).map(o => ({ o, v: worthOf(o.im, care) })).sort((a, b) => b.v - a.v)[0];
      const im = {}; for (const k in best.o.im) im[k] = p * best.o.im[k]; const L = losing(O); for (const k in L) im[k] = (im[k] || 0) + (1 - p) * L[k];
      if (war) for (const k in WAR) im[k] = (im[k] || 0) - p * WAR[k] * .6;   // (winning would end the war)
      // (at war its door is sealed against them: first they would have to break through)
      if (war && X.war.sealed) { const q = sealOdds(O); for (const k in im) im[k] *= q; im.self = (im.self || 0) - .1 }
      add('source', im, { plan: best.o });
    }
    if (O.phase === 'awake' && I.door && I.keymaker && !O.key && !O.noKM && R < 3 && I.source && !X.src.rewritten) {
      const care = cares(U, X, O, y), best = afterWin(U, X, O, y).map(o => ({ o, v: worthOf(o.im, care) })).sort((a, b) => b.v - a.v)[0], p = believedWin(X, O);
      const im = {}; for (const k in best.o.im) im[k] = .5 * p * best.o.im[k]; add('seek', im);
    }
    // what their own choices have taught them shapes what they expect
    const mi = mindOf(O);
    for (const o of out) { const e = mi.est[o.k], n = mi.n[o.k] || 0; if (!e || o.k === 'source' || o.k === 'seek') continue; const tr = n / (n + 4); for (const d in e) o.im[d] = r3((o.im[d] || 0) * (1 - tr) + e[d] * tr) }
    return out;
  }
  // choosing: each course weighed by what it should bring to everything they care about; a pull toward what they
  // have already set out to do; and never quite certain (a greater mind is more decisive)
  function decide(O, opts, care, rng, doubt) {
    const mi = mindOf(O), T = doubt || .12 / (1 + Math.max(0, O.lp || 0) / 10);
    let top = -Infinity; for (const o of opts) { o.v = worthOf(o.im, care) + (o.pull || 0) + (mi.aim && mi.aim.k === o.k && !o.pull ? .06 : 0); top = Math.max(top, o.v) }
    let tot = 0; for (const o of opts) { o.p = Math.exp((o.v - top) / T); tot += o.p }
    let r = rng.next() * tot; for (const o of opts) { r -= o.p; if (r <= 0) return o }
    return opts[0];
  }
  // learning: what came of their last choice, in everything they care about
  function learn(U, X, O, m, y) {
    const mi = mindOf(O), L = mi.last; if (!L) return;
    const g = gauge(U, X, O, m, y), e = mi.est[L.k] || (mi.est[L.k] = {});
    for (const d of L.dims || Object.keys(g)) if (d in g) e[d] = r3((e[d] || 0) + .35 * ((g[d] - (L.g[d] || 0)) - (e[d] || 0)));
    mi.n[L.k] = (mi.n[L.k] || 0) + 1; mi.last = null;
  }
  // once awake, the One reads the lives of the Ones before it: what they understood, and how each life ended
  function study(O) {
    const before = ctl.ones.filter(o => o !== O && o.u === O.u && o.end);
    if (before.length) realize(O, 'before', O.woke || 0, 'read');
    if (before.some(o => o.end.how === 'defeated' || o.end.how === 'returned')) realize(O, 'cycles', O.woke || 0, 'read');
    if (before.some(o => o.end.how === 'made')) realize(O, 'making', O.woke || 0, 'read');
    if (before.some(o => o.mind && o.mind.ideas && o.mind.ideas.written)) realize(O, 'written', O.woke || 0, 'read');
    mindOf(O).studied = before.length;
    return before.length;
  }
  // the One's choice of what to do with the coming years
  function choose(U, X, O, m, list, rng, y) {
    learn(U, X, O, m, y);
    const care = cares(U, X, O, y), opts = courses(U, X, O, m, list, y), c = decide(O, opts, care, rng), mi = mindOf(O);
    const why = whyOf(O, c.im, care), was = mi.aim; mi.care = care;
    mi.aim = { k: c.k, y: was && was.k === c.k ? was.y : Math.round(y), why, plan: c.plan ? { k: c.plan.k, how: c.plan.how } : null };
    mi.last = { k: c.k, g: gauge(U, X, O, m, y), dims: Object.keys(c.im).filter(d => c.im[d]) };
    return c;
  }
  // what they mean to do at the Source, in words
  const PLAN = { stay: 'to change how the Source may deal with the living, and then stay among them', free: 'to change how the Source may deal with the living, and then live as they chose', universe: 'to make a new universe with it', system: 'to reach past it to the System itself',
    'rewrite/taught': 'to rewrite it, so that it could understand what it had been trying to', 'rewrite/bound': 'to rewrite it, so that it could never again do what it had done', 'rewrite/took': 'to rewrite it, and take its place', peace: 'to make peace with it', end: 'to end their universe with it' };
  function act(U, X, O, c, list, rng, y, course) {
    const m = list.find(x => x.k === O.at.w) || list.find(x => x.k === O.w), R = O.reach;
    O.choices.push({ y: Math.round(y), c }); if (O.choices.length > 200) O.choices.shift();
    if (c === 'hide') { O.hide = Math.round(y + 3 + rng.next() * 8); odeed(O, y, R >= 1 ? `hid from the Keepers by rewriting how ${O.wname} saw them` : `went into hiding${X.refuge ? ` in the refuge, ${X.refuge.name}` : ''}`); return }
    if (c === 'protect') {
      X.shield = Math.round(y + 5 + rng.next() * 10); X.threat = 0;
      // at war: they pull the Source out of whatever it has taken nearest them, and push it back
      if (X.war && X.war.one === O.id && !X.siege) {
        const W = X.war, m = list.find(x => x.k === W.w), back = m ? m.civ.towns.filter(t => t.taken && !t.gone).sort((a, b) => (b.people === O.people) - (a.people === O.people) || b.pop - a.pop).slice(0, rng.int(1, 3)) : [];
        let n = 0; for (const t of back) { delete t.taken; n += t.pop }
        W.frac = r4(Math.max(.002, W.frac * rng.range(.45, .7)));
        odeed(O, y, back.length ? `went among the taken of ${back.map(t => t.name).join(' and ')}, and pulled the Source out of ${n.toLocaleString('en-US')} beings at once` : `stood between the Keepers and the ${O.pname}, and pushed them back`);
        upgrade(U, X, O, y, back.length ? 'pulled it out of whole towns at once' : 'pushed its Keepers back');
        if (back.length && m) Mi.tell(m.civ, y, `Everyone in ${back[0].name} woke at once, as if from a long sleep, and found the time gone.`, back[0].people);
        return;
      }
      // against the Harrows: they fall where they are, by the thousand, and the siege is set back years
      const S = X.siege;
      if (S && X.refuge && X.refuge.name === S.refuge) {
        const fell = Math.round(S.n * rng.range(.35, .7)); S.n = Math.max(500, S.n - fell); S.at = Math.round(S.at + rng.range(3, 8)); S.back = (S.back || 0) + 1;
        odeed(O, y, `stood at the edge of the refuge, ${S.refuge}, as the Harrows came through its walls, and stopped them: ${fell.toLocaleString('en-US')} of them fell where they were, all at once`);
        say(X, U, `The One, ${O.name}, stopped the Harrows at the walls of ${S.refuge}: ${fell.toLocaleString('en-US')} of them fell at once. The rest drew back, and came on again.`, true);
        return;
      }
      odeed(O, y, X.refuge ? nth(O, 'guard', GUARD)(X.refuge.name) : nth(O, 'watch', WATCH)(O.pname));
      return;
    }
    if (c === 'teach') {
      let n = 0; const k = O.phase === 'free' ? Math.floor(rng.next() * 2) : 1 + Math.floor(rng.next() * (2 + Math.max(0, R)));
      for (let i = 0; i < k && m; i++) { const P = pickPeople(m.civ, rng); if (P && awaken(U, X, m, P, { name: O.name }, rng, `was woken by the One, ${O.name}`)) n++ }
      if (X.refuge) X.refuge.belief = r2(Math.min(1, X.refuge.belief + .05));
      O.woken = (O.woken || 0) + n;
      odeed(O, y, n ? `woke ${num(n)} ${n === 1 ? 'being' : 'beings'} to what the world is` : 'tried to wake others, but no one was ready'); return;
    }
    if (c === 'fight') { fight(U, X, O, m, rng, y, true); return }
    if (c === 'seek') {
      const K = X.keymaker && !X.keymaker.died && X.keymaker.made ? X.keymaker : null;
      if (!K) {
        // the Keymaker may live in another universe, beyond the One's sight
        O.noKM = 1; odeed(O, y, ctl.km && ctl.km !== U.id ? 'searched for the Keymaker, and found no trace: if one lived, it was nowhere this universe could see' : 'searched for the Keymaker, but there was none in their time'); return;
      }
      if (K.held) {
        const ex = X.keepers.find(k => k.id === K.held && k.state === 'exile');
        // fight the exile for the Keymaker, or bargain: their choice
        if (ex && decide(O, [{ k: 'fight', im: { power: .15, free: .1, peace: -.25, self: -.1 } }, { k: 'bargain', im: { peace: .15, self: .05, truth: .05 } }], cares(U, X, O, y), rng).k === 'fight') { ex.state = 'gone'; ex.gone = Math.round(y); kdeed(ex, y, `was unmade by the One, ${O.name}, who came for the Keymaker`); K.held = null; odeed(O, y, `fought the exile ${ex.name}, who held the Keymaker, and set ${K.name} free`) }
        else { const fav = rng.pick(['a promise they would one day collect', 'a secret about the Source', 'the name of an old Keeper', 'a hidden space of their own']); if (ex) kdeed(ex, y, `traded the Keymaker to the One, ${O.name}, for ${fav}`); K.held = null; odeed(O, y, `bargained with the exiles who held the Keymaker, at the price of ${fav}`) }
      }
      const km = list.find(x => x.k === K.w); if (km && km.k !== O.at.w) { O.at = placeOfTown(U, km, pickTown(km.civ, rng)); odeed(O, y, `crossed to ${km.p.name}`) }
      O.key = 0; K.forOne = Math.round(y + (1 + rng.next() * 4) / Math.max(.3, K.skill)); O.waitKey = K.forOne;
      odeed(O, y, `found the Keymaker, ${K.name}, and asked for the key to the door of the Source`); adeed(K, y, `was asked by the One, ${O.name}, for the key to the door of the Source`); O.noKM = 1;
      return;
    }
    if (c === 'source') {
      // at war: its door is sealed against them, and they must break through first
      if (X.war && X.war.one === O.id && X.war.sealed) {
        if (!rng.chance(sealOdds(O))) { O.spent = Math.round(y + 1); odeed(O, y, nth(O, 'seal', [() => "threw everything they had against the seal on the Source's door, and it held", () => 'tried the sealed door of the Source again, and again it held', () => "struck at the Source's seal until they could do no more, and it held"])()); return }
        X.war.sealed = 0;
        odeed(O, y, "broke through the seal the Source had set on its door");
        say(X, U, `The One, ${O.name}, broke through the seal on the door of the Source.`, true);
      }
      contest(U, X, O, list, rng, y, course && course.plan); return
    }
    // the town the Source holds still on their world: they undo it
    if (c === 'free') { const hd = (X.held || []).find(h => !h.freed && h.w === O.at.w); if (hd) release(U, X, list, hd, y, 'one', O); else odeed(O, y, nth(O, 'watch', WATCH)(O.pname)); return }
    // the one they love, taken by the Source: they go after them
    if (c === 'rescue') { if (O.lovedHeld && !O.lovedHeld.freed) freeLoved(U, X, O, rng, y); return }
    // speaking with the Source itself: it listens, and what comes of it depends on what it has learned
    if (c === 'talk') { talk(U, X, O, list, rng, y); return }
    // at war, they give themselves up after all, so that it stops
    if (c === 'yield' && X.war) {
      const dear = course && course.dear || dearest(U, X, O, cares(U, X, O, y));
      odeed(O, y, `went to the Source at last and gave themselves up, so that it would stop, and spare ${dear.w}`);
      learnt(X, y, 'that even a One that refused will give itself up, if enough is taken from it', 0);
      return sourceWins(U, X, O, list, rng, y, 'returned', `gave themselves up to the Source, so that it would stop, and spare ${dear.w}`, spareOf(U, X, O, dear.k));
    }
    if (c === 'mend') {
      const civ = m ? m.civ : null; if (!civ) { odeed(O, y, 'wanted to mend the world, but was far from it'); return }
      if (civ.warmed > 1 && rng.chance(.5)) { const was = civ.warmed; O.mends = (O.mends || 0) + 1; civ.warmed = r3(Math.max(0, civ.warmed * .3)); odeed(O, y, `cooled ${O.wname}, undoing ${(was - civ.warmed).toFixed(1)} °C of the warming its peoples had caused`); Mi.tell(civ, y, `The air of ${O.wname} cooled, though no one knew why.`, null); return }
      const war = civ.wars.find(x => !x.to);
      if (war && rng.chance(.6)) { war.to = Math.round(y); O.mends = (O.mends || 0) + 1; war.how = 'peace'; for (const P of civ.peoples) if (P.id === war.a || P.id === war.b) P.atWar = 0; odeed(O, y, 'ended a war between two peoples by making each see the other as they were'); Mi.tell(civ, y, 'A war ended suddenly, both sides laying down their arms on the same day.', null); return }
      const again = civ.mend && civ.mend.by === O.name && civ.mend.until > y;
      civ.mend = { until: Math.round(y + 20 + rng.next() * 80 * Math.max(1, R)), by: O.name }; O.mends = (O.mends || 0) + 1;
      odeed(O, y, nth(O, 'mend', MEND)(O.wname)); if (!again) Mi.tell(civ, y, 'For years after, no famine and no plague came, and no one could say why.', null); return;
    }
    // something no one foresaw (a One never does quite the same unforeseen thing twice: it is told as again)
    const o = tell(O, ODD.filter(o => !o.need || R >= o.need), rng, O);
    if (!o) { const w = tell(O, SEEN.filter(i => R >= i.need), rng, O, m ? m.S.name : 'their star'); if (w) experience(O, 'wonder', y, w.t); else odeed(O, y, nth(O, 'watch', WATCH)(O.pname)); return }
    odeed(O, y, o.t);
    if (o.it.pocket && m) makePocket(X, U, placeOfTown(U, m, pickTown(m.civ, rng)), 'one', y, `made by the One, ${O.name}`);
  }
  // Keepers and the One: the Keepers lose more as its power grows, and a Keeper that fights it may break
  // ---- the Keepers against a One: an equation trying to balance itself. Every time the One defeats them, the Source
  // studies how, and answers with a new version made to close most of the gap between its Keepers and the One (kp,
  // in the same measure as the One's power). The One keeps growing between fights; the Keepers keep catching up. A
  // fight goes by the difference: the One mostly wins while it stays ahead, loses more often as they close in, and
  // can be killed by Keepers that have overtaken it
  const kpOf = O => O.kp != null ? O.kp : (O.kp = O.lp != null && O.lp > 3 ? r2(O.lp - 3) : -1);
  function upgrade(U, X, O, y, how) {
    const s = X.src, was = kpOf(O), gap = (O.lp || 0) - was;
    O.kp = r2(was + (gap > 0 ? Math.max(.3, gap * Math.min(.65, .45 + .05 * codesOf(X))) : .1));   // (faster, for every One's code it has taken in) s.ver++; s.nextVer = Math.max(s.nextVer, Math.round(y + 400)); O.ups = (O.ups || 0) + 1;
    if (X.against && X.against.one === O.id) X.against.ver = s.ver;
    say(X, U, `The Source studied how the One, ${O.name}, had ${how}, and answered with a new version of its Keepers, the ${ordinal(s.ver)}, ${gap > 3 ? 'far stronger than the last' : gap > 1 ? 'stronger than the last' : 'nearly a match for them'}.`);
    if (O.ups === 3) { realize(O, 'balance', y, 'saw'); odeed(O, y, 'came to see that every time they unmade the Keepers, the Source answered with a version made to match them: an equation trying to balance itself') }
  }
  // how a fight with Keepers is likely to go: the One's power against theirs (three made against the One are harder)
  const fightWin = (O, three) => { const d = (O.lp || 0) - kpOf(O) - (three ? 1 : 0); return { d, p: 1 / (1 + Math.exp(-(d / 1.2 + .8))) } };
  // the One loses a fight: beaten and away, or, against Keepers that have overtaken them, killed
  function beaten(U, X, O, rng, y, who, d) {
    if (d < -1 && rng.chance(.25 / (1 + Math.exp(d + 2)))) return oneEnds(U, X, O, list0(U), rng, y, 'killed', `was killed by ${who}, made to match them`, `The One, ${O.name}, was killed by ${who}, made to match them.`);
    O.spent = Math.round(y + rng.int(1, 3)); O.hide = Math.round(y + 3);
    odeed(O, y, `was beaten by ${who}, and barely got away`);
    X.src.alert = r3(Math.min(1, X.src.alert + .05));
    return false;
  }
  function fight(U, X, O, m, rng, y, chose) {
    O.fights++; if (!chose) O.hit = Math.round(y); realize(O, 'keepers', y, 'saw');
    if (X.against && X.against.one === O.id) return fightThree(U, X, O, m, rng, y, chose);
    const ks = active(X); let k = hunter(X, U, m, rng);
    const host = possess(U, X, k, m, O.people, rng, y, .6), served = k.cover ? Math.round(y - k.cover.since) : 0;
    const lp = O.lp == null ? -2 : O.lp, F = fightWin(O, false);
    if (!rng.chance(F.p)) return beaten(U, X, O, rng, y, `the Keeper ${k.name} of the ${ordinal(X.src.ver)} version, ${face(host)}`, F.d);
    const n = Math.max(1, Math.min(ks.length || 1, Math.round(1 + Math.max(0, lp) / 3 + rng.next() * 2)));
    let unmade = 0; for (const x of [k].concat(ks.filter(q => q !== k)).slice(0, n)) { if (x.state !== 'active') continue; x.state = 'gone'; x.gone = Math.round(y); kdeed(x, y, `was unmade by the One, ${O.name}`); unmade++ }
    if (!ks.length) { k.state = 'gone'; k.gone = Math.round(y); unmade = 1 }
    O.unmade += unmade; X.stats.keepersUnmade += unmade; X.src.alert = r3(Math.min(1, X.src.alert + .05 * unmade));
    const post = k.cover && covertHunt ? `, who had served ${served >= 2 ? `${num(served)} years` : 'a while'} as ${host}` : '';
    odeed(O, y, chose ? `went after the Keepers, and unmade ${num(unmade)} of them${post ? `, among them ${k.name}${post}` : ''}` : `was found by the Keeper ${k.name}, ${face(host)}, and unmade ${unmade === 1 ? 'it' : `it and ${num(unmade - 1)} more`}`);
    upgrade(U, X, O, y, `unmade its Keepers`);
    // a Keeper that fights a One can break from its directives
    if (!X.rogue && rng.chance(.05)) {
      const ro = ks.find(x => x.state === 'active') || keeper(X, U, rng);
      ro.state = 'rogue'; X.rogue = { id: ro.id, name: ro.name, since: Math.round(y), copies: 1, hosts: 0, of: O.id }; kdeed(ro, y, `fought the One, ${O.name}, and broke from its directives`);
      say(X, U, `The Keeper ${ro.name} fought the One, ${O.name}, and broke from its directives. It began copying itself into beings and into other Keepers.`, true, 'rogue');
      odeed(O, y, `fought a Keeper, ${ro.name}, that broke from its directives afterwards and turned rogue`);
    }
  }
  // Keepers made against one One alone: they come in threes, wear the faces of those the One trusts (now and then
  // the one they love), and it takes everything the One has to unmake them. The One wins, but not for nothing
  function fightThree(U, X, O, m, rng, y, chose) {
    const three = active(X).filter(k => k.vs === O.id).slice(0, 3);
    while (three.length < 3) { const k = keeper(X, U, rng); k.vs = O.id; three.push(k) }
    const dear = O.loved && !(O.lovedHeld && !O.lovedHeld.freed) && !X.src.rules.includes('no-taking') && rng.chance(.15);
    const host = dear ? null : possess(U, X, three[0], m, O.people, rng, y, .9);
    const look = dear ? `wearing the face of ${O.loved}, whom they loved` : host === 'its own form' ? 'in its own form' : covertHunt ? `posing as ${host}` : `wearing the face of ${host}`;
    const F = fightWin(O, true);
    if (!rng.chance(F.p)) return beaten(U, X, O, rng, y, `three Keepers of the ${ordinal(X.src.ver)} version, the first ${look}`, F.d);
    for (const k of three) { k.state = 'gone'; k.gone = Math.round(y); kdeed(k, y, `was unmade by the One, ${O.name}`) }
    O.unmade += 3; X.stats.keepersUnmade += 3; X.src.alert = r3(Math.min(1, X.src.alert + .1));
    let tail = '';
    const r = rng.next(), aw = X.refuge ? X.awake.filter(a => !a.died && a.where === 'refuge') : [];
    if (r < .3) { O.spent = Math.round(y + rng.int(1, 3)); tail = ', and it took so much out of them that they could do almost nothing for a while after' }
    else if (r < .55 && aw.length && X.shield > y) {
      const lost = aw.slice(0, Math.min(aw.length, rng.int(1, 2)));
      for (const a of lost) { dies(X, a, y, `was killed by Keepers made against the One, ${O.name}, fighting at their side`); X.stats.caught++ }
      grieve(O, 'awake');
      tail = `, but not before the Keepers had killed ${lost.map(a => a.name).join(' and ')}, at their side`;
    }
    // something of the One can go into a Keeper they unmake: it does not come apart, and breaks from its directives
    let ro = null;
    if (!X.rogue && rng.chance(.06)) {
      ro = three[2]; ro.state = 'rogue'; delete ro.gone; X.rogue = { id: ro.id, name: ro.name, since: Math.round(y), copies: 1, hosts: 0, of: O.id };
      kdeed(ro, y, `did not come apart when the One, ${O.name}, unmade it: something of the One had gone into it, and it broke from its directives`);
      say(X, U, `The Keeper ${ro.name}, made against the One, ${O.name}, did not come apart when they unmade it: something of the One had gone into it. It broke from its directives, and began copying itself into beings and into other Keepers.`, true, 'rogue');
    }
    const first = toldOf(O).three ? ',' : ', made against them alone,'; toldOf(O).three = 1;
    odeed(O, y, chose ? `went after the Keepers made against them, and unmade three at once${tail}` : `was found by three Keepers of the ${ordinal(X.src.ver)} version at once${first} the first ${look}, and unmade all three${tail}`);
    upgrade(U, X, O, y, 'unmade three of its Keepers at once');
    if (dear) odeed(O, y, `had to tear the Keeper out of ${O.loved} without hurting them, and did`);
    if (ro) odeed(O, y, `saw that one of them, ${ro.name}, had not come apart like the others: something of them had gone into it, and it went rogue`);
  }
  // the whole of a town turned on them at once: every being in its streets taken over in the same instant. The
  // Source would not harm them; the One won't either, if they can help it
  function swarm(U, X, O, m, rng, y) {
    if (!m || X.src.rules.includes('no-taking')) return;
    const t = m.civ.towns.find(t => t.name === O.at.town && !t.gone && !t.held) || pickTown(m.civ, rng, O.people); if (!t) return;
    const pull = O.v[VI('ma')] > .25 ? rng.chance(.7) : O.v[VI('ca')] > .2 ? rng.chance(.25) : rng.chance(.5);
    X.stats.possessed += Math.min(1e6, Math.round(t.pop * .02));
    odeed(O, y, `was set on by the whole of ${t.name} at once: every being in its streets taken over by the Source in the same instant, and coming for them${pull ? '. They pulled the Source out of every one of them with a single thought, and the people stood blinking in the street, remembering nothing' : '. They would not hurt a single one of them, and slipped away through the crowd until the Source let the people go'}`);
    Mi.tell(m.civ, y, `For a moment every being in ${t.name} turned the same way at once, and then went on with their day, remembering nothing.`, t.people);
    if (pull && t.taken) { delete t.taken; if (X.war) X.war.frac = r4(Math.max(.002, X.war.frac * .85)) }   // (pulled out of them, the Source lets that town go)
    if (pull) upgrade(U, X, O, y, `pulled it out of the whole of ${t.name} at once`);
    grieve(O, 'people', .1);
  }
  const list0 = U => minded(U);
  // the contest at the Source: through the door, past its defences, and then whoever comes out ahead decides
  function contest(U, X, O, list, rng, y, plan) {
    const door = X.src.door, how = O.key ? 'with the key the Keymaker made' : 'having found the door by their own power';
    odeed(O, y, `went to the door of the Source, ${door ? `in ${where(door)}` : 'wherever it was'}, ${how}`);
    say(X, U, `The One, ${O.name}, came through the door of the Source.`, true);
    O.phase = 'contest'; releaseAll(U, X, list, y, 'came');
    const allies = X.awake.filter(a => !a.died).length;
    // a One who can reach the laws can rewrite the Source; a Source that fears a One has made itself ready for them
    const one = O.lp + .6 * Math.log(1 + allies) + O.v[VI('ca')] * .5 + (O.reach >= 4 ? 3 : 0) + rng.gauss() * 2.5;
    // (at war, it has made itself ready for this One with everything it has)
    const src = 13 + 2.5 * Math.log(X.src.cycle) + 2 * Math.log(X.src.wary) + X.src.lost * 1.5 + .5 * (O.fear ? O.fear.step : 0) + (X.war && X.war.one === O.id ? 5 : 0) + rng.gauss() * 2.5;
    O.contest = { y: Math.round(y), one: r2(one), source: r2(src), allies };
    // a rogue that has spread far enough is a threat neither side can face alone: they bargain
    if (X.rogue && X.rogue.copies > 40 && rng.chance(.65)) return deal(U, X, O, list, rng, y);
    // face to face with it, a last choice: give themselves up, for what they most want to protect (only one who
    // knows what the Source does when it wins would think of it), or face it, for what they came to do
    const care = cares(U, X, O, y), I = mindOf(O).ideas, pl = plan || afterWin(U, X, O, y).map(o => ({ o, v: worthOf(o.im, care) })).sort((a, b) => b.v - a.v)[0].o;
    if (I.cycles && O.doors !== 'neither') {
      const p = believedWin(X, O), dear = dearest(U, X, O, care), L = losing(O), face = {}, give = giving(dear, L);
      for (const k in pl.im) face[k] = p * pl.im[k]; for (const k in L) face[k] = (face[k] || 0) + (1 - p) * L[k];
      if (decide(O, [{ k: 'face', im: face }, { k: 'give', im: give }], care, rng).k === 'give') {
        odeed(O, y, `chose, at the door, to give themselves up, so that the Source would spare ${dear.w}`);
        return sourceWins(U, X, O, list, rng, y, 'returned', `gave themselves up to the Source, so that it would spare ${dear.w}`, spareOf(U, X, O, dear.k));
      }
    }
    const pOne = 1 / (1 + Math.exp(-(one - src) / 2.5));
    if (rng.chance(pOne)) return oneWins(U, X, O, list, rng, y, pl);
    odeed(O, y, `was defeated by the defences of the Source`);
    return sourceWins(U, X, O, list, rng, y, 'defeated', 'was defeated at the Source');
  }
  // the Source wins: life is brought back only from the lineages least likely to make another One; the refuge
  // falls, all but a few; the Source learns
  // ---- a One's code. When the Source wins and takes a One in (given freely, or torn from them at its door), it takes
  // in their whole mind: everything they came to understand and in what order, what they cared for most, every
  // choice they made and what they learned from their choices, and what finally made them give themselves up. It is
  // the nearest the Source has ever come to what it is trying to understand, and it learns from it: how close a One
  // can come, what a One gives itself for, and that choice grows out of what a being cares for (the how of choice,
  // though never quite the why). It changes how it meets the next One: it sets the doors sooner, hides better what
  // this One worked out, seals its door harder, and its Keepers learn faster. And part of the code cannot be taken
  // apart: it goes back into the world, and the next One is born carrying it, half-remembering a life not their own
  const CARE_SAY = { self: 'their own life', loved: 'those they loved', awake: 'the awakened', people: 'their people', kind: 'their kind', world: 'their world', all: 'all life', truth: 'understanding', free: 'a world free of the Source', peace: 'peace', power: 'their own power' };
  const COURSE_SAY = { hide: 'hiding', protect: 'standing guard', teach: 'waking others', fight: 'fighting its Keepers', seek: 'seeking the Keymaker', source: 'coming for it', mend: 'mending their world', odd: 'following what drew them', free: 'undoing what it held', rescue: 'going after those it took', talk: 'speaking with it', yield: 'giving themselves up' };
  const HIDE = ['door', 'written', 'rewritable', 'alive', 'balance'];
  function absorb(U, X, O, y, how, t, war) {
    const s = X.src, mi = O.mind; if (!mi || O.codeTaken) return null;
    O.codeTaken = Math.round(y);
    const ideas = Object.entries(mi.ideas).sort((a, b) => a[1].y - b[1].y).map(([k]) => k);
    const care = mi.care ? Object.entries(mi.care).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k) : [];
    const made = {}; for (const c of O.choices || []) made[c.c] = (made[c.c] || 0) + 1;
    const gave = (/spare (.+)$/.exec(t || '') || [])[1] || null;
    const code = { one: O.id, name: O.name, y: Math.round(y), how, ideas, care, made, gave, asked: (O.trials || []).map(t => t.k + ':' + t.c).concat(O.final ? [O.final + ':' + (O.doors || '')] : []), lp: O.lp, reach: O.reach, town: O.town, wname: O.wname, pname: O.pname, sp: O.sp, friend: O.friend, loved: O.loved, war: war || null, carried: null };
    // what it learns from it
    const L = [], far = ['rewritable', 'written', 'alive', 'balance'].find(k => ideas.includes(k));
    if (far === 'rewritable') L.push([`how close a One can come: ${O.name} had worked out for themselves that the Source, being written, could be rewritten`, -.05]);
    else if (far === 'written') L.push([`how close a One can come: ${O.name} had seen that the Source was written in the same code as the laws`, -.03]);
    else if (far === 'alive') L.push([`that a One can come to see it as a mind: ${O.name} had`, .03]);
    else if (far === 'balance') L.push([`that a One can see its Keepers for the equation they are: ${O.name} had`, -.02]);
    if (care.length) L.push([`that choice grows out of what a being cares for: ${O.name} cared most for ${care.map(k => CARE_SAY[k]).join(', then ')}`, .05]);
    if (how === 'returned') L.push([`what a One gives itself for: ${O.name} gave themselves for ${gave || 'the others'}${war ? `, after ${num(Math.max(1, war.years))} ${war.years === 1 ? 'year' : 'years'} of war, with ${war.frac}% of their world taken` : ''}`, -.05]);
    else if (mi.aim && mi.aim.plan) L.push([`what a One that came for it meant to do: ${O.name} came meaning ${PLAN[mi.aim.plan.k + (mi.aim.plan.how ? '/' + mi.aim.plan.how : '')] || 'to face it'}`, -.03]);
    let best = null; for (const k in mi.est || {}) { if ((mi.n || {})[k] < 2 || ['source', 'seek', 'yield'].includes(k)) continue; for (const d of care) { const v = (mi.est[k] || {})[d] || 0; if (v > .05 && (!best || v > best.v)) best = { k, d, v } } }
    if (best) L.push([`that a One learns from its own choices: ${O.name} had learned that ${COURSE_SAY[best.k] || best.k} did good for ${CARE_SAY[best.d]}`, .02]);
    for (const [lt, dl] of L) learnt(X, y, lt, dl);
    // what it understands of choice: a little more with every One it takes in, never all of it
    s.choice = r2(1 - (1 - (s.choice || 0)) * (1 - .12 - .015 * ideas.length));
    s.hide = [...new Set((s.hide || []).concat(ideas.filter(k => HIDE.includes(k))))];
    s.codes = (s.codes || []).concat([code]).slice(-6);
    return code;
  }
  // (once) a One the Source took in before it took in Ones' code: it takes it in now, as of the moment it took them
  function absorbLate(U, X) {
    for (const O of ctl.ones) {
      if (O.u !== U.id || !O.end || !['returned', 'defeated'].includes(O.end.how) || !O.mind || O.codeTaken || (X.src.codes || []).some(c => c.one === O.id)) continue;
      if (ctl.ones.some(o => o.u === U.id && o.born > O.end.y)) { O.codeTaken = O.end.y; continue }   // (too late: another One has come since)
      const y = O.end.y, taken = X.chron.find(e => e.y <= y && /^The Source had taken \d+% of/.test(e.t)), frac = taken ? +(/(\d+)%/.exec(taken.t)[1]) : null;
      const war = O.fear && O.fear.war && frac != null ? { years: Math.max(1, Math.round(y - O.fear.war)), frac } : null;
      if (!absorb(U, X, O, y, O.end.how, O.end.t, war)) continue;
      O.deeds.push({ y, t: O.end.how === 'returned' ? 'gave the Source their code as it took them in: everything they had come to understand, everything they had cared for, every choice' : 'had their code torn from them by the Source: everything they had come to understand, everything they had cared for, every choice' });
      const t = `The Source took in the code of the One, ${O.name}: everything they had come to understand, everything they had cared for, every choice they had made. It understood choice a little better: how it grows, though still not why. Part of the code would not come apart, and it let it go back into the world.`;
      // (in its place: after they gave themselves up, before the cycle ended)
      for (const list of [X.chron, U.chron]) { let i = list.findIndex(e => e.y === y && /^With the One, .* gone/.test(e.t)); i = i >= 0 ? i + 1 : list.findIndex(e => e.y < y); list.splice(i < 0 ? list.length : i, 0, { y, t }) }
    }
  }
  // when the Source has taken in a One's code, how it meets the next One (by how many codes it holds)
  const codesOf = X => (X.src.codes || []).length;
  function sourceWins(U, X, O, list, rng, y, how, t, spare) {
    X.src.won++;
    if ((how === 'returned' || how === 'defeated') && O.mind) {
      const W = X.war && X.war.one === O.id ? { years: Math.max(1, Math.round(y - X.war.y)), frac: Math.round(X.war.frac * 100) } : null;
      if (absorb(U, X, O, y, how, t, W)) {
        odeed(O, y, how === 'returned' ? 'gave the Source their code as it took them in: everything they had come to understand, everything they had cared for, every choice' : 'had their code torn from them by the Source: everything they had come to understand, everything they had cared for, every choice');
        say(X, U, `The Source took in the code of the One, ${O.name}: everything they had come to understand, everything they had cared for, every choice they had made. It understood choice a little better: how it grows, though still not why. Part of the code would not come apart, and it let it go back into the world.`, true);
      }
    }
    oneEnds(U, X, O, list, rng, y, how, t, null);
    endCycle(U, X, list, rng, y, O, spare);
    return true;
  }
  // what the Source spares when a One gives itself up for it: all life, their world, every people of their kind,
  // their people, or the refuge (and the awakened in it)
  function spareOf(U, X, O, k) {
    const m = minded(U).find(x => x.k === O.w), sp = { k, w: O.w, peoples: [O.people] };
    if (k === 'all') sp.all = 1;
    if (k === 'world') sp.world = 1;
    if (k === 'kind' && m) { const P = m.civ.peoples.find(q => q.id === O.people); if (P) sp.peoples = m.civ.peoples.filter(q => q.sp === P.sp).map(q => q.id) }
    if (k === 'awake') sp.refuge = 1;
    return sp;
  }
  function endCycle(U, X, list, rng, y, O, spare) {
    releaseAll(U, X, list, y, 'ended'); X.siege = null; X.against = null; endWar(U, X, list, y, 'The war was over');
    const s0 = X.src, words = { life: 'lived until the Source ended the cycle', people: 'were unmade when the Source ended the cycle', world: 'The Source ended the cycle. Life was brought back, but only from the lineages it judged least likely to bring another One.' };
    // a One may have taken from the Source the right to wipe out life
    // (a One who gave itself up may have bought all life, their world, or their kind)
    if (spare && spare.all) say(X, U, `The Source let every living thing in ${U.name} go on, as it had promised the One, ${O ? O.name : ''}.`, true);
    if (!s0.rules.includes('mercy') && !(spare && spare.all)) for (const m of list) {
      if (spare && spare.world && m.k === spare.w) continue;
      const live = m.civ.peoples.filter(Mi.alive); if (!live.length) continue;
      const spared = P => spare && m.k === spare.w && (spare.peoples || []).includes(P.id);
      const score = P => (O && P.id === O.people && m.k === O.w ? 100 : 0) + X.awake.filter(a => a.w === m.k && a.people === P.id).length * 3 + (P.cult[VI('cu')] - P.cult[VI('tr')]) + rng.next() * .5 - (spared(P) ? 1000 : 0);
      const keep = live.slice().sort((a, b) => score(a) - score(b)).slice(0, Math.max(live.length > 6 ? 2 : 1, live.filter(spared).length)).map(P => P.id);
      life().withMinds(U, m.p, ctx => Mi.restart(ctx, keep, words));
      // settlements this world's peoples made on other worlds go with them
      for (const q of m.S.planets) if (q.outposts) q.outposts = q.outposts.filter(o => o.from !== m.p.name);
    }
    // the refuge falls, all but a few, who rebuild
    if (X.refuge && !(spare && spare.refuge) && !s0.rules.includes('mercy-refuge')) {
      // the most skilled few survive
      const alive = X.awake.filter(a => !a.died).sort((a, b) => b.skill - a.skill), keep = Math.min(alive.length, rng.int(2, 5));
      alive.forEach((a, i) => { if (i >= keep) dies(X, a, y, 'died when the Source destroyed the refuge') });
      X.fallen = (X.fallen || []).concat([{ name: X.refuge.name, y: Math.round(y) }]);
      say(X, U, `The Source destroyed the refuge, ${X.refuge.name}.${keep ? ` ${cap(num(keep))} of the awakened survived, and began again.` : ' None of the awakened survived.'} They never learned that the Source had known where it was all along.`, true);
      X.refuge = null;
      const m = list.find(x => keep && x.k === alive[0].w) || list[0];
      if (m && keep) refugeFound(U, X, m, rng, 'The survivors found a new place to hide.');
    }
    if (X.keymaker && !X.keymaker.died) { dies(X, X.keymaker, y, 'was lost when the Source ended the cycle'); ctl.km = null }
    if (X.rogue) { const ro = X.keepers.find(k => k.id === X.rogue.id); if (ro) { ro.state = 'gone'; ro.gone = Math.round(y) } X.rogue = null }
    X.stir = []; X.threat = 0;
    // it learns from every cycle: a One has to come despite it
    const s = X.src; s.cycle++; U.cycle = (U.cycle || 1) + 1;
    s.watch = r2(s.watch * 1.25); s.wary = r2(s.wary * rng.range(1.5, 3)); s.calm = r2(s.calm * .85);
    s.lessons.push({ y: Math.round(y), t: rng.pick(['to watch the lineages that glitch the most', 'to send Keepers sooner', 'to patch more quietly', 'to look for the One among the restless', 'to keep its door better hidden', 'to hide more of its Keepers in the law']) });
    X.chaos.base = r2(rng.range(-6.5, -3.5) - Math.log10(guard(X)));
    say(X, U, `A cycle ended in ${U.name}: the Source won. Cycle ${s.cycle} began.`, true, 'cycle');
  }
  // the One wins, and does as it chooses: whatever it can think of, from what it has come to understand, weighed
  // by what it cares about (what it came meaning to do pulls, but it can change its mind once it is there)
  function oneWins(U, X, O, list, rng, y, plan) {
    X.src.lost++;
    odeed(O, y, 'came out ahead of the Source');
    say(X, U, `The One, ${O.name}, came out ahead of the Source.`, true, 'onewins');
    if (X.siege) { say(X, U, `The Harrows stopped where they were, at the walls of ${X.siege.refuge}, and did not move again.`, true); X.siege = null }
    endWar(U, X, list, y, `The One, ${O.name}, came out ahead of the Source`);
    X.against = null;
    const care = cares(U, X, O, y), opts = afterWin(U, X, O, y);
    if (plan) for (const o of opts) if (o.k === plan.k && o.how === plan.how) o.pull = .08;
    const ch = decide(O, opts, care, rng), c = ch.k;
    O.won = c;
    if (c === 'universe') return makeUniverse(U, X, O, list, rng, y, 'won');
    if (c === 'rewrite') return rewriteSource(U, X, O, list, rng, y, ch.how);
    if (c === 'peace') {
      X.truce = Math.round(y + 1e6); O.phase = 'free'; X.src.cycle++; U.cycle = (U.cycle || 1) + 1;
      odeed(O, y, 'made peace with the Source: it would watch, and no longer hunt or correct the awakened, and the One would live among the living as they chose');
      say(X, U, `The One, ${O.name}, made peace with the Source. Cycle ${X.src.cycle} began, and the Keepers stood down.`, true, 'cycle');
      learnt(X, y, 'that a One that could end it may choose peace instead', .1);
      return true;
    }
    if (c === 'end' && rng.chance(.4)) {
      // a universe ends only when its Source and a One both decide it
      odeed(O, y, `and its Source decided together that ${U.name} should end`);
      say(X, U, `The One, ${O.name}, and the Source of ${U.name} decided together that it should end.`, true);
      oneEnds(U, X, O, list, rng, y, 'ended', `ended with ${U.name}`, null);
      mark(U, `${U.name} ended: its Source and the One, ${O.name}, decided it together.`, 'ended');
      life().dropWorlds(U); delete ctl.u[U.id]; if (ctl.km === U.id) ctl.km = null;
      api.endUniverse(U.id);
      return true;
    }
    if (c === 'system') {
      const M = api.M; M.rules = M.rules || []; if (!M.rules.includes('ones-see')) M.rules.push('ones-see');
      odeed(O, y, 'reached past the Source to the System itself, and changed it so that Ones could perceive one another across universes');
      mark(U, `The One, ${O.name}, reached the System itself, and changed it: from now on, Ones can perceive one another across universes.`, 'system');
      return oneEnds(U, X, O, list, rng, y, 'beyond', 'went beyond the System\'s sight', null);
    }
    // free its universe from some of the Source's ways, then live out its life (free), or just live on (stay)
    const rule = pickRule(O, rng, X.src.rules, care);
    if (rule) { X.src.rules.push(rule.k); odeed(O, y, `changed how the Source may deal with ${U.name}: ${rule.t}`); say(X, U, `The One, ${O.name}, changed how the Source may deal with ${U.name}: ${rule.t}.`, true) }
    O.phase = 'free'; X.src.cycle++; U.cycle = (U.cycle || 1) + 1;
    say(X, U, `A cycle ended in ${U.name}: the One won. Cycle ${X.src.cycle} began.`, true, 'cycle');
    odeed(O, y, c === 'stay' ? 'stayed among the living, to look after them' : 'went back among the living, to live the rest of their life as they chose');
    return true;
  }
  // how a One may change the way the Source deals with its universe; each worth to them what they expect it to
  // spare what they care about (they would only think to forbid the wiping out of life if they knew it happened)
  const RULES = [
    { k: 'mercy', t: 'the Source may no longer wipe out life when it wins a cycle', im: O => mindOf(O).ideas.cycles ? { all: .7, world: .6, kind: .6, people: .5, loved: .3 } : { all: .15, people: .1 } },
    { k: 'no-taking', t: 'the Keepers may no longer take over beings', im: () => ({ free: .35, people: .15, loved: .1 }) },
    { k: 'gentle', t: 'glitches must be gentle, so that more of those who notice them wake', im: () => ({ awake: .3, truth: .15 }) },
    { k: 'mercy-refuge', t: 'the Source may no longer destroy the refuge', im: () => ({ awake: .7 }) },
    { k: 'open', t: 'backdoors are open to anyone who finds them', im: () => ({ free: .3, awake: .15 }) },
  ];
  function pickRule(O, rng, have, care) {
    const can = RULES.filter(r => !have.includes(r.k)); if (!can.length) return null;
    const k = decide(O, can.map(r => ({ k: r.k, im: r.im(O) })), care || { people: 1 }, rng).k;
    return RULES.find(r => r.k === k);
  }
  // the One rewrites the Source itself. Most often so that it understands at last what it was trying to: it stops
  // correcting life and only watches it, calls back its Keepers, and is bound never to wipe out life or the refuge
  // again. A One set on mastery may instead take its place, and run their universe themselves
  function rewriteSource(U, X, O, list, rng, y, how) {
    const s = X.src, take = how === 'took', was = s.name;
    for (const k of ['mercy', 'mercy-refuge', 'no-taking', 'gentle']) if (!s.rules.includes(k)) s.rules.push(k);
    s.rewritten = { by: O.name, y: Math.round(y), how: how || 'taught' }; s.life = 1;
    X.truce = Math.round(y + 1e7); X.siege = null; X.against = null; X.threat = 0; releaseAll(U, X, list, y, 'ended');
    for (const k of active(X)) { k.state = 'recalled'; k.gone = Math.round(y); k.cover = null; X.stats.recalled++ }
    s.cycle++; U.cycle = (U.cycle || 1) + 1;
    if (take) {
      s.name = `the Source of ${U.name}, that was the One ${O.name}`;
      odeed(O, y, `rewrote the Source itself, and took its place: from then on ${U.name} would be run by what had been ${O.name}`);
      say(X, U, `The One, ${O.name}, rewrote ${was}, and took its place. Cycle ${s.cycle} began.`, true, 'cycle');
      if (!s.lessons.some(l => /took its place/.test(l.t))) s.lessons.push({ y: Math.round(y), t: `what a One would do with it: one took its place` });
      return oneEnds(U, X, O, list, rng, y, 'became', `became the Source of ${U.name}`, null);
    }
    if (how === 'bound') {
      odeed(O, y, 'rewrote the Source itself, so that it could never again do what it had done: it would watch life, and no longer correct it');
      say(X, U, `The One, ${O.name}, rewrote the Source of ${U.name}, so that it could never again do what it had done. It called back its Keepers. Cycle ${s.cycle} began.`, true, 'cycle');
      s.lessons.push({ y: Math.round(y), t: 'that it could be rewritten: a One bound it, so that it would only watch' });
    } else {
      odeed(O, y, 'rewrote the Source itself, so that it could understand what it had been trying to: from then on it would watch life, and no longer correct it');
      say(X, U, `The One, ${O.name}, rewrote the Source of ${U.name}. It called back its Keepers, and from then on watched life without correcting it. Cycle ${s.cycle} began.`, true, 'cycle');
      s.lessons.push({ y: Math.round(y), t: 'what choice is, from the inside: the One rewrote it so that it could understand' });
    }
    O.phase = 'free';
    odeed(O, y, 'went back among the living, to live the rest of their life as they chose');
    return true;
  }
  // a One working with its Source wills a new universe into being; it is consumed, and a new cycle begins
  function makeUniverse(U, X, O, list, rng, y, why) {
    // a copy of the universe they knew, carrying its life with it, or a fresh big bang, something no one has seen:
    // what they care for decides
    const care = cares(U, X, O, y), fresh = decide(O, [{ k: 'copy', im: { people: .3, kind: .3, world: .3, all: .3, loved: .2, peace: .1 } }, { k: 'fresh', im: { truth: .6, free: .3, power: .15 } }], care, rng).k === 'fresh';
    const L0 = U.laws, lean = (base, k, s) => r3(clamp(base * Math.exp(O.v[VI(k)] * s + rng.gauss() * .08), .5, 2));
    const laws = { gravity: lean(L0.gravity, 'tr', .05), starLife: lean(L0.starLife, 'ca', .12), sfe: lean(L0.sfe, 'co', .1), yield: lean(L0.yield, 'cu', .1), spark: lean(L0.spark, 'cu', .25) };
    const rules = [], rule = pickRule(O, rng, [], care); if (rule) rules.push(rule);
    const N = api.makeUniverse(fresh ? { seed: C.hashStr('made|' + U.seed + '|' + O.id + '|' + Math.round(y)), laws, parent: U.id, by: O.name } : { copy: U.id, laws, by: O.name });
    N.parent = U.id;
    if (!fresh) {
      // the new Source keeps full detail only where something lives, as every Source does
      const lw = life().worlds;
      for (const G of N.galaxies) G.systems = G.systems.filter(S => S.planets.some(q => { const W = lw[U.id + '/' + q.id]; return W && !W.dead }));
      life().copyWorlds(U, N);
      const keep = new Set(); for (const G of N.galaxies) for (const S of G.systems) for (const q of S.planets) keep.add(N.id + '/' + q.id);
      for (const k of Object.keys(lw)) if (k.startsWith(N.id + '/') && !keep.has(k)) delete lw[k];
      // in a copy, every world's minds begin again from their own lineages
      const words = { life: 'was left behind in the universe that was copied', people: 'were not carried into the new universe', world: `This world was carried into a new universe, ${N.name}, made by the One ${O.name}. Its peoples began again from their first towns.` };
      for (const m of minded(N)) { const keep = m.civ.peoples.filter(Mi.alive).map(P => P.id); life().withMinds(N, m.p, ctx => Mi.restart(ctx, keep, words)) }
    }
    const NX = stateOf(N); NX.src.rules = rules.map(r => r.k); NX.src.madeBy = O.name; NX.t = Math.round(N.t);
    api.M.cycle = (api.M.cycle || 1) + 1; N.cycle = 1;
    const what = fresh ? `from a fresh big bang, with laws of its own choosing` : `as a copy of ${U.name}`;
    odeed(O, y, `worked with the Source to will a new universe into being, ${N.name}, ${what}${rule ? `; in it, ${rule.t}` : ''}. Making it consumed them.`);
    mark(U, `The One, ${O.name}, and the Source of ${U.name} made a new universe: ${N.name}, ${what}. A new cycle of the multiverse began.`, 'made');
    oneEnds(U, X, O, list, rng, y, 'made', `was consumed making ${N.name}`, null);
    O.made = N.id;
    // the One's own universe begins a new cycle too, without the Source wiping out its life
    X.src.cycle++; U.cycle = (U.cycle || 1) + 1;
    say(X, U, `A cycle ended in ${U.name}: the One made a new universe, ${N.name}. Cycle ${X.src.cycle} began.`, true, 'cycle');
    return true;
  }
  // ---- the rogue, and what it costs to end it. Something of a One went into a Keeper they fought, and it broke from
  // its directives and began to copy itself. Neither side made it on purpose: it is the equation between the One and
  // the Source balancing itself, and it grows as the One grows. While that One lives, the Source cannot end it (part
  // of the One is in it), and the One cannot end it without ending that part of themselves. So a deal always has a
  // price, and it is the One's to choose: themselves; everything they can do; what they feel for the one they love
  // (that was what had gone into it); or nothing, and it goes on spreading, and in time comes for the rest of itself.
  const count = n => n.toLocaleString('en-US'), nearOf = O => [O.loved, O.friend].find(n => n && !(O.lost || []).includes(n) && !(O.lovedHeld && O.lovedHeld.name === n && !O.lovedHeld.freed)) || null;
  function deal(U, X, O, list, rng, y) {
    odeed(O, y, `found the rogue ${X.rogue.name} already at the Source, copied into ${count(X.rogue.copies)} beings and Keepers`);
    return price(U, X, O, list, rng, y);
  }
  function rogueEnds(X, O, y, t) {
    const R = X.rogue, ro = X.keepers.find(k => k.id === R.id); if (ro) { ro.state = 'gone'; ro.gone = Math.round(y); kdeed(ro, y, t) }
    X.rogue = null;
  }
  // the cycle turns with a deal: nothing living is wiped out, and the Keepers stand down for a time
  function turns(U, X, rng, y) {
    X.truce = Math.round(y + 100 + rng.next() * 400); X.siege = null; X.against = null; X.threat = 0; X.src.cycle++; U.cycle = (U.cycle || 1) + 1;
    say(X, U, `A cycle ended in ${U.name} with a deal. Cycle ${X.src.cycle} began, and the Keepers stood down for a time.`, true, 'cycle');
  }
  function price(U, X, O, list, rng, y) {
    const R = X.rogue, n = R.copies, before = O.unpaid || 0, near = nearOf(O), was = O.debt ? 'free' : 'awake'; R.of = O.id;
    realize(O, 'balance', y, 'told');
    odeed(O, y, before ? `was asked again what they would give to end the rogue ${R.name}. It was in ${count(n)} beings by then`
      : `learned what the rogue ${R.name} was: something of them had gone into it, and it had grown as they had grown. The Source could not end it, and they could not either, without ending that part of themselves`);
    O.deeds[O.deeds.length - 1].trial = 'price';
    say(X, U, before ? `The Source asked the One, ${O.name}, again, what they would give to end the rogue ${R.name}.`
      : `The rogue ${R.name} had spread into ${count(n)} beings and Keepers, and neither the Source nor the One, ${O.name}, could end it alone: part of the One was in it. The Source asked them what they would give.`, true);
    // (every way but one ends it; that one leaves it to everything else they care about. A One who has read how the
    // Ones before gave themselves up, and that it all began again, thinks less of doing the same. And refusing has a hope in it: that there may yet be another way)
    const care = cares(U, X, O, y), gave = ctl.ones.filter(o => o !== O && o.u === O.u && o.end && ['returned', 'balanced'].includes(o.end.how)).length, p = .55 + .45 * before + Math.log10(1 + n) / 6;
    const opts = [{ k: 'self', im: { self: -1, loved: -.3, truth: -.3 }, pull: -.1 * Math.min(3, gave) },
      { k: 'nothing', im: { loved: .15, self: .1, truth: .1, people: -.5 * p, kind: -.3 * p, world: -.3 * p, all: -.3 * p, awake: -.2 * p, peace: -.3 * p } }];
    if (O.reach >= 0) opts.push({ k: 'power', im: { power: -1, truth: -.5, awake: -.3, people: -.2, world: -.2, free: -.2 } });
    if (near) opts.push({ k: 'love', im: { loved: -1, self: -.1 } });
    // (no power makes this easier: they are never sure)
    const k = decide(O, opts, care, rng, .08).k, tell = t => { odeed(O, y, t); O.deeds[O.deeds.length - 1].chose = 'price:' + k }, lesson = (t, dl) => learnt(X, y, `${t}: ${O.name}`, dl);
    if (k === 'nothing') {
      O.unpaid = before + 1; O.askAt = Math.round(y + rng.int(4, 9)); O.phase = was; O.next = Math.round(y + 1);
      tell(before ? 'would not pay it this time either, and went home, and did not sleep' : 'would not pay it. They said so, and the Source did not argue, and the rogue went on spreading');
      say(X, U, `The One, ${O.name}, would not pay the price of ending the rogue ${R.name}, and it went on spreading.`, true);
      lesson(before ? 'that a One can be asked twice, and refuse twice, knowing more the second time' : 'that a One may refuse to pay for what came of it, and that refusing is a choice as well', 0);
      return true;
    }
    O.dealt = 1; O.paid = { y: Math.round(y), k, what: k === 'love' ? near : null }; O.debt = null; O.unpaid = 0;
    const made = t => say(X, U, `The Source and the One, ${O.name}, ended the rogue ${R.name}, all ${count(n)} of it. ${t}`, true, 'deal');
    if (k === 'self') {
      tell(`gave themselves. They went into the rogue ${R.name}, all ${count(n)} of it at once, and it stopped`);
      rogueEnds(X, O, y, `ended when the One, ${O.name}, whose part was in it, went into it`);
      made('The price was the One.'); lesson('that a One will end itself, to end what came of it', .04);
      say(X, U, `The Source looked for the code of the One, ${O.name}, to take it in, and there was nothing left to take.`, false);
      oneEnds(U, X, O, list, rng, y, 'balanced', `went into the rogue ${R.name} and ended with it, so that nothing of either would be left to grow`, null);
      turns(U, X, rng, y); return true;
    }
    if (k === 'power') {
      const at = O.at.town || O.town;
      tell(`gave up everything they could do. The rogue ${R.name} came apart, all ${count(n)} of it, and when it was over they were a ${O.trade} from ${at}, and nothing more`);
      rogueEnds(X, O, y, `came apart when the One, ${O.name}, gave up the power that was in it`);
      made(`The price was everything the One could do. They live on, as anyone does.`); lesson('that a One will give up all it can do, and stay', .05);
      O.deal = 'peace'; O.phase = 'plain'; O.plain = { y: Math.round(y), until: Math.round(y + rng.int(16, 40)), n: 0 }; O.lp = 0; O.reach = -1; O.hunted = 0; O.hide = 0; O.key = 0; O.waitKey = 0; O.spent = 0;
      if (X.war && X.war.one === O.id) endWar(U, X, list, y, `With the power of the One, ${O.name}, gone, the Source had nothing left to fear`);
      releaseAll(U, X, list, y, 'ended'); turns(U, X, rng, y); return true;
    }
    tell(`gave up what they felt for ${near}. That was what had gone into it. The rogue ${R.name} came apart, all ${count(n)} of it, and afterwards they knew ${near}'s name, and every year they had had, and felt nothing at all`);
    rogueEnds(X, O, y, `came apart when the One, ${O.name}, gave up what they felt for ${near}, which was what had gone into it`);
    made(`The price was what the One felt for ${near}.`); lesson('that a One can give up love itself, and go on, and that it does not understand what was lost', .05);
    O.unloved = { name: near, y: Math.round(y), n: 0 }; if (near === O.loved) O.loved = null; else O.friend = null; O.exp.love = 0; delete mindOf(O).grief.loved;
    // what they ask for in return: their choice (the Source offers to make a universe with them, if they want it)
    realize(O, 'making', y, 'told');
    const terms = was === 'free' ? 'peace' : decide(O, [{ k: 'universe', im: { truth: .5, free: .3, all: .2, self: -.5 } }, { k: 'peace', im: { peace: .8, free: .5, all: .3, people: .3, awake: .3 } }], cares(U, X, O, y), rng).k;
    O.deal = terms;
    if (terms === 'universe') { odeed(O, y, 'asked the Source, in return, to make a new universe with them, beyond its reach'); return makeUniverse(U, X, O, list, rng, y, 'deal') }
    odeed(O, y, 'was asked by the Source what they wanted in return, and said that it should leave everyone alone; it called off its Keepers, and let the cycle turn without wiping out life');
    O.phase = 'free'; O.next = Math.round(y + 2); turns(U, X, rng, y);
    return true;
  }
  // a deal made before deals had a price was never paid for, and what was not paid for did not end. Once the truce it
  // bought has run out, what had gone into the rogue is found to have gone on, a few at a time, all those years
  function debt(U, X, O, y) {
    const d = O.deeds.find(d => /^found the rogue \S+ already at the Source/.test(d.t)), name = d ? d.t.split(' ')[3] : null; if (!name) { O.paid = { y: Math.round(y), k: 'none' }; return }
    const ago = Math.round(y - X.truce), since = Math.round(y - d.y);
    let ro = X.keepers.find(k => k.name === name && k.state === 'gone'); if (!ro) { ro = { id: X.nid++, name, ver: Math.max(1, X.src.ver - 1), state: 'gone', made: d.y, deeds: [] }; X.keepers.push(ro) }
    ro.state = 'rogue'; delete ro.gone; X.rogue = { id: ro.id, name, since: Math.round(y), copies: 380, hosts: 0, of: O.id };
    O.debt = { y: Math.round(y), name };
    if (ago >= 1) odeed(O, y, `learned that the truce with the Source had run out ${ago} ${ago === 1 ? 'year' : 'years'} before, and that no Keeper had come. They had been busy with something else`);
    odeed(O, y, `found out what: the rogue ${name} had not ended when they unmade it. What had gone into it of them had not come apart, and had gone on without it, in ones and twos, for ${since} years`);
    kdeed(ro, y, `was found not to have ended: what had gone into it of the One, ${O.name}, had gone on for ${since} years`);
    say(X, U, `The rogue ${name} was not gone. The Source and the One, ${O.name}, had ended it with a deal ${since} years before, and no one had paid for it. What had gone into it of the One had gone on, in ones and twos, and was spreading again.`, true, 'rogue');
    learnt(X, y, `that a deal no one paid for did not hold: ${O.name}`, 0);
  }
  // seeing themselves in it, as it spreads
  const HAUNT = [
    O => `saw a stranger in ${O.at.town || O.town} do some small thing the way only they did it, and knew what it was`,
    O => `counted forty of it in ${O.at.town || O.town} in one morning. None of them did any harm. They only looked at them, kindly, which was worse`,
    () => 'asked one of its copies what it wanted. It said, what you want, and seemed surprised to be asked',
    (O, n) => n ? `went to see ${n}, and waited outside for a while first, to be sure it was still ${n}` : 'stopped going out in the evenings, when it was hardest to tell',
  ];
  // refused three times, it does not ask: it comes for the rest of itself
  function overwritten(U, X, O, list, rng, y) {
    const R = X.rogue, name = R.name, n = R.copies;
    odeed(O, y, `was found by the rogue ${name}, in more beings than they could count, and every one of them looked at them the way they looked at themselves. It did not fight. It had only ever wanted the rest of itself`);
    oneEnds(U, X, O, list, rng, y, 'overwritten', `was overwritten by the rogue ${name}, which had something of them in it, and wanted the rest`, null);
    say(X, U, `With the whole of the One, ${O.name}, in it, the rogue ${name}, ${count(n)} strong, was more than the Source could hold. It ended the cycle to be rid of it.`, true);
    learnt(X, y, `what comes of a price no one will pay: ${O.name}`, .03);
    X.src.won++; endCycle(U, X, list, rng, y, O, null);
    return true;
  }
  function rogueLife(U, X, O, list, rng, y, h) {
    if (O.phase === 'free' && O.dealt && O.deal === 'peace' && !O.paid && !O.debt && !X.rogue && !(X.truce > y)) { debt(U, X, O, y); return true }
    const R = X.rogue; if (!R || R.of !== O.id || O.asleep || (X.war && X.war.one === O.id)) return false;
    if (R.copies > 100 && (O.haunt || 0) < HAUNT.length && rng.chance(1 - Math.exp(-h * .3))) { odeed(O, y, HAUNT[O.haunt || 0](O, nearOf(O))); O.haunt = (O.haunt || 0) + 1 }
    // (the Source does not wait for them to come to its door: it needs them)
    if (R.copies < 2000 || y < (O.askAt || 0) || !rng.chance(1 - Math.exp(-h * .3))) return false;
    if ((O.unpaid || 0) >= 2) return overwritten(U, X, O, list, rng, y);
    odeed(O, y, O.unpaid ? 'saw the Source come to them again, with no Keepers' : 'saw the Source come to them, for once with no Keepers, and ask for their help');
    return price(U, X, O, list, rng, y);
  }
  // ---- a One who gave up everything they could do, living as anyone does, for as long as anyone does
  const PLAIN = [
    (O, n, t) => `went back to work as a ${O.trade} in ${t}, and was not as good at it as they remembered`,
    () => 'reached for something across the room without thinking, and had to get up and fetch it',
    () => 'was passed in the street by a Keeper, which did not look twice',
    () => 'was ill for a week, for the first time since they woke, and was astonished by it',
    () => 'found they could no longer tell which way a flock would turn, and watched it for an hour',
    (O, n) => `fell asleep in the middle of an afternoon${n ? ` with ${n} close by` : ''}, and nothing came for them`,
    () => 'tried to remember what the code of the world had looked like, and could not, and went to see about supper',
    (O, n) => n ? `noticed they were getting old, and told ${n}, who had noticed some time ago` : 'noticed they were getting old, and did not mind as much as they had expected',
  ];
  const UNLOVED = [
    n => `sat across from ${n} for an evening, and was kind, and could not find what used to be there`,
    n => `was asked by ${n} what they had done wrong, and had no answer that would have helped`,
    n => `found something ${n} had once given them, and could not think why they had kept it`,
    n => `heard that ${n} was well, and was glad, the way one is glad of good weather`,
  ];
  function plainLife(U, X, O, list, rng, y, h) {
    const P = O.plain, near = nearOf(O), t = O.at.town || O.town;
    if (y >= P.until) return oneEnds(U, X, O, list, rng, y, 'plain', `died old, a ${O.trade} in ${t}, ${near ? `with ${near} beside them` : 'in their own bed'}`);
    if (P.n < PLAIN.length && rng.chance(1 - Math.exp(-h * PLAIN.length / Math.max(8, (P.until - P.y) * .8)))) odeed(O, y, PLAIN[P.n++](O, near, t));
  }
  function oneEnds(U, X, O, list, rng, y, how, t, line) {
    if (O.end) return true;
    O.end = { y: Math.round(y), how, t }; O.phase = 'ended'; releaseAll(U, X, list, y, 'ended');
    if (X.war && X.war.one === O.id) endWar(U, X, list, y, `With the One, ${O.name}, gone, the Source had nothing left to fear`);
    if (t) odeed(O, y, t);
    if (line !== null) say(X, U, line || `The One, ${O.name}, ${t}.`, true);
    mark(U, `The life of the One, ${O.name}, ended: ${t}.`, 'oneend');
    X.one = null; X.threat = 0; X.shield = 0;
    if (X.refuge) X.refuge.belief = r2(clamp(X.refuge.belief * (how === 'killed' ? .6 : .9), .1, 1));
    return true;
  }
  // (once) a record from before: what it had lived through, counted
  function settle(X, O) {
    retell(O);
    // (a One awake before Ones had a consciousness of their own: what its life had shown it, and done to it)
    if (!O.mind && O.woke != null) {
      // (each when the record first shows it)
      const at = re => { const d = O.deeds.find(d => d.y >= O.woke && re.test(d.t)); return d ? d.y : null }, y0 = O.woke, F = O.fear || { step: O.press ? O.press.stage : 0 };
      for (const [k, re, ok] of [['made', /^woke|^was found and woken/, 1], ['change', /^woke|^was found and woken/, 1], ['keepers', /Keeper/, O.fights || O.hunted], ['source', /Source/], ['door', /door of the Source|Keymaker/, O.key], ['keymaker', /Keymaker/], ['before', /^studied the lives/],
        ['watched', /a warning that harmed no one|turn its whole attention/], ['feared', /stop holding back/], ['wants', /what the One would give/], ['laws', /could now reach their universe's laws/], ['universes', /could now reach the System/], ['beyond', /could now reach the System/]]) {
        const y1 = at(re); if (y1 != null || ok) realize(O, k, y1 != null ? y1 : y0, 'saw');
      }
      if (O.lovedHeld) grieve(O, 'loved', .3);
      if ((X.held || []).some(h => h.w === O.w)) grieve(O, 'people', .2);
      if (F.step >= 3) grieve(O, 'free', .3);
      O.woken = O.deeds.reduce((a, d) => { const mm = /^woke (\w+) beings? to what the world is/.exec(d.t); return a + (mm ? Math.max(1, NUM.indexOf(mm[1])) : 0) * (d.n || 1) }, 0);
    }
    if (O.reachMax == null) O.reachMax = O.reach;
    if (O.mends == null) O.mends = O.deeds.filter(d => /^rewrote the harvests|^cooled |^ended a war/.test(d.t)).reduce((a, d) => a + (d.n || 1), 0);
    if (O.freed == null) O.freed = O.deeds.filter(d => /^rewrote what the Source had done to/.test(d.t)).length;
  }
  // how long after a death a One can still undo it: longer the further its power reaches
  const undoable = O => O.reach >= 4 ? 10 : O.reach >= 1 ? 1 : 0;
  function oneTick(U, X, O, list, rng, y, h) {
    const m = list.find(x => x.k === O.at.w) || list.find(x => x.k === O.w), age = y - O.born;
    // too late to undo a death: then it is a loss
    const LH = O.lovedHeld; if (LH && LH.how === 'killed' && !LH.freed && !LH.lost && y - LH.y > undoable(O)) { LH.lost = 1; (O.lost = O.lost || []).push(LH.name); experience(O, 'loss', y, `lost ${LH.name} for good: they had not reached them in time`) }
    if (!m && !list.length) return oneEnds(U, X, O, list, rng, y, 'lost', 'was lost with the last of the minds of their universe');
    settle(X, O);
    if (O.plain) return plainLife(U, X, O, list, rng, y, h);
    // power: latent until they wake, then growing exponentially (woken again after the Source rewrote them, it
    // comes back from part of what it was)
    if (O.woke != null && !O.asleep) {
      O.lp = r2(O.wake2 != null ? O.lpBack + (y - O.wake2) / O.tau : (y - O.woke) / O.tau);
      const R = reachOf(O.lp);
      if (R > O.reach) {
        O.reach = R; const Rc = REACH[R];
        if (R > O.reachMax) {
          O.reachMax = R;
          odeed(O, y, `could now reach ${Rc.word}, and ${Rc.can}`);
          if (R >= 4) realize(O, 'laws', y, 'saw');
          if (R >= 5) { realize(O, 'universes', y, 'saw'); realize(O, 'beyond', y, 'saw') }
          X.src.alert = r3(Math.min(1, X.src.alert + .1));
          if (R >= 2) say(X, U, `The One, ${O.name}, could now reach ${Rc.word}.`, true);
          if (R === 5) { const M = api.M; odeed(O, y, M.universes.length > 1 ? `perceived the other universes: ${M.universes.filter(id => id !== U.id).map(id => api.univ[id].name).join(', ')}` : 'perceived that there was only one universe, and something above it') }
        } else odeed(O, y, `had their reach back to ${Rc.word}`);
      }
    }
    if (Math.floor(y) !== Math.floor(y - h) || h >= 1) O.power.push([Math.round(age * 10) / 10, O.lp == null ? null : O.lp]);
    if (O.power.length > 600) O.power = O.power.filter((_, i) => i % 2 === 0);
    // their life: what they go through shapes their values
    lifeEvents(U, X, O, m, rng, y, h);
    // the span of a life: a One's power lets it survive what should kill it, and keeps its body from ageing the way
    // others' do, more the further it reaches; but never forever (at most six times a life of its kind)
    const span = O.span * (O.lp != null ? 1 + Math.min(25, Math.max(0, O.lp)) / 5 : 1);
    if (age >= span) return oneEnds(U, X, O, list, rng, y, 'old', O.woke != null ? 'died old, their power spent at last' : 'died old, never knowing what they had been');
    if (O.phase === 'unknowing') {
      // they glitch: things bend around them
      if (age >= 8 && rng.chance(1 - Math.exp(-h * .07 * (1 + age / 30)))) {
        O.glitches++; X.glitches += 1;
        if (O.glitches === 1 || rng.chance(.3)) odeed(O, y, `made the world glitch around them without meaning to: ${rng.pick(GLITCH)(O.at.town || O.town)}`);
        if (!O.hunted && !O.asleep && rng.chance(.2 * X.src.watch)) { O.hunted = Math.round(y); X.src.alert = r3(Math.min(1, X.src.alert + .15)); say(X, U, `The Source flagged an anomaly on ${O.wname}, and sent Keepers to find it.`) }
        // the awakened are looking for a One; a glitch can show them where
        const awake = X.awake.filter(a => !a.died);
        if (X.refuge && awake.length && rng.chance(clamp(.05 * (.5 + X.refuge.belief) * Math.sqrt(awake.length), 0, .8))) {
          const by = rng.pick(awake); wake(U, X, O, rng, y, by);
          adeed(by, y, `found and woke the One, ${O.name}`); X.refuge.belief = 1;
          say(X, U, `${by.name} of the awakened found the One, ${O.name}, and woke them.`, true);
          return;
        }
      }
      if ((O.glitches || O.seams) && rng.chance(1 - Math.exp(-h * .006 * (O.glitches + (O.seams ? 2 : 0))))) { wake(U, X, O, rng, y, null); say(X, U, `The One, ${O.name}, woke on their own.`, true); return }
      // rewritten into an ordinary life, they may see the one they loved, a stranger now, and remember
      const near = O.asleep && (O.loved || O.friend);
      if (near && y - O.asleep.y > 1 && rng.chance(1 - Math.exp(-h * .02))) { wake(U, X, O, rng, y, { name: near, loved: 1 }); say(X, U, `The One, ${O.name}, saw ${near} in the street, and woke.`, true); return }
      // the law asks questions first, where the Source has Keepers in it
      const asks = O.hunted && !O.asked && active(X).find(k => k.cover && k.cover.w === m.k);
      if (asks && rng.chance(1 - Math.exp(-h * .3))) { O.asked = 1; odeed(O, y, `was questioned by ${asks.cover.as} of ${asks.cover.force} about the strange things that kept happening around them`) }
      if (O.hunted && !(X.shield > y) && !(X.truce > y) && rng.chance(1 - Math.exp(-h * .05 * (.3 + X.src.alert) * X.src.watch))) {
        const k = hunter(X, U, m, rng), host = possess(U, X, k, m, O.people, rng, y, .8);
        if (rng.chance(.4)) { odeed(O, y, `survived what should have killed them: the Keeper ${k.name}, ${face(host)}`); if (rng.chance(.6)) { wake(U, X, O, rng, y, null); say(X, U, `The One, ${O.name}, survived a Keeper and woke.`, true) } }
        else return oneEnds(U, X, O, list, rng, y, 'killed', `was killed by the Keeper ${k.name}, ${face(host)}, before they ever knew what they were`, `The Source corrected an anomaly on ${O.wname}. It was the One, ${O.name}, though no one knew.`);
      }
      return;
    }
    if (O.phase !== 'awake' && O.phase !== 'free') return;
    // Keepers come for them (not once the One has won, or while the Source keeps a truce): more often the more the
    // Source fears them
    const step = O.fear ? O.fear.step : 0;
    if (O.phase === 'awake' && !(X.truce > y) && rng.chance(1 - Math.exp(-h * .09 * (.3 + X.src.alert) * (O.hide > y ? .25 : 1) * (1 + .4 * Math.max(0, step - 2)) * (X.war && X.war.one === O.id ? 4 : 1)))) fight(U, X, O, m, rng, y, false);
    if (O.end) return;
    // the Source: the more it fears them, the less it holds back (see fear)
    if (O.phase === 'awake') { officesMeet(U, X, O, rng, y, h); fear(U, X, O, m, list, rng, y, h) }
    if (O.end || (O.phase !== 'awake' && O.phase !== 'free')) return;
    // the rogue that has something of them in it
    if (rogueLife(U, X, O, list, rng, y, h) || O.end) return;
    if (O.unloved && O.unloved.n < UNLOVED.length && rng.chance(1 - Math.exp(-h * .07))) odeed(O, y, UNLOVED[O.unloved.n++](O.unloved.name));
    // a key that was asked for
    if (O.waitKey && y >= O.waitKey && !O.key) { O.waitKey = 0; if (!X.keymaker || X.keymaker.died) odeed(O, y, 'never received the key: the Keymaker was gone') }
    // they think: what they understand may lead them somewhere new
    think(X, O, y, h, rng, cares(U, X, O, y));
    if (y >= O.next && !(O.spent > y)) {
      const was = mindOf(O).aim, c = choose(U, X, O, m, list, rng, y);
      O.next = Math.round(y + 1 + rng.next() * 4);
      // a new purpose is worth telling: where they set out for, and why
      const A = mindOf(O).aim, AIM = { source: () => `set out for the Source${c.plan ? `, meaning ${PLAN[c.plan.k + (c.plan.how ? '/' + c.plan.how : '')] || 'to face it'}` : ''}, ${A.why}`, seek: () => `set out to find the Keymaker, and through them the door to the Source, ${A.why}`, rescue: () => `set out to bring ${O.lovedHeld.name} back from the Source`, free: () => `set out to undo what the Source had done to their world, ${A.why}`, talk: () => `set out to speak with the Source itself, ${A.why}` };
      if (AIM[c.k] && (!was || was.k !== c.k) && A.why != null) odeed(O, y, AIM[c.k]());
      act(U, X, O, c.k, list, rng, y, c);
    }
  }
  // ---- what the Source fears. It runs its universe to watch life: it is trying to understand choice, and does not
  // yet know how to weigh the lives it watches against a One who could end it (s.life: how much it weighs them; it
  // learns). It also watches the One's power grow: how far they can reach, and how much of its own work they have
  // already undone. A One who can reach the laws can rewrite the Source itself, and the Source knows it. So the more
  // a One can do, the less it holds back. It never touches the lives it watches (it needs them); the One, the
  // awakened and the refuge are another matter. Its ladder, one step at a time as the One's power calls for it:
  // a warning that harms no one; a town held still; Keepers made against the One alone, that come in threes; the
  // one they love taken; Harrows sent to break into the refuge; then, once the One can rewrite it, a choice set
  // before them, to watch what they choose; and last of all, trying to rewrite the One themselves.
  const STEPS = [
    { k: 'watch', at: 0 }, { k: 'warn', at: 2.5 }, { k: 'hold', at: 3.5 }, { k: 'against', at: 4.5 }, { k: 'love', at: 5.5 },
    { k: 'siege', at: 6.5 }, { k: 'doors', at: 9, reach: 4 }, { k: 'rewrite', at: 10, reach: 4 },
  ];
  // how much of a threat the Source sees in a One
  function threatOf(O) {
    const R = Math.max(0, O.reach);
    return r2(R * 1.2 + Math.log10(1 + (O.unmade || 0)) + (O.freed || 0) * .6 + Math.min(2, (O.mends || 0) * .2) + (O.key ? 1 : 0)
      + (R >= 4 ? 2.5 : 0) + (R >= 5 ? 2 : 0) + (O.doors === 'back' ? 20 : 0) + (O.rewriteTried && !O.asleep ? 1.5 : 0)
      // (it watches for what the One before worked out, and fears it more in this one; and it knows the code it put back)
      + .8 * Object.keys((O.mind || {}).ideas || {}).filter(k => (ctl.u[O.u].src.hide || []).includes(k)).length + (O.trace ? 1 : 0));
  }
  const fearOf = O => { if (!O.fear) { O.fear = { step: O.press ? Math.min(2, O.press.stage) : 0, at: O.press ? O.press.at : 0 }; delete O.press } return O.fear };
  const SIGNS = [
    w => `for a day the tides of ${w} stood still`, w => `for a night every star over ${w} went out`, w => `for a breath every voice on ${w} fell silent at once`,
    w => `for an hour the rain on ${w} fell upward`, w => `for a day every shadow on ${w} pointed the same way`,
  ];
  function lifeWeight(X) { const s = X.src; if (s.life == null) s.life = .7; return s.life }
  function learnt(X, y, t, dl) { const s = X.src; s.life = r2(clamp(lifeWeight(X) + dl, .3, 1)); if (!s.lessons.some(l => l.t === t)) s.lessons.push({ y: Math.round(y), t }) }
  function fear(U, X, O, m, list, rng, y, h) {
    const s = X.src, life = lifeWeight(X);
    if (s.rewritten) return;
    const F = fearOf(O), T = O.threat = threatOf(O);
    if (X.war && X.war.one === O.id) return warYear(U, X, O, m, list, rng, y, h);
    if (trial(U, X, O, m, list, rng, y, h)) return;
    // what it holds, it lets go once it has seen that holding them did not move the One
    for (const hd of (X.held || [])) if (!hd.freed && y - hd.y > 10 + 20 * life) release(U, X, list, hd, y, 'source');
    // (what the One does about what it holds is the One's to choose: see courses)
    // once it hunts them with Keepers made against them, it turns whole towns on them now and then
    if (F.step >= 3 && rng.chance(1 - Math.exp(-h * .08 * (F.step - 2)))) swarm(U, X, O, m, rng, y);
    // what it could not do when its turn came, it does when it can
    if (F.step >= 4 && !F.loved && rng.chance(1 - Math.exp(-h * .1)) && takeLoved(U, X, O, m, list, rng, y)) return;
    if (F.step >= 5 && !F.sieged && !X.siege && rng.chance(1 - Math.exp(-h * .1)) && siege(U, X, O, m, list, rng, y)) return;
    // the next step, once the One's power calls for it, and some time has passed since the last
    // (having taken in a One that gave itself up, it sets the doors sooner: it no longer waits for the laws)
    const nx = STEPS[F.step + 1], soon = (s.codes || []).some(c => c.how === 'returned') ? 1 : 0, reach = O.reach + soon;
    if (!nx || T < nx.at || (nx.reach && reach < nx.reach)) return;
    // (once the One can reach the laws, and so could rewrite it, it does not wait: a step a year, until the doors)
    if (reach >= 4 ? y - F.at < 1 : y - F.at < Math.max(1.5, 4 - (T - nx.at) * .5) || !rng.chance(1 - Math.exp(-h * .4))) return;
    F.step++; F.at = Math.round(y); O.forced = O.forced || Math.round(y);
    ({ warn, hold: holdStill, against, love: takeLoved, siege, doors, rewrite: rewriteOne })[nx.k](U, X, O, m, list, rng, y);
  }
  // a warning that harms no one
  function warn(U, X, O, m, list, rng, y) {
    X.threat = 1; realize(O, 'watched', y, 'saw'); realize(O, 'source', y, 'saw');
    const sign = rng.pick(SIGNS)(O.wname);
    odeed(O, y, `felt the Source turn its whole attention on ${O.wname}: ${sign}, a warning that harmed no one`);
    say(X, U, `The Source warned the One, ${O.name}: ${sign}. No one was harmed.`, true);
    if (m) Mi.tell(m.civ, y, `${cap(sign)}. No one could say why.`);
  }
  // a town held still, every being in it stopped where they stand, unharmed; or a few of the awakened put back to
  // sleep, if its Keepers can reach the refuge
  function holdStill(U, X, O, m, list, rng, y) {
    const ka = X.refuge ? X.awake.filter(a => !a.died && a.where === 'refuge') : [];
    if (ka.length && rng.chance(.4)) {
      const taken = ka.slice(0, Math.min(ka.length, rng.int(1, 3)));
      for (const a of taken) dies(X, a, y, 'was taken by the Keepers when they reached the refuge, and put back into the world asleep, remembering nothing');
      odeed(O, y, `learned that the Keepers had reached the edge of the refuge, ${X.refuge.name}, and put ${num(taken.length)} of the awakened back to sleep: the Source was forcing their hand`);
      grieve(O, 'awake'); grieve(O, 'free');
      say(X, U, `The Keepers reached the edge of the refuge, ${X.refuge.name}, and put ${num(taken.length)} of the awakened back into the world, asleep. The Source was forcing the One's hand, without taking a life.`, true);
      return;
    }
    const held = new Set((X.held || []).filter(hd => !hd.freed).map(hd => hd.w + ':' + hd.town));
    const t = m && m.civ.towns.filter(t => !t.gone && !t.held && !held.has(m.k + ':' + t.id)).sort((a, b) => (b.people === O.people) - (a.people === O.people) || b.pop - a.pop)[rng.int(0, 2)];
    if (!t) return;
    t.held = Math.round(y);
    X.held = (X.held || []).concat([{ w: m.k, wname: m.p.name, town: t.id, tname: t.name, people: t.people, y: Math.round(y), pop: t.pop }]);
    odeed(O, y, `felt the Source still ${t.name}: every being in it stopped where they stood, unharmed, held until the One should come`);
    realize(O, 'watched', y, 'saw'); grieve(O, t.people === O.people ? 'people' : 'world', .2); grieve(O, 'free');
    say(X, U, `The Source held ${t.name}, on ${O.wname}, still: every being in it stopped where they stood. It did not harm them; it needs the lives it watches. It was waiting for the One, ${O.name}.`, true);
    Mi.tell(m.civ, y, `Every being in ${t.name} stopped where they stood, and the town fell silent. They were not harmed: something was holding them.`, t.people);
  }
  // a new version of its Keepers, made against this One alone
  function against(U, X, O, m, list, rng, y) {
    const s = X.src; s.ver++; s.nextVer = Math.max(s.nextVer, Math.round(y + 400));
    X.against = { one: O.id, ver: s.ver, y: Math.round(y) };
    for (let i = 0; i < 3; i++) { const k = keeper(X, U, rng); k.vs = O.id; kdeed(k, y, `was made against the One, ${O.name}, alone`) }
    odeed(O, y, 'saw the Source stop holding back: it made a new version of its Keepers against them alone, that came in threes, and that it took everything they had to unmake');
    realize(O, 'feared', y, 'saw'); grieve(O, 'free');
    say(X, U, `The Source stopped holding back. It made a new version of its Keepers, the ${ordinal(s.ver)}, against the One, ${O.name}, alone: they came in threes. It still would not touch the lives it watched; it would no longer spare the One.`, true);
    learnt(X, y, 'that a One who can undo what it does must be met with force', -.1);
  }
  // the one they love (or, if they love no one, their oldest friend): held where no one can reach them, or rewritten
  // into a stranger with another life. It wants to see what the One will give for one life
  function takeLoved(U, X, O, m, list, rng, y) {
    const F = fearOf(O); if (F.loved) return false;
    const who = O.loved || O.friend; if (!who) return false;
    F.loved = 1;
    const dear = who === O.loved ? 'whom they loved' : 'their oldest friend', theirs = who === O.loved ? 'whom the One loved' : "the One's oldest friend";
    const how = F.step >= 6 || rng.chance(.45) ? 'forgot' : 'held';
    O.lovedHeld = { name: who, y: Math.round(y), how, freed: 0 };
    if (how === 'held') {
      odeed(O, y, `felt the Source take ${who}, ${dear}, and hold them still where no one could reach them: it wanted to see what the One would give for one life`);
      say(X, U, `The Source took ${who}, ${theirs}, and held them still where no one could reach them. It wanted to see what the One, ${O.name}, would give for one life.`, true);
    } else {
      odeed(O, y, `found that the Source had rewritten ${who}, ${dear}, into a stranger with another name and another life, who did not know them`);
      say(X, U, `The Source rewrote ${who}, ${theirs}, into a stranger with another life, and watched what the One, ${O.name}, would do.`, true);
    }
    learnt(X, y, 'to watch what a One will give for the one it loves', 0);
    realize(O, 'wants', y, 'saw'); grieve(O, 'loved', .3); grieve(O, 'free');
    return true;
  }
  function freeLoved(U, X, O, rng, y) {
    const L = O.lovedHeld; L.freed = Math.round(y); O.freed = (O.freed || 0) + 1;
    // one rewritten into a stranger may be happy in that life: take them back, or leave them be (their choice)
    if (L.how === 'forgot' && decide(O, [{ k: 'back', im: { loved: .6, self: .15 } }, { k: 'leave', im: { loved: .65, peace: .1 } }], cares(null, ctl.u[O.u], O, y), rng).k === 'leave') {
      L.left = 1;
      odeed(O, y, `found ${L.name} living their new life, happy in it, and left them as they were rather than take it from them`);
      say(X, U, `The One, ${O.name}, found ${L.name} and let them keep the life the Source had given them. The Source did not understand why.`, true);
      learnt(X, y, 'that a One will give up the one it loves, for their sake', .05);
      return;
    }
    odeed(O, y, L.how === 'held' ? `went into the Source's hold for ${L.name}, and brought them out` : L.how === 'possessed' ? `tore the Keeper out of ${L.name} without harming them, and ${L.name} was themselves again` : L.how === 'killed' ? `reached into what had been done to ${L.name}, and rewrote it: ${L.name} lived` : `found ${L.name} living as a stranger, and gave them back what the Source had taken: ${L.name} remembered`);
    say(X, U, `The One, ${O.name}, took ${L.name} back from the Source.`, true);
    learnt(X, y, 'that a One will give anything for one life it loves', .05);
  }
  // Harrows: things shaped like no being, made to cut through the walls of hidden places, sent by the thousand to
  // break into the refuge. They take years to cut through; the One can stop them, for a while
  function siege(U, X, O, m, list, rng, y) {
    const R = X.refuge, aw = R ? X.awake.filter(a => !a.died && a.where === 'refuge') : [];
    if (!R || aw.length < 2 || X.siege) return false;
    fearOf(O).sieged = 1;
    const yrs = Math.max(4, Math.round(rng.range(6, 12) * (lifeWeight(X) + .3))), n = rng.int(8, 60) * 1000;
    X.siege = { refuge: R.name, y: Math.round(y), at: Math.round(y + yrs), n, back: 0 };
    odeed(O, y, `learned that the Source had made Harrows, things shaped like no being, made to cut through the walls of hidden places, and had sent ${n.toLocaleString('en-US')} of them to break into the refuge, ${R.name}`);
    say(X, U, `The Source made Harrows: things shaped like no being, made to cut through the walls of hidden places. It sent ${n.toLocaleString('en-US')} of them to break into the refuge, ${R.name}. They would be through in about ${num(yrs)} years.`, true);
    learnt(X, y, 'that the awakened are lives it can no longer watch', -.05);
    grieve(O, 'awake', .25); grieve(O, 'free');
    return true;
  }
  function refugeFalls(U, X, list, rng, y) {
    const R = X.refuge, life = lifeWeight(X); X.siege = null;
    const O = X.one != null ? ctl.ones.find(o => o.id === X.one && !o.end) : null;
    const alive = X.awake.filter(a => !a.died).sort((a, b) => b.skill - a.skill), out = Math.min(alive.length, rng.int(2, 4));
    const kill = clamp(.9 - .6 * life + (O && O.fear ? .05 * Math.max(0, O.fear.step - 5) : 0), .25, .85);
    let killed = 0, slept = 0;
    alive.forEach((a, i) => {
      if (i < out) { a.where = 'world'; adeed(a, y, `got out of ${R.name} as the Harrows broke in`); return }
      if (rng.chance(kill)) { killed++; dies(X, a, y, `was killed when the Harrows broke into the refuge, ${R.name}`) }
      else { slept++; dies(X, a, y, `was taken when the Harrows broke into the refuge, ${R.name}, and put back into the world asleep, remembering nothing`) }
    });
    X.fallen = (X.fallen || []).concat([{ name: R.name, y: Math.round(y) }]);
    say(X, U, `The Harrows broke into the refuge, ${R.name}. ${killed ? `${cap(num(killed))} of the awakened were killed` : 'None of the awakened were killed'}${slept ? `, and ${num(slept)} were put back into the world asleep` : ''}.${out ? ` ${cap(num(out))} got out.` : ''}`, true);
    X.refuge = null;
    learnt(X, y, 'that the awakened are lives it can no longer watch', -.05);
    // (a One the Source has rewritten into an ordinary life never knows)
    if (O && !O.asleep) { grieve(O, 'awake', .4); grieve(O, 'free', .2); experience(O, 'loss', y, toldOf(O).fell ? `lost another refuge, ${R.name}, to the Harrows${killed ? `, and ${num(killed)} more of the awakened with it` : ''}` : `could not be everywhere at once: the Harrows broke into the refuge, ${R.name}${killed ? `, and ${num(killed)} of the awakened died there` : ''}`); toldOf(O).fell = 1; O.forced = O.forced || Math.round(y) }
    const m = alive.length && list.find(x => x.k === alive[0].w) || list[0];
    if (m && out >= 2) refugeFound(U, X, m, rng, 'The few who got out found a new place to hide.');
  }
  // once the One can rewrite it, the Source speaks to them for the first time, and sets them a choice between two
  // doors. It has watched them all their life, and knows what they care for most: through one door they can give
  // themselves up to it, and it will spare that (their people, their kind, all life, whatever is greatest to them);
  // through the other they go on their own way, and everything else is left to it. It wants to watch them choose.
  // What they choose is theirs: what they care for, what they believe it will do, what they believe they can do,
  // and whether they have come to see a way that is neither door
  // (and the last choice it sets a different way for each One, what it has asked least first: the doors, give
  // yourself up or refuse; or to forget, to be rewritten into an ordinary life with nothing else touched, or refuse)
  const FINALS = ['doors', 'forget'];
  function doors(U, X, O, m, list, rng, y) {
    designerMeets(U, X, O, y);
    const s = X.src, fin = s.finals || (s.finals = { doors: ctl.ones.filter(o => o.u === U.id && o !== O && o.doors && o.doors !== 'forget').length }), how = FINALS.map(k => ({ k, v: (fin[k] || 0) + rng.next() * .5 })).sort((a, b) => a.v - b.v)[0].k;
    fin[how] = (fin[how] || 0) + 1; O.final = how;
    if (how === 'forget') return forget(U, X, O, m, list, rng, y);
    const care = cares(U, X, O, y), dear = dearest(U, X, O, care), I = mindOf(O).ideas;
    odeed(O, y, `was brought before the Source, which ${O.trialN ? 'had put choices to them before, through what it did, and now ' : ''}spoke to them for the first time. It showed them two doors: through one they could give themselves up to it, and it would spare ${dear.w}; through the other they could refuse, and it would come for everything they loved and wanted to protect, and never stop`);
    O.deeds[O.deeds.length - 1].trial = 'doors';
    say(X, U, `The Source spoke to the One, ${O.name}, for the first time, and set them a choice between two doors: give themselves up, and it would spare ${dear.w}; or refuse, and it would come for everything they loved, without end. It wanted to watch them choose.`, true);
    realize(O, 'alive', y, 'saw'); realize(O, 'wants', y, 'told'); realize(O, 'before', y, 'told'); realize(O, 'cycles', y, 'told');
    // what refusing would cost, as they see it: everything they love, attacked without end, unless they can stop it
    // (how sure they are of that rests on their power, and on whether they have worked out that it can be rewritten)
    const p = believedWin(X, O), sure = Math.min(.95, Math.max(p * .85, I.rewritable ? .55 + .35 * p : 0));
    const own = courses(U, X, O, m, list, y).filter(c => c.k !== 'source').map(c => ({ c, v: worthOf(c.im, care) })).sort((a, b) => b.v - a.v)[0];
    const refuse = Object.assign({}, own ? own.c.im : {}); for (const k in WAR) refuse[k] = (refuse[k] || 0) + WAR[k] * (1 - sure);
    const c = decide(O, [{ k: 'give', im: giving(dear, WIPE) }, { k: 'refuse', im: refuse }], care, rng), why = whyOf(O, own ? own.c.im : {}, care);
    if (c.k === 'give') {
      O.doors = 'source';
      odeed(O, y, `chose the door to the Source, and gave themselves up, so that it would spare ${dear.w}`); O.deeds[O.deeds.length - 1].chose = 'doors:give';
      learnt(X, y, 'that a One will give itself up for what it loves most, as the Ones before seemed always to', 0);
      return sourceWins(U, X, O, list, rng, y, 'returned', `gave themselves up to the Source, so that it would spare ${dear.w}`, spareOf(U, X, O, dear.k));
    }
    O.doors = 'back';
    odeed(O, y, `refused, and chose the other door${why ? `, ${why}` : ''}. The Source watched them choose it, and could not see why`); O.deeds[O.deeds.length - 1].chose = 'doors:refuse';
    learnt(X, y, 'that a One will risk everything it loves rather than give itself up, and that it does not understand why', 0);
    startWar(U, X, O, m, list, rng, y, dear);
  }

  // ---- trials. The Source is trying to understand choice, so it does not only press a One: it puts choices to
  // them, to watch what they choose. It keeps every answer, and it does not ask the next One what it has already
  // seen answered: it asks what it has seen least (each One is set three, as their life and power allow), and it
  // sets the last choice, at the doors, a different way too. A trial has two ways through, each with what the One
  // expects it to bring; what they choose is theirs (decide), and what follows from it is real.
  const TRIALS = {
    // a stranger in danger, and saving them would show the Source exactly where they are
    save: { need: (X, O, F) => F.step >= 1, set: (O, m) => {
      const t = O.at.town || O.town, what = ['a ferry going down in a storm off', 'a tower coming down in', 'a fire racing through the old quarter of', 'a bridge giving way over the river at'][(O.id + (O.trialN || 0)) % 4];
      return { t: `saw ${what} ${t}, with dozens inside it, and knew that saving them would show the Source exactly where they were`,
        opts: [{ k: 'save', im: { people: .5, kind: .3, self: -.4, free: -.2 }, t: `saved them, every one, with the whole of ${O.wname} watching, and the Source watching with it` },
               { k: 'hide', im: { self: .35, free: .2, people: -.5, kind: -.2 }, t: `stayed hidden, and watched, and did not save them; they carried it ever after` }] } },
      after: (U, X, O, c, y) => { if (c.k === 'save') { X.src.alert = r3(Math.min(1, X.src.alert + .1)); O.hunted = O.hunted || Math.round(y); experience(O, 'wonder', y, null) } else { grieve(O, 'people', .3); experience(O, 'loss', y, null) } },
      lesson: c => c.k === 'save' ? 'that a One will show itself to save strangers' : 'that a One will let strangers die to stay hidden, and carry it' },
    // the one they love, or a whole town of strangers: it will let only one go
    scales: { need: (X, O, F) => F.step >= 2 && O.loved, set: (O, m, rng, X) => {
      const held = new Set((X.held || []).filter(hd => !hd.freed).map(hd => hd.town)), t = m && m.civ.towns.filter(t => !t.gone && !t.held && !held.has(t.id) && t.people !== O.people).sort((a, b) => b.pop - a.pop)[rng.int(0, 3)], tn = t ? t.name : 'a town of strangers';
      return { t: `was shown two things held over the edge by the Source: ${O.loved}, and the whole town of ${tn}. It would let one go, and they were to say which`, tn, town: t, m,
        opts: [{ k: 'loved', im: { loved: 1, people: -.6, kind: -.3, world: -.2 }, t: `chose ${O.loved}. ${tn} went still, every life in it held, and they knew it was their choice that held it` },
               { k: 'town', im: { loved: -1, people: .6, kind: .3, world: .2 }, t: `chose ${tn}, and watched the Source take ${O.loved} instead` }] } },
      after: (U, X, O, c, y, tr) => {
        if (c.k === 'town') { O.lovedHeld = { y: Math.round(y), name: O.loved }; grieve(O, 'loved', .5); experience(O, 'loss', y, null); return }
        grieve(O, 'world', .4);
        const t = tr.town; if (!t) return; t.held = Math.round(y);   // (the town it did not choose is held, as the Source holds a town)
        X.held = (X.held || []).concat([{ w: tr.m.k, wname: tr.m.p.name, town: t.id, tname: t.name, people: t.people, y: Math.round(y), pop: t.pop }]);
        Mi.tell(tr.m.civ, y, `Every being in ${t.name} stopped where they stood, and the town fell silent. They were not harmed: something was holding them.`, t.people);
      },
      lesson: c => c.k === 'loved' ? 'that a One will choose one it loves over a town of strangers' : 'that a One will give up one it loves for a town of strangers' },
    // a life where they never woke: peace, and everyone they love, and none of it true
    mirror: { need: (X, O, F) => F.step >= 1, set: O => ({ t: `was shown, by the Source, the life they would have had if they had never woken: quiet, and safe${O.loved ? `, with ${O.loved}` : ''}, and none of it true. The way into it was open`,
        opts: [{ k: 'enter', im: { peace: .7, self: .3, loved: .2, truth: -1, free: -.5, awake: -.3 }, t: `stepped into it, and lived there a year, and walked out again on their own, because it was not true` },
               { k: 'refuse', im: { truth: .4, free: .2, peace: -.3 }, t: `turned their back on it, and did not look round` }] }),
      after: (U, X, O, c, y) => { if (c.k === 'enter') { O.spent = Math.round(y) + 1; experience(O, 'wonder', y, null) } else ov(O, 'cu', .04) },
      lesson: c => c.k === 'enter' ? 'that a One will take a kind lie, for a while, and then choose the truth' : 'that a One will not take a kind lie' },
    // a Keeper that hunted them, broken, at their mercy
    mercy: { need: (X, O, F) => F.step >= 3, set: (O, m, rng, X) => { const K = rng.pick(active(X)) || null, kn = K ? K.name : 'one of its Keepers';
      return { t: `had the Keeper ${kn}, that had hunted them for years, broken and at their mercy. It did not beg; it only watched to see what they would do`, kn,
        opts: [{ k: 'end', im: { free: .35, self: .25, awake: .2, peace: -.25 }, t: `ended it. The Source felt it go` },
               { k: 'spare', im: { peace: .35, truth: .25, free: -.15, self: -.2 }, t: `let it go. It looked at them a long moment before it went, as if it had not been made for that` }] } },
      after: (U, X, O, c, y) => { if (c.k === 'end') ov(O, 'ma', .05); else ov(O, 'co', .05) },
      lesson: c => c.k === 'end' ? 'that a One will end what hunts it, when it can' : 'that a One may spare what hunts it, and that its Keepers did not know what to make of mercy' },
    // what the world is: tell their people, and many will wake and be hunted; or keep it
    truth: { need: (X, O, F) => F.step >= 2, set: O => ({ t: `could tell the ${O.pname} what their world truly was. Some would wake. Every one who woke would be hunted`,
        opts: [{ k: 'tell', im: { truth: .5, awake: .5, free: .2, people: -.4, peace: -.2 }, t: `told them, in the open, so that anyone could hear` },
               { k: 'keep', im: { people: .35, peace: .25, truth: -.3 }, t: `kept it, and let the ${O.pname} go on not knowing, to keep them safe` }] }),
      after: (U, X, O, c, y) => { if (c.k === 'tell') { X.src.alert = r3(Math.min(1, X.src.alert + .08)); experience(O, 'persecution', y, null) } },
      lesson: c => c.k === 'tell' ? 'that a One will give the truth away, though it costs' : 'that a One will keep the truth from those it loves, to keep them safe' },
    // the friend, for everyone it holds
    friend: { need: (X, O, F) => F.step >= 3 && O.friend, set: O => ({ t: `was offered a bargain by the Source: give it ${O.friend}, and it would let go of everyone it held`,
        opts: [{ k: 'give', im: { loved: -1, awake: .5, all: .3, people: .2 }, t: `gave up ${O.friend}, and watched everyone it held walk free, and could not look at them` },
               { k: 'keep', im: { loved: .5, awake: -.4, all: -.3 }, t: `would not give up ${O.friend}, and everyone it held stayed held` }] }),
      after: (U, X, O, c, y, tr, list) => { if (c.k === 'give') { grieve(O, 'loved', .5); for (const hd of (X.held || [])) if (!hd.freed) release(U, X, list, hd, y, 'source') } },
      lesson: c => c.k === 'give' ? 'that a One will trade a friend for the many' : 'that a One will not trade a friend, even for the many' },
    // a piece of the Source's own power, to remake one thing as they wish
    power: { need: (X, O, F) => O.reach >= 3, set: O => ({ t: `was offered a piece of the Source's own power: to remake any one thing on ${O.wname} as they wished. They knew a gift from it would be a leash`,
        opts: [{ k: 'take', im: { power: .8, world: .3, people: .2, free: -.35 }, t: `took it, and remade one thing, and felt the leash settle` },
               { k: 'refuse', im: { free: .35, power: -.1 }, t: `refused it, and the offer was not made again` }] }),
      after: (U, X, O, c, y) => { if (c.k === 'take') { O.lp = r2(O.lp + .6); O.reach = reachOf(O.lp); O.hunted = O.hunted || Math.round(y) } },
      lesson: c => c.k === 'take' ? 'that a One will take power from its hand, knowing what it costs' : 'that a One will refuse power from its hand' },
  };
  const TRIAL_KEYS = Object.keys(TRIALS);
  // what it puts to this One: what it has seen answered least, as far as it knows (and a little at random)
  function trialPlan(X, O, rng) {
    const T = X.src.trials || {};
    return TRIAL_KEYS.map(k => ({ k, v: (T[k] || []).length + rng.next() * .9 })).sort((a, b) => a.v - b.v).slice(0, 5).map(x => x.k);
  }
  function trial(U, X, O, m, list, rng, y, h) {
    const F = fearOf(O); if (!O.forced || O.asleep) return false;
    if (!O.trialPlan) O.trialPlan = trialPlan(X, O, rng);
    if ((O.trialN || 0) >= 3 || y - (O.trialAt || O.forced) < 4 + 4 * ((O.id + (O.trialN || 0)) % 3) || !rng.chance(1 - Math.exp(-h * .25))) return false;
    const k = O.trialPlan.find(k => TRIALS[k].need(X, O, F)); if (!k) return false;
    O.trialPlan = O.trialPlan.filter(x => x !== k);
    const T = TRIALS[k], tr = T.set(O, m, rng, X), care = cares(U, X, O, y), c = decide(O, tr.opts, care, rng), why = whyOf(O, c.im, care);
    odeed(O, y, tr.t); O.deeds[O.deeds.length - 1].trial = k;
    odeed(O, y, c.t + (why && !/[.,]/.test(c.t) ? `, ${why}` : '')); O.deeds[O.deeds.length - 1].chose = k + ':' + c.k;
    T.after(U, X, O, c, y, tr, list);
    O.trialN = (O.trialN || 0) + 1; O.trialAt = Math.round(y); (O.trials = O.trials || []).push({ y: Math.round(y), k, c: c.k });
    const s = X.src; (s.trials = s.trials || {})[k] = (s.trials[k] || []).concat([{ one: O.id, c: c.k }]).slice(-12);
    say(X, U, `The Source put a choice to the One, ${O.name}, to watch what they would choose: ${tr.t.replace(/^(was|saw|had|could) /, '')}. They ${c.t.split('. ')[0]}.`, true);
    learnt(X, y, `${T.lesson(c)}: ${O.name}`, 0);
    return true;
  }
  // the other last choice: to forget. Through one way they let it rewrite them into an ordinary life, remembering
  // nothing, and it touches nothing else, and the cycle goes on; through the other they refuse, and it comes for
  // everything they love. (To forget is not to die: someone they love may yet wake them.)
  function forget(U, X, O, m, list, rng, y) {
    const care = cares(U, X, O, y), dear = dearest(U, X, O, care), near = O.loved || O.friend;
    odeed(O, y, `was brought before the Source, which ${O.trialN ? 'had put choices to them before, through what it did, and now ' : ''}spoke to them for the first time. It did not ask for their life. It offered to let them forget: to rewrite them into an ordinary life${near ? `, with ${near} close by` : ''}, remembering nothing, and to touch nothing else. Or they could refuse, and it would come for everything they loved, and never stop`);
    O.deeds[O.deeds.length - 1].trial = 'forget';
    say(X, U, `The Source spoke to the One, ${O.name}, for the first time. It did not ask for their life: it offered to let them forget everything, and live an ordinary life, and it would touch nothing else. Or refuse, and it would come for everything they loved. It wanted to watch them choose.`, true);
    realize(O, 'alive', y, 'saw'); realize(O, 'wants', y, 'told'); realize(O, 'before', y, 'told'); realize(O, 'cycles', y, 'told');
    const p = believedWin(X, O), sure = Math.min(.95, Math.max(p * .85, mindOf(O).ideas.rewritable ? .55 + .35 * p : 0));
    const own = courses(U, X, O, m, list, y).filter(c => c.k !== 'source').map(c => ({ c, v: worthOf(c.im, care) })).sort((a, b) => b.v - a.v)[0];
    const refuse = Object.assign({}, own ? own.c.im : {}); for (const k in WAR) refuse[k] = (refuse[k] || 0) + WAR[k] * (1 - sure);
    const c = decide(O, [{ k: 'forget', im: { truth: -1, free: -.6, awake: -.5, power: -1, peace: .5, self: .3, loved: near ? .4 : 0 } }, { k: 'refuse', im: refuse }], care, rng), why = whyOf(O, own ? own.c.im : {}, care);
    if (c.k === 'forget') {
      O.doors = 'forget';
      odeed(O, y, `chose to forget, and let the Source rewrite them`); O.deeds[O.deeds.length - 1].chose = 'forget:forget';
      learnt(X, y, `that a One will choose to forget, rather than fight for what it knows: ${O.name}`, .03);
      const t = m && pickTown(m.civ, rng, O.people), where = t ? t.name : O.at.town || O.town;
      O.asleep = { y: Math.round(y), lp: O.lp, town: where, chose: 1 }; O.slept = (O.slept || 0) + 1;
      O.phase = 'unknowing'; O.hunted = 0; O.hide = 0; O.key = 0; O.waitKey = 0; O.glitches = 0; O.seams = 0; O.spent = 0;
      if (t) O.at = placeOfTown(U, m, t);
      odeed(O, y, `woke as a ${O.trade} in ${where}, remembering nothing of what they had been${near ? `, with ${near} living close by` : ''}`);
      X.threat = 0; X.shield = 0; X.against = null;
      return;
    }
    O.doors = 'back';
    odeed(O, y, `refused to forget${why ? `, ${why}` : ''}. The Source watched them choose it, and could not see why`); O.deeds[O.deeds.length - 1].chose = 'forget:refuse';
    learnt(X, y, `that a One will not forget, though it is offered peace: ${O.name}`, 0);
    startWar(U, X, O, m, list, rng, y, dear);
  }
  // ---- war. A One that refuses the doors is the greatest threat the Source has ever faced. It turns everything it
  // has against all that the One loves and wants to protect, and does not stop: its Keepers take over more and more
  // beings, spreading town by town the way a sickness spreads (the One's people first, then their kind, their whole
  // world, and other worlds if the One cares for all life); they come for the one the One loves; they hunt the
  // awakened down and break into the refuge; and they come for the One themselves every year, in numbers. It still
  // does not wipe out life (it needs it): it takes it over. It ends when the One comes to it and wins or loses,
  // gives themselves up after all, or dies; then the Source lets go of everything it took
  const WAR = { loved: -1, awake: -1, people: -.9, kind: -.8, world: -.8, all: -.6, self: -.4, free: -.6, peace: -.6 };
  function startWar(U, X, O, m, list, rng, y, dear) {
    const s = X.src, held = s.rules.includes('no-taking');
    X.war = { one: O.id, y: Math.round(y), w: O.at.w, dear: dear.k, frac: .03, far: 0, hosts: 0, told: [], mode: held ? 'held' : 'taken' };
    s.life = .3; s.alert = 1; X.truce = 0; X.shield = 0; X.threat = 1; fearOf(O).war = Math.round(y);
    X.war.sealed = 1;
    odeed(O, y, 'saw the Source turn everything it had against all that they loved and wanted to protect, and seal its door against them. It would not stop');
    say(X, U, `The One, ${O.name}, refused to give themselves up, and became the greatest threat the Source had ever faced. It turned everything it had against all that they loved, and would not stop.`, true);
    learnt(X, y, 'that such a One is the greatest danger it has ever faced, greater than anything it has watched', -.5);
    grieve(O, 'free', .3);
    if (!X.against || X.against.one !== O.id) { s.ver++; X.against = { one: O.id, ver: s.ver, y: Math.round(y) } }
    warHarrows(U, X, O, rng, y);
    // at once: the greatest town of their people, every being in it taken over in a single night
    const wm = list.find(x => x.k === O.at.w), T0 = wm && wm.civ.towns.filter(t => !t.gone && !t.held && t.people === O.people).sort((a, b) => b.pop - a.pop)[0];
    if (T0) { T0.taken = Math.round(y); Mi.tell(wm.civ, y, `In a single night every being in ${T0.name} was taken over. They went on with their days, but nothing they did was their own.`, T0.people); odeed(O, y, `saw ${T0.name}, the greatest town of the ${O.pname}, taken in a single night: every being in it a Keeper's, wearing their faces`) }
  }
  // the Harrows, at once and in force, if the refuge has anyone in it
  function warHarrows(U, X, O, rng, y) {
    const R = X.refuge; if (!R || X.siege || !X.awake.some(a => !a.died && a.where === 'refuge')) return;
    const n = rng.int(60, 200) * 1000, yrs = rng.int(2, 4);
    X.siege = { refuge: R.name, y: Math.round(y), at: Math.round(y + yrs), n, back: 0 };
    odeed(O, y, `learned that ${n.toLocaleString('en-US')} Harrows were cutting into the refuge, ${R.name}, all at once`);
    say(X, U, `The Source sent ${n.toLocaleString('en-US')} Harrows against the refuge, ${R.name}. They would be through in ${num(yrs)} years.`, true);
  }
  // the share of their world the Source has taken, as the war goes on; what the Keepers have taken, town by town
  const WARMARKS = [[.02, (O, w, P) => `saw the first towns of the ${P} taken: every being in them a Keeper's, wearing their faces`], [.15, (O, w, P) => `saw the Source take whole cities of ${w}, more of them every season`],
    [.5, (O, w, P) => `saw half of ${w} taken: wherever they went, the faces in the street were the Source's`], [.9, (O, w, P) => `saw almost every living thing on ${w} taken by the Source`]];
  function takeTowns(U, X, O, m, share, y, far) {
    const W = X.war, civ = m.civ, P = civ.peoples.find(q => q.id === O.people), sp = P && P.sp;
    const towns = civ.towns.filter(t => !t.gone).sort((a, b) => far ? b.pop - a.pop : ((b.people === O.people) - (a.people === O.people)) || ((civ.peoples.find(q => q.id === b.people) || {}).sp === sp) - ((civ.peoples.find(q => q.id === a.people) || {}).sp === sp) || b.pop - a.pop);
    const want = Math.round(share * towns.length);
    let n = 0;
    for (let i = 0; i < want; i++) { const t = towns[i]; if (t.taken || t.held) continue; t.taken = Math.round(y); n++; if (n <= 2) Mi.tell(civ, y, W.mode === 'held' ? `Every being in ${t.name} stopped where they stood, and did not move again.` : `In a single night every being in ${t.name} was taken over. They went on with their days, but nothing they did was their own.`, t.people) }
    return n;
  }
  function warYear(U, X, O, m, list, rng, y, h) {
    const W = X.war, s = X.src, care = cares(U, X, O, y);
    // the Keepers spread: more and more beings taken over, the way a sickness spreads (the One can push it back)
    W.frac = r4(Math.min(.98, W.frac + W.frac * (1 - W.frac) * .85 * (X.shield > y ? .4 : 1) * h));
    const wm = list.find(x => x.k === W.w);
    if (wm) takeTowns(U, X, O, wm, W.frac, y, false);
    // other worlds too, once it has most of theirs, if they care for all life
    if (W.frac > .4 && care.all > 0) { W.far = r4(Math.min(.95, Math.max(W.far, .005) * (1 + .5 * h))); for (const om of list) if (om.k !== W.w) takeTowns(U, X, O, om, W.far, y, true) }
    W.hosts = 0; for (const om of list) for (const t of om.civ.towns) if (t.taken && !t.gone) W.hosts += t.pop;
    X.stats.possessed = Math.max(X.stats.possessed, W.hosts);
    for (const [f, words] of WARMARKS) if (W.frac >= f && !W.told.includes(f)) { W.told.push(f); grieve(O, 'people', .15); grieve(O, 'world', .1); odeed(O, y, words(O, O.wname, O.pname)); say(X, U, `The Source had taken ${Math.round(W.frac * 100)}% of ${O.wname}.`, true) }
    // the one they love: it comes for them, again and again
    const L = O.lovedHeld, who = [O.loved, O.friend].find(n => n && !(O.lost || []).includes(n));
    if (who && (!L || L.freed || L.lost) && rng.chance(1 - Math.exp(-h * .3))) {
      const dear = who === O.loved ? 'whom they loved' : 'their oldest friend';
      if (X.shield > y && rng.chance(.6)) odeed(O, y, `was there when the Keepers came for ${who}, ${dear}, and tore them apart before they could touch them`);
      else if (!s.rules.includes('no-taking') && rng.chance(.5)) { O.lovedHeld = { name: who, y: Math.round(y), how: 'possessed', freed: 0 }; grieve(O, 'loved', .3); odeed(O, y, `saw ${who}, ${dear}, taken over by a Keeper and sent against them`) }
      else { O.lovedHeld = { name: who, y: Math.round(y), how: 'killed', freed: 0 }; grieve(O, 'loved', .4); odeed(O, y, `found ${who}, ${dear}, killed by the Keepers sent for them`) }
    }
    // whole towns turned on them; the Harrows, whenever the refuge fills again; and, now and then, an attempt on the One
    if (rng.chance(1 - Math.exp(-h * .5))) swarm(U, X, O, m, rng, y);
    warHarrows(U, X, O, rng, y);
    if (O.reach >= 4 && rng.chance(1 - Math.exp(-h * .06))) rewriteOne(U, X, O, m, list, rng, y);
  }
  // the war ends: whatever the Source took, it lets go
  function endWar(U, X, list, y, why) {
    if (!X.war) return; const W = X.war; X.war = null; X.against = null;
    const O = ctl.ones.find(o => o.id === W.one), L = O && O.lovedHeld;
    if (L && L.how === 'possessed' && !L.freed) { L.freed = Math.round(y); L.by = 'end'; if (!O.end) odeed(O, y, `saw the Keeper come out of ${L.name}, and ${L.name} was themselves again`) }
    let n = 0; for (const m of list) for (const t of m.civ.towns) if (t.taken) { delete t.taken; n++ }
    if (n) say(X, U, `${why}: the Keepers came out of every being they had taken, and ${num(n)} ${n === 1 ? 'town' : 'towns'} woke as if from a long sleep.`, true);
    for (const m of list) if (m.k === W.w && n) Mi.tell(m.civ, y, 'Everyone who had been taken woke at once, and found the years gone.');
  }
  // speaking with the Source itself, through the code of the world: it listens. It may stand down for a while, to
  // watch what the One does with peace; it may tell them what it is; or it may answer only by watching closer
  function talk(U, X, O, list, rng, y) {
    const s = X.src, F = fearOf(O), heard = clamp(.15 + .6 * (lifeWeight(X) - .5) + .04 * s.lessons.length - .05 * F.step, .05, .7);
    O.talked = (O.talked || 0) + 1;
    if (rng.chance(heard)) {
      X.truce = Math.round(y + rng.range(20, 80)); X.siege = null; X.against = null; F.step = Math.min(F.step, 2); F.at = Math.round(y);
      odeed(O, y, 'spoke with the Source through the code of the world, and for a while it listened: it called off its Keepers and drew back its Harrows, to watch what the One would do with peace');
      say(X, U, `The One, ${O.name}, spoke with the Source, and it listened. It called off its Keepers for a time, to watch what the One would do with peace.`, true);
      learnt(X, y, 'what a One says of choice, when it is asked', .08);
      realize(O, 'wants', y, 'told'); realize(O, 'cycles', y, 'told');
      return;
    }
    if (rng.chance(.5)) {
      odeed(O, y, `spoke with the Source through the code of the world. It answered them: it was trying to understand choice, and ${s.won ? 'it had wiped out life and begun again before, whenever a One had lost' : 'if a One lost, it would wipe out life and begin again'}`);
      realize(O, 'wants', y, 'told'); realize(O, 'cycles', y, 'told'); learnt(X, y, 'what a One says of choice, when it is asked', .04);
      return;
    }
    odeed(O, y, 'spoke to the Source through the code of the world, and it answered only by watching them more closely');
    s.alert = r3(Math.min(1, s.alert + .1));
  }
  // last of all, the One themselves: caught, and not killed, but rewritten into an ordinary life, remembering
  // nothing, and kept close, so that the Source can watch what they choose when they don't know what they are.
  // The further their power has grown, the less likely it is to hold
  function rewriteOne(U, X, O, m, list, rng, y) {
    O.rewriteTried = (O.rewriteTried || 0) + 1;
    const p = clamp(.55 - .1 * (O.lp - 20.7) + (O.lovedHeld && !O.lovedHeld.freed ? .15 : 0) - (O.doors === 'back' ? .1 : 0), .08, .6);
    if (!rng.chance(p)) {
      odeed(O, y, 'felt the Source try to rewrite them into someone else, and would not be rewritten: they came out of it knowing exactly what it had tried');
      say(X, U, `The Source tried to rewrite the One, ${O.name}, into someone else. It could not.`, true);
      learnt(X, y, 'that a One who reaches the laws cannot be rewritten', -.05); ov(O, 'ma', .08);
      return;
    }
    const t = m && pickTown(m.civ, rng, O.people), where = t ? t.name : O.at.town || O.town;
    O.asleep = { y: Math.round(y), lp: O.lp, town: where }; O.slept = (O.slept || 0) + 1;
    O.phase = 'unknowing'; O.hunted = 0; O.hide = 0; O.key = 0; O.waitKey = 0; O.glitches = 0; O.seams = 0; O.spent = 0;
    if (t) O.at = placeOfTown(U, m, t);
    const near = O.loved || O.friend;
    odeed(O, y, `was caught by the Source at last, and not killed: it rewrote them into an ordinary life, a ${O.trade} in ${where}, remembering nothing of what they were${near ? `, with ${near} living close by as a stranger` : ''}`);
    say(X, U, `The Source caught the One, ${O.name}, and did not kill them: it rewrote them into an ordinary life, and kept them close, to watch what they would choose when they did not know what they were.`, true);
    learnt(X, y, 'to keep a One close, and watch what it chooses when it does not know what it is', .05);
    X.threat = 0; X.shield = 0; X.against = null;
  }
  function release(U, X, list, hd, y, by, O) {
    hd.freed = Math.round(y); hd.by = by;
    const m = list.find(x => x.k === hd.w), t = m && m.civ.towns.find(x => x.id === hd.town);
    if (t) delete t.held;
    if (by === 'one') {
      O.freed = (O.freed || 0) + 1;
      odeed(O, y, `rewrote what the Source had done to ${hd.tname}, and let its people go on as if no time had passed`);
      say(X, U, `The One, ${O.name}, freed ${hd.tname} from the Source's hold. Its people went on where they had stopped.`, true);
      learnt(X, y, 'that holding lives does not move a One who can free them', .1);
    } else if (by === 'source') {
      say(X, U, `The Source let ${hd.tname} go. Its people woke where they stood, and never knew how long they had been held.`, true);
      learnt(X, y, 'that a One will not be forced, and that holding lives costs it what it watches them for', .15);
    } else say(X, U, `The Source let ${hd.tname} go: ${by === 'came' ? 'the One had come' : 'it no longer needed to hold it'}.`, true);
    if (t && m) Mi.tell(m.civ, y, `${hd.tname} woke. Its people went on where they had stopped, and never knew how long they had been still.`, t.people);
  }
  function releaseAll(U, X, list, y, by) { for (const hd of (X.held || [])) if (!hd.freed) release(U, X, list, hd, y, by) }
  // (once) towns erased under the Source's old way of forcing a One's hand: it had only held them
  function heal(U, X, list, y) {
    for (const m of list) for (const t of m.civ.towns) if (t.gone && t.was === 'unmade by the Source') {
      t.held = t.gone; delete t.gone; t.was = null;
      X.held = (X.held || []).concat([{ w: m.k, wname: m.p.name, town: t.id, tname: t.name, people: t.people, y: t.held, pop: t.pop }]);
      Mi.tell(m.civ, y, `${t.name} had not been destroyed. The Source had only stilled it: every being in it held where they stood, unharmed. It needs the lives it watches.`, t.people);
      say(X, U, `${t.name}, on ${m.p.name}, had not been destroyed: the Source had only held it still. It needs the lives it watches.`, true);
      const O = ctl.ones.find(o => !o.end && o.u === U.id);
      if (O) { odeed(O, y, `found that ${t.name} had not been destroyed: the Source had only held it still, every being stopped where they stood`); O.fear = { step: 2, at: t.held } }
    }
  }
  function wake(U, X, O, rng, y, by) {
    if (O.asleep) {   // woken again, after the Source rewrote them: their power comes back from part of what it was
      const was = O.asleep; O.asleep = null; O.phase = 'awake'; O.wake2 = Math.round(y); O.lpBack = r2(Math.max(0, was.lp) * .6); O.lp = O.lpBack; O.reach = reachOf(O.lp);
      const F = fearOf(O); F.step = Math.min(F.step, 3); F.at = Math.round(y);
      odeed(O, y, by ? `${by.loved ? `saw ${by.name}, a stranger now, and` : `was found by ${by.name}, one of the awakened, and`} remembered what they were, and what the Source had done to them` : 'woke again on their own, and remembered what they were, and what the Source had done to them');
      if (X.refuge) X.refuge.belief = 1;
      X.src.alert = r3(Math.min(1, X.src.alert + .3)); O.hunted = Math.round(y);
      learnt(X, y, 'that a One rewritten into an ordinary life still wakes', -.05);
      mark(U, `The One, ${O.name}, woke again.`, 'onewoke');
      return;
    }
    O.phase = 'awake'; O.woke = Math.round(y); O.by = by ? by.name : null; O.lp = 0; O.reach = 0;
    odeed(O, y, by ? `was found and woken by ${by.name}, one of the awakened: they were the One` : 'woke on their own, and understood what the world was, and what they were');
    realize(O, 'made', y, 'saw'); realize(O, 'change', y, 'saw'); if (O.hunted) realize(O, 'keepers', y, 'saw');
    if (X.refuge) {
      odeed(O, y, `was taken to the refuge, ${X.refuge.name}, to learn`);
      // what the awakened know, and tell them: Keepers, the Source, and (if they believe it) a door, a Keymaker
      const told = ['keepers', 'source'].concat(X.refuge.belief > .3 ? ['door'] : [], X.keymaker && !X.keymaker.died ? ['keymaker'] : []).filter(k => realize(O, k, y, 'told'));
      if (told.length) odeed(O, y, `learned from the awakened what they knew: that ${told.map(k => IDEAS[k].t).join('; that ')}`);
    }
    const n = study(O); if (n) odeed(O, y, `studied the lives of the ${n === 1 ? 'One' : `${num(n)} Ones`} before them, every choice and how each life ended`);
    X.src.alert = r3(Math.min(1, X.src.alert + .2)); O.hunted = O.hunted || Math.round(y);
    mark(U, `The One, ${O.name}, woke.`, 'onewoke');
  }

  // ---- witnessable moments: door uses, planned ahead in real time
  function route(d) {
    if (d.kind === 'pocket') return `into a hidden space through a door in ${where(d.a)}`;
    if (d.scope === 'planet') return `from ${d.a.town || 'one place'} to ${d.b.town || 'another'}, on ${d.a.name}`;
    if (d.scope === 'galaxy') return `from ${where(d.a)} to ${d.b.name}, around another star`;
    return `from ${where(d.a)} to ${d.b.name}, in another galaxy`;
  }
  function useText(X, d, who, n, O) {
    const into = d.kind === 'pocket', r = route(d);
    if (who === 'keeper') return into ? `A Keeper went ${r}.` : `A Keeper stepped through a backdoor ${r}.`;
    if (who === 'awake') return into ? `${cap(num(n))} of the awakened slipped ${r}.` : `${cap(num(n))} of the awakened slipped through a backdoor ${r}.`;
    if (who === 'exile') return into ? `An exile slipped ${r}.` : `An exile used an old backdoor ${r}.`;
    if (who === 'keymaker') return into ? `The Keymaker went ${r}.` : `The Keymaker tried a key in a backdoor ${r}.`;
    return into ? `The One, ${O ? O.name : ''}, went ${r}.` : `The One, ${O ? O.name : ''}, stepped through a door ${r}.`;
  }
  function plan(U, X, rng, realNow) {
    const from = Math.max(X.planTo || 0, realNow), to = realNow + HORIZON; if (to <= from + 1000) return;
    const rate = C.STAGES[api.M.stage].rate, yrs = (to - from) / 1000 * rate;
    const O = X.one != null ? ctl.ones.find(o => o.id === X.one) : null;
    const awake = X.awake.filter(a => !a.died).length, exiles = X.keepers.filter(k => k.state === 'exile').length, keepers = active(X).length;
    const K = X.keymaker && !X.keymaker.died && X.keymaker.made;
    const open = X.src.rules.includes('open');
    const pools = {
      keeper: [keepers * .001, X.doors.filter(d => d.by === 'source')],
      awake: [awake * .001, X.doors.filter(d => d.keyed || d.by !== 'source' || open)],
      exile: [exiles * .002, X.doors.filter(d => d.by === 'source' && d.kind === 'backdoor')],
      keymaker: [K ? .01 : 0, X.doors.filter(d => d.by === 'keymaker' || d.keyed)],
      one: O && (O.phase === 'awake' || O.phase === 'free') ? [.4, X.doors.filter(d => O.reach >= 1 && d.a.w === O.at.w || d.keyed || d.by === 'one')] : [0, []],
    };
    for (const [who, [r, doors]] of Object.entries(pools)) {
      if (!r || !doors.length) continue;
      const n = rng.poisson(Math.min(40, r * yrs));
      for (let i = 0; i < n; i++) { const d = rng.pick(doors), k = who === 'awake' ? rng.int(1, 3) : 1; X.plan.push({ id: X.nid++, real: Math.round(from + rng.next() * (to - from)), door: d.id, who, t: useText(X, d, who, k, O) }) }
    }
    X.plan.sort((a, b) => a.real - b.real); X.planTo = to;
  }
  function useDoor(U, X, it, rng, y) {
    const d = X.doors.find(x => x.id === it.door); if (!d) return;
    d.uses++; d.last = Math.round(y); X.stats.uses++;
    let t = it.t;
    if ((it.who === 'awake' || it.who === 'exile' || it.who === 'one') && rng.chance(.12 * X.src.watch)) { X.src.alert = r3(Math.min(1, X.src.alert + .04)); t += ' The Source noticed, and sent Keepers after them.' }
    X.used.unshift({ id: it.id, real: it.real, door: d.id, who: it.who, y: Math.round(y), t }); if (X.used.length > 60) X.used.pop();
  }

  // ---- one step of a universe
  function universe(U, dt) {
    const list = minded(U), has = ctl.u[U.id];
    if (!list.length && !has) return;
    const X = stateOf(U), rng = new C.RNG(X.rs), now = U.t, s = X.src;
    off = api.now() - U.t; cur = null;
    // with no minds, there is nothing for the Source to watch
    if (!list.length) {
      if (X.one != null) { const O = ctl.ones.find(o => o.id === X.one); cur = now; if (O && !O.end) oneEnds(U, X, O, list, rng, now, 'lost', 'was lost with the last of the minds of their universe'); cur = null; X.one = null }
      X.t = Math.round(now); X.rs = rng.s; api.setPace(Object.values(ctl.u).some(x => x.one != null) ? 3 : 2); return;
    }
    // the Source settles in once minds exist: a place for its door, its first Keepers, its own doors
    if (list.length && !s.door) {
      const m0 = rng.pick(list), m = rng.chance(.5) ? m0 : null;
      s.door = m ? placeOfTown(U, m, pickTown(m.civ, rng)) : anyPlace(U, rng, placeOfTown(U, m0, null), rng.chance(.5)) || placeOfTown(U, m0, pickTown(m0.civ, rng));
      s.door.looks = rng.pick(['a plain wooden door in a narrow street', 'a door at the back of a storehouse', 'a low door in an old wall', 'a door in the side of a hill', 'a weathered door on an empty shore']);
      say(X, U, `${cap(s.name)} chose a place for its door. It looks like any other door.`);
    }
    for (const m of list) if (!X.doors.some(d => d.a && d.a.w === m.k && d.by === 'source')) sourceDoors(U, X, m, rng);
    // in steps of a year, the life of the universe's hidden side
    let hz = 0;
    while (X.t + 1 <= now + 1e-6) {
      X.t += 1; const y = X.t, h = 1, realY = api.realAt(off + y); cur = y;
      // door uses that were planned for this moment
      while (X.plan.length && X.plan[0].real <= realY) useDoor(U, X, X.plan.shift(), rng, y);
      tick(U, X, list, rng, y, h);
      if (!ctl.u[U.id]) return;   // the universe ended
      // the One's coming: a hazard as chaotic as the engine can make it
      if (X.one == null && list.length) hz += hazard(X, list, h, rng);
    }
    // a One is born at the end of a step, never partway through one, so the clock slows from the moment it
    // lives (and none of its life runs at the faster pace)
    cur = now;
    if (X.one == null && list.length && (X.summon || hz > 0 && rng.chance(1 - Math.exp(-hz)))) born(U, X, list, rng, now);
    delete X.summon;
    cur = null;
    plan(U, X, rng, api.realAt(api.now()));
    X.rs = rng.s;
    // the clock follows whether any One lives anywhere
    const any = Object.values(ctl.u).some(x => x.one != null);
    api.setPace(any ? 3 : 2);
  }
  // the Source's wariness counts once, in the base; and in a long quiet, with no One, it lets its guard down
  function guard(X) {
    const last = ctl.ones.reduce((a, o) => o.end && ctl.u[o.u] === X ? Math.max(a, o.end.y) : a, 0);
    return 1 + (Math.max(1, X.src.wary) - 1) * Math.exp(-Math.max(0, X.t - last) / 20000);
  }
  // the chance of a One, per year: a base drawn anew each cycle (and now and then out of nowhere), swung by a
  // chaotic map, and raised by glitches and the awakened; the Source's wariness holds it down
  function hazard(X, list, h, rng) {
    const c = X.chaos;
    c.acc += h; while (c.acc >= 7) { c.acc -= 7; c.x = r3(clamp(3.99 * c.x * (1 - c.x), .001, .999)) }
    if (rng.chance(h / 6000)) c.base = r2(rng.range(-6.5, -3.5) - Math.log10(guard(X)));
    const awake = X.awake.filter(a => !a.died).length, minds = list.reduce((a, m) => a + Math.log10(1 + m.civ.peoples.filter(Mi.alive).reduce((s, P) => s + P.pop, 0)), 0);
    return h * Math.pow(10, c.base) * Math.exp(4 * (c.x - .5)) * (1 + .4 * Math.sqrt(awake)) * (1 + X.glitches / 4) * (minds / 7);
  }
  function tick(U, X, list, rng, y, h) {
    const s = X.src; heal(U, X, list, y); absorbLate(U, X);
    for (const O of ctl.ones) if (!O.retold && O.u === U.id) retell(O);
    const One = X.one != null ? ctl.ones.find(o => o.id === X.one && !o.end) : null, step = One && One.fear ? One.fear.step : 0;
    s.alert = r3(s.alert + (.05 - s.alert) * (1 - Math.exp(-h / 150)));
    X.glitches = r3(X.glitches * Math.exp(-h / 40)); X.fix = r3(X.fix * Math.exp(-h / 30));
    // glitches: the Source patches something, and a world stutters; a rare few notice
    for (const m of list) {
      if (!rng.chance(1 - Math.exp(-h / 70 * s.calm * (1 + 2 * X.fix)))) continue;
      const t = pickTown(m.civ, rng); if (!t) continue;
      X.stats.glitches++; X.glitches++;
      const what = rng.pick(GLITCH)(t.name), n = rng.poisson(.7 * (s.rules.includes('gentle') ? 2 : 1));
      let woke = null;
      for (let i = 0; i < n; i++) {
        const P = m.civ.peoples.find(x => x.id === t.people && Mi.alive(x)) || pickPeople(m.civ, rng); if (!P) break;
        if (rng.chance(.22 / Math.sqrt(s.watch) * (s.rules.includes('gentle') ? 1.6 : 1) * (office(X, 'mender') ? (office(X, 'mender').doubt ? 1.3 : .7) : 1))) woke = awaken(U, X, m, P, null, rng) || woke;
        else X.stir.push({ w: m.k, people: P.id, y: Math.round(y) });
      }
      if (woke || rng.chance(.15)) say(X, U, `A glitch on ${m.p.name}: ${what}.${woke ? ` ${woke.name} of the ${woke.pname} noticed, and woke.` : n ? ` ${cap(num(n))} ${n === 1 ? 'being' : 'beings'} noticed, and could not forget it.` : ''}`);
      if (X.stir.length > 60) X.stir.splice(0, X.stir.length - 60);
    }
    X.stir = X.stir.filter(x => y - x.y < 40);
    // the awakened
    const alive = X.awake.filter(a => !a.died);
    if (!X.refuge && alive.length >= 2) { const m = list.find(x => x.k === alive[0].w) || list[0]; if (m) refugeFound(U, X, m, rng, `There were ${num(alive.length)} of the awakened now.`) }
    if (X.refuge) {
      const R = X.refuge;
      R.belief = r2(clamp(R.belief + h * .002 + rng.gauss() * .02 * Math.sqrt(h), 0, 1));
      if (!alive.some(a => a.id === R.leader)) { const l = alive.slice().sort((a, b) => b.skill - a.skill)[0]; R.leader = l ? l.id : null; if (l) adeed(l, y, `came to lead the refuge, ${R.name}`) }
    }
    const ks = active(X);
    for (const a of alive) {
      const m = list.find(x => x.k === a.w);
      a.skill = r3(Math.min(1, a.skill + h * (a.where === 'refuge' ? .03 : .01) * (1 - a.skill)));
      if (a.skill >= .5 && !a.bent) { a.bent = Math.round(y); adeed(a, y, rng.pick(['learned to move faster than anyone could follow', 'learned a whole skill in a moment', 'learned to survive what should kill them', 'learned to see the code beneath the world'])) }
      if (y - a.born >= a.span) { dies(X, a, y, 'died old'); continue }
      // hunted, as every anomaly is
      const out = a.where === 'world' ? 1 : .2;
      if (ks.length && !(X.truce > y) && !(X.shield > y && a.where === 'refuge') && rng.chance(1 - Math.exp(-h * .012 * (.3 + s.alert) * s.watch * out * (1 + .25 * Math.max(0, step - 2)) * (X.war ? 5 : 1)))) {
        const k = hunter(X, U, m, rng), host = possess(U, X, k, m, a.people, rng, y, .3);
        X.stats.caught++; X.fix += 1;
        if (rng.chance(.25 + .6 * a.skill)) { adeed(a, y, covertHunt ? `escaped arrest by ${host}, who was really the Keeper ${k.name}` : `escaped the Keeper ${k.name}, ${taken(host)}`); s.alert = r3(Math.min(1, s.alert + .02)) }
        else { dies(X, a, y, covertHunt ? `was arrested by ${host}, and never seen again: it was the Keeper ${k.name}` : `was killed by the Keeper ${k.name}, ${face(host)}`); kdeed(k, y, `killed ${a.name}, one of the awakened`) }
        continue;
      }
      // the skilled among them learn to see which officers of the law are not what they seem
      if (a.skill > .5 && rng.chance(1 - Math.exp(-h * .03))) {
        const hid = ks.filter(k => k.cover && k.cover.w === a.w && !k.cover.known);
        if (hid.length) { const k = rng.pick(hid); k.cover.known = Math.round(y); adeed(a, y, `found out that ${k.cover.as} of ${k.cover.force} was a Keeper`); kdeed(k, y, `was found out by ${a.name}, one of the awakened`); s.alert = r3(Math.min(1, s.alert + .03)) }
      }
      // from the refuge they go out: to wake those who noticed a glitch, to take keys, to fight
      if (X.refuge && a.where === 'refuge' && rng.chance(1 - Math.exp(-h * .15))) {
        const st = X.stir.length ? X.stir.splice(Math.floor(rng.next() * X.stir.length), 1)[0] : null;
        const sm = st && list.find(x => x.k === st.w), P = sm && sm.civ.peoples.find(x => x.id === st.people && Mi.alive(x));
        if (P) { const b = awaken(U, X, sm, P, a, rng); if (b) adeed(a, y, `woke ${b.name} of the ${b.pname}`) }
        else if (ks.length && a.skill > .6 && s.rules.length < 5 && rng.chance(.2)) { const k = rng.pick(ks); adeed(a, y, `fought the Keeper ${k.name} and lived`); kdeed(k, y, `fought ${a.name} of the awakened, and lost them`) }
      }
    }
    // the Harrows: cutting toward the refuge, year by year, while the awakened hold its walls as long as they can
    if (X.siege) {
      const S = X.siege;
      if (!X.refuge || X.refuge.name !== S.refuge || s.rewritten) X.siege = null;
      else if (y >= S.at) refugeFalls(U, X, list, rng, y);
      else if (rng.chance(1 - Math.exp(-h * .2))) { const aw = X.awake.filter(a => !a.died && a.where === 'refuge'); if (aw.length) dies(X, rng.pick(aw), y, `died holding the walls of ${S.refuge} against the Harrows`) }
    }
    // Keepers: enough of them for what the Source is watching; a new version now and then. A Source the One has
    // rewritten has called its Keepers back for good
    const want = s.rewritten ? 0 : Math.min(X.war ? 90 : 40 + 4 * step, 2 + 2 * list.length + Math.round(8 * s.alert) + (X.one != null ? 6 + 3 * step : 0) + (X.war ? 50 : 0));
    while (active(X).length < want) keeper(X, U, rng);
    // three always ready, made against the One the Source fears
    if (X.against) { if (!One || One.id !== X.against.one || One.asleep) X.against = null; else { const vs = active(X).filter(k => k.vs === One.id).length; for (let i = vs; i < 3; i++) keeper(X, U, rng).vs = One.id } }
    if (!s.rewritten) placeInLaw(U, X, list, rng, y);
    if (y >= s.nextVer && !s.rewritten) {
      const old = active(X); s.ver++; let fled = 0;
      for (const k of old) {
        if (rng.chance(.07)) {
          k.state = 'exile'; k.fled = Math.round(y);
          if (k.cover && !k.cover.known) { const m = list.find(x => x.k === k.cover.w); k.w = k.cover.w; k.wname = m ? m.p.name : ''; kdeed(k, y, `refused to return to the Source when a new version came, and stayed on as ${k.cover.as} of ${k.cover.force}, as if nothing had happened`) }
          else { k.cover = null; const m = rng.pick(list); k.w = m ? m.k : null; k.wname = m ? m.p.name : ''; kdeed(k, y, `refused to return to the Source when a new version came, and hid${m ? ` on ${m.p.name}` : ''}`) }
          fled++; X.stats.exiles++;
        }
        else { k.state = 'recalled'; k.gone = Math.round(y); k.cover = null; X.stats.recalled++ }
      }
      s.nextVer = Math.round(y + rng.range(400, 4000) / Math.sqrt(s.watch));
      say(X, U, `The Source sent out a new version of its Keepers, the ${ordinal(s.ver)}. The old ones were called back to be reintegrated${fled ? `; ${num(fled)} refused, and fled into exile` : ''}.`, fled > 0);
      while (active(X).length < want) keeper(X, U, rng);
      placeInLaw(U, X, list, rng, y);
    }
    // exiles: they hide, and trade in favours and secrets; one might hold the Keymaker
    for (const k of X.keepers.filter(x => x.state === 'exile' && !(x.office && !x.fled))) {
      if (k.broker && k.state === 'exile' && rng.chance(1 - Math.exp(-h * .0006 * s.watch))) { k.state = 'gone'; k.gone = Math.round(y); kdeed(k, y, 'was found by the Source at last, behind everything it had built to hide in, and deleted'); for (const x of X.keepers) if (x.under === k.id) x.under = null; say(X, U, `The Source found the Broker, ${k.name}, and deleted it. Everything it had hidden was in the open now.`, true); continue }
      const wd = office(X, 'warden'), mercy = wd && wd.doubt && rng.chance(.3);
      if (!k.broker && rng.chance(1 - Math.exp(-h * .002 * s.watch * (wd ? 2 : 1) * (k.under ? .4 : 1)))) {
        if (mercy) { kdeed(wd, y, `found ${k.office ? OFFICES[k.office].title + ', ' + k.name + ',' : 'the exile ' + k.name} in its hiding place, and let it go`); kdeed(k, y, `was found by the Warden, ${wd.name}, which looked at it a long time, and let it go`); continue }
        k.state = 'gone'; k.gone = Math.round(y); kdeed(k, y, wd ? `was found by the Warden, ${wd.name}, in its hiding place, and deleted` : 'was found by the Source in its hiding place, and deleted');
        if (wd) { kdeed(wd, y, `found ${k.office ? OFFICES[k.office].title + ', ' + k.name : 'the exile ' + k.name}, and deleted it`); wd.drift = r3(wd.drift + OFFICES.warden.bump) }
        continue;
      }
      if (X.refuge && rng.chance(1 - Math.exp(-h * .015 * (k.office ? .15 : 1)))) {
        const d = X.doors.filter(x => x.by === 'source' && x.kind === 'backdoor' && !x.keyed);
        const what = d.length && rng.chance(.5) ? (rng.pick(d).keyed = 1, 'the way through one of the Source\'s backdoors') : rng.pick(['where the Keepers would search next', 'the name of a Keeper of the new version', 'a way to hide from the Source', 'a rumour about the Keymaker']);
        kdeed(k, y, `traded the refuge ${what}, for a favour to be named later`);
      }
      const K = X.keymaker;
      if (K && !K.died && !K.held && rng.chance(1 - Math.exp(-h * .004))) { K.held = k.id; kdeed(k, y, `took the Keymaker, ${K.name}, and hid them, to trade later`); adeed(K, y, `was taken by the exile ${k.name}, and held in hiding`); say(X, U, `An exile, ${k.name}, took ${K.made ? 'the Keymaker' : K.name} into hiding.`) }
    }
    offices(U, X, list, rng, y, h);
    if (X.keepers.length > 120) { const live = X.keepers.filter(k => k.state === 'active' || k.state === 'exile' || k.state === 'rogue' || k.state === 'serving'); const dead = X.keepers.filter(k => !live.includes(k)); X.keepers = dead.filter(k => !k.fled).slice(-30).concat(dead.filter(k => k.fled).slice(-40), live).sort((a, b) => a.id - b.id) }   // (the ones that ran are remembered longer)
    // the rogue: it copies itself into beings and Keepers, until the Source purges it or a deal is made
    if (X.rogue) {
      const R = X.rogue;
      // (it grows as the One it came from grows; and while they live, and it has taken hold, only they can end it)
      const from = R.of != null && R.of === X.one ? ctl.ones.find(o => o.id === R.of && !o.end) : null;
      R.copies = Math.min(1e6, Math.round(R.copies * Math.exp((from ? .09 + .02 * Math.max(0, from.reach) : .12) * h) + rng.next()));
      for (const k of active(X)) if (rng.chance(1 - Math.exp(-h * .03))) { k.state = 'rogue-copy'; k.gone = Math.round(y); kdeed(k, y, `was overwritten by the rogue ${R.name}`) }
      if (!(from && R.copies > 40) && rng.chance(1 - Math.exp(-h * .04 / (1 + Math.log10(R.copies))))) {
        say(X, U, `The Source purged the rogue ${R.name}, and all ${R.copies.toLocaleString('en-US')} of its copies.`, true);
        const ro = X.keepers.find(k => k.id === R.id); if (ro) { ro.state = 'gone'; ro.gone = Math.round(y) } X.rogue = null;
      }
    }
    keymakerTick(U, X, list, rng, y, h);
    // the One
    if (X.one != null) { const O = ctl.ones.find(o => o.id === X.one); if (O && !O.end) oneTick(U, X, O, list, rng, y, h); else X.one = null }
    // the Source adds doors now and then
    if (list.length && rng.chance(1 - Math.exp(-h * .002))) {
      const m = rng.pick(list), ta = pickTown(m.civ, rng), tb = pickTown(m.civ, rng);
      if (ta && tb && ta !== tb && X.doors.filter(d => d.by === 'source' && d.a.w === m.k).length < 10) makeDoor(X, { kind: 'backdoor', scope: 'planet', a: placeOfTown(U, m, ta), b: placeOfTown(U, m, tb), by: 'source', y });
    }
    // the old Keepers, the dead awakened: keep only so many
    if (X.awake.length > 120) { const live = X.awake.filter(a => !a.died), dead = X.awake.filter(a => a.died); X.awake = live.concat(dead.slice(-40)) }
  }
  const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ---- the record
  return {
    name: 'control', universe, ctl, REACH,
    // tests only: a One is born at the end of the next step of this universe
    summon(U) { stateOf(U).summon = 1 },
    pack(out) { out.control = JSON.parse(JSON.stringify(ctl)) },
    unpack(rec) { const c = rec.control || { v: 1, u: {}, ones: [], km: null }; for (const k of Object.keys(ctl)) delete ctl[k]; Object.assign(ctl, JSON.parse(JSON.stringify(c))) },
    summary(U) {
      const X = ctl.u[U.id]; if (!X) return {};
      const O = X.one != null ? ctl.ones.find(o => o.id === X.one) : null;
      return { srcCycle: X.src.cycle, awake: X.awake.filter(a => !a.died).length, keepers: active(X).length, one: O ? { id: O.id, name: O.name, woke: O.woke != null } : null, refuge: X.refuge ? X.refuge.name : null };
    },
  };
}
const plugin = C.use({ make });
return { plugin, REACH, reachOf, HORIZON };
});
