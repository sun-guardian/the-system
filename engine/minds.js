/* The System, reimagined: minds.
   Created by Ryan Yorke.

   When a species becomes able to think about its own thoughts, its members begin to live as peoples:
   bands at first, then villages, towns and cities placed on their world's own geography. A people grows
   as far as its land can feed it, splits, and spreads (over the sea, once it has boats). It discovers
   things one after another, from stone tools and fire to writing, metal, science, engines and the ships
   that cross between worlds; its discoveries spread to the peoples it meets. Each people has six values
   (cooperative, traditional, curious, devout, warlike, caring), which drift with what it lives through.
   Prophets found faiths, with a god drawn from their people's experience and tenets drawn from the
   prophet's own values; faiths spread, pull their followers' values and split into sects. Towns build
   schools, houses of healing, granaries, councils, temples, armies, halls of song, and (where a town governs
   itself) a watch, magistrates, police. Peoples trade,
   quarrel and go to war; famine and plague strike them; several thinking species may share a world.

   Some notables do heroic deeds; a few become legends, in their lifetime or long after, and their people go on
   remembering them (towns, statues, songs, saints, namesakes, tales that grow in the telling).
   Everyone is followed as peoples and families, except the notable: leaders, founders, prophets,
   inventors, explorers, healers, warriors and traders, who have names, life stories and minds of their
   own. A mind holds its owner's values and a small web of weights that turns what it sees (threat,
   hunger, wealth, crowding, faith, curiosity, its people's mood, its own losses) into a leaning for each
   choice it can make: war, peace, trade, exploring, building or teaching. It learns from how its choices
   turn out, its values move with what it lives through, and its heirs inherit it, a little changed.

   Civilisations change their worlds: hunting and farming wipe out great beasts, and the smoke of engines
   warms the air. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./planet.js'));
  else root.Minds = factory(root.Cosmos, root.Planet);
})(typeof self !== 'undefined' ? self : this, function (C, P) {
'use strict';
const clamp = C.clamp, r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
const DY = 5;   // a civilisation moves in steps of five years
const hooks = {};   // culture.js plugs in here: a people's ways, its harvest and its ships

// ---------------------------------------------------------------- values
const VALS = ['co', 'tr', 'cu', 'pi', 'ma', 'ca'];
const VAL = { co: ['cooperative', 'competitive'], tr: ['traditional', 'restless for change'], cu: ['curious', 'incurious'], pi: ['devout', 'worldly'], ma: ['warlike', 'peaceable'], ca: ['caring', 'hard-hearted'] };
const TENET = { co: ['share what you have', 'trust only your own'], tr: ['keep the old ways', 'every age must remake itself'], cu: ['seek what lies beyond', 'ask nothing of the world'], pi: ['pray at every dawn', 'the gods help those who help themselves'], ma: ['strength is holy', 'never raise a hand'], ca: ['heal the sick and feed the hungry', 'the weak must find their own way'] };
const RITES = ['fasting at the turn of the year', 'songs at dusk', 'fires on the hills', 'journeys to the sea', 'silent watches under the stars', 'offerings of bread', 'dances at harvest', 'the washing of the dead'];
const vi = k => VALS.indexOf(k);
function valueWords(v, n) { return VALS.map((k, i) => [k, v[i]]).filter(([, x]) => Math.abs(x) > .25).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, n || 2).map(([k, x]) => VAL[k][x > 0 ? 0 : 1]) }

// ---------------------------------------------------------------- knowledge
// yrs: how long, on average, a world of ten million thinking beings takes to find it, once some people
// there knows what it needs (a bigger world finds things sooner; the chance falls to each people by its
// size and curiosity).
// A people of the sea has no fire: it finds the same things by its own road (alt), and more slowly where
// fire would have been needed (the steps without sea: 1)
const KNOW = [
  { k: 'language', name: 'speech', yrs: 0, needs: [], sea: 1 },
  { k: 'tools', name: 'stone tools', yrs: 1500, needs: ['language'], sea: 1 },
  { k: 'art', name: 'art and music', yrs: 2500, needs: ['language'], sea: 1 },
  { k: 'fire', name: 'fire', alt: 'the heat of deep vents', yrs: 2500, needs: ['tools'] },
  { k: 'boats', name: 'boats', alt: 'riding the great currents', yrs: 3500, needs: ['tools'] },
  { k: 'farming', name: 'farming', yrs: 5000, needs: ['tools'], sea: 1 },
  { k: 'building', name: 'building in stone', yrs: 3000, needs: ['farming'], sea: 1 },
  { k: 'writing', name: 'writing', yrs: 4000, needs: ['farming', 'art'], sea: 1 },
  { k: 'metal', name: 'metalworking', alt: 'metal from the vents', yrs: 3000, needs: ['fire', 'farming'] },
  { k: 'wheel', name: 'the wheel and roads', alt: 'roads along the seabed', yrs: 2500, needs: ['building'] },
  { k: 'numbers', name: 'numbers and the stars', yrs: 2500, needs: ['writing'], sea: 1 },
  { k: 'healing', name: 'medicine', yrs: 3000, needs: ['writing'], sea: 1 },
  { k: 'sails', name: 'ocean sailing', alt: 'crossing the open ocean', yrs: 2500, needs: ['boats', 'numbers'] },
  { k: 'printing', name: 'printing', alt: 'pressing words into metal', yrs: 2500, needs: ['writing', 'metal'] },
  { k: 'science', name: 'science', yrs: 1600, needs: ['printing', 'numbers'] },
  { k: 'engines', name: 'engines', yrs: 1000, needs: ['science', 'metal'] },
  { k: 'power', name: 'electric power', yrs: 600, needs: ['engines'] },
  { k: 'flight', name: 'flight', alt: 'craft that leave the water', yrs: 500, needs: ['engines'] },
  { k: 'computing', name: 'thinking machines', yrs: 500, needs: ['power'] },
  { k: 'space', name: 'spaceflight', yrs: 500, needs: ['flight', 'computing'] },
  { k: 'worlds', name: 'ships between worlds', yrs: 900, needs: ['space'] },
  { k: 'stars', name: 'ships to the stars', yrs: 4000, needs: ['worlds'] },
];
const KN = Object.fromEntries(KNOW.map((x, i) => [x.k, Object.assign({ i }, x)]));
const kname = (K0, P0) => P0 && P0.sea && K0.alt ? K0.alt : K0.name;
// what a people knows, as an age: the last of these it has reached
const AGES = [['language', 'speech'], ['farming', 'farming'], ['metal', 'metal'], ['printing', 'books'], ['engines', 'engines'], ['computing', 'thinking machines'], ['space', 'spaceflight']];
function ageOf(P) { let a = 'speech'; for (const [k, w] of AGES) if (P.know.includes(k)) a = w; return a }
// how many beings a square kilometre feeds, by what a people knows
function density(P) { const k = P.know; return k.includes('computing') ? 150 : k.includes('power') ? 110 : k.includes('engines') ? 60 : k.includes('printing') || k.includes('sails') ? 18 : k.includes('metal') ? 9 : k.includes('farming') ? 4 : .04 }

// ---------------------------------------------------------------- institutions, in towns
const INST = {
  school: { v: 'cu', know: 'writing', names: ['a school', 'an academy', 'a great university'], eff: 'learning' },
  heal: { v: 'ca', know: 'healing', names: ["a healer's house", 'a house of healing', 'a great hospital'], eff: 'healing' },
  store: { v: 'tr', know: 'farming', names: ['a granary', 'storehouses', 'great granaries'], eff: 'stores against famine' },
  council: { v: 'co', know: 'writing', names: ['a council of elders', 'an assembly', 'a great assembly'], eff: 'counsel' },
  temple: { v: 'pi', know: 'building', names: ['a shrine', 'a temple', 'a great temple'], eff: 'faith' },
  guard: { v: 'ma', know: 'metal', names: ['a war band', 'a garrison', 'a standing army'], eff: 'defence' },
  // law: only where a town governs itself (has a council of its own)
  law: { v: 'tr', know: 'writing', needs: 'council', names: ['a town watch', 'magistrates and a watch', 'a police force'], eff: 'law and order' },
  art: { v: 'cu', know: 'art', names: ['storytellers', 'a theatre', 'a great hall of songs'], eff: 'culture' },
};
const townWord = pop => pop < 400 ? 'camp' : pop < 5000 ? 'village' : pop < 60000 ? 'town' : pop < 1e6 ? 'city' : 'great city';

// ---------------------------------------------------------------- minds
// what a mind sees (inputs) and the choices it weighs (outputs)
const SEES = ['ever', 'threat', 'hunger', 'wealth', 'crowding', 'faith', 'curiosity', 'mood', 'loss', 'at war'];
const CHOICES = ['war', 'peace', 'trade', 'explore', 'build', 'teach'];
const NW = SEES.length * CHOICES.length;
function newMind(rng, vals, parent) {
  const w = new Array(NW);
  for (let i = 0; i < NW; i++) w[i] = r2(parent ? parent.w[i] + rng.gauss() * .12 : rng.gauss() * .35);
  // a mind leans the way its values lean, from the start
  if (!parent) { const add = (c, s, x) => { w[CHOICES.indexOf(c) * SEES.length + SEES.indexOf(s)] = r2(w[CHOICES.indexOf(c) * SEES.length + SEES.indexOf(s)] + x) }; add('war', 'ever', vals[vi('ma')] * .8); add('peace', 'ever', -vals[vi('ma')] * .6); add('trade', 'ever', vals[vi('co')] * .6); add('explore', 'ever', vals[vi('cu')] * .6); add('teach', 'ever', vals[vi('pi')] * .5); add('build', 'ever', vals[vi('tr')] * .4) }
  return { v: vals.map(r2), w, xp: 0 };
}
function weigh(mind, x) { return CHOICES.map((c, j) => { let s = 0; for (let i = 0; i < x.length; i++) s += mind.w[j * SEES.length + i] * x[i]; return s }) }
// learning: the weights behind a choice move toward what was seen when it turned out well, and away when badly
function learn(mind, choice, x, reward) { const j = CHOICES.indexOf(choice); for (let i = 0; i < x.length; i++) mind.w[j * SEES.length + i] = r2(clamp(mind.w[j * SEES.length + i] + .08 * reward * x[i], -3, 3)); mind.xp++ }

// ---------------------------------------------------------------- the engine of a world's minds
const ROLE = { leader: 'leader', founder: 'founder', prophet: 'prophet', inventor: 'inventor', explorer: 'explorer', healer: 'healer', warrior: 'warrior', trader: 'trader', sage: 'sage', artist: 'artist', player: 'player', scholar: 'scholar' };
function titleOf(P, civ) { const k = P.know; const town = civ.towns.find(t => t.people === P.id && !t.gone && t.inst && t.inst.council); return town && k.includes('writing') ? 'first of the assembly' : k.includes('metal') ? 'ruler' : k.includes('farming') ? 'chief' : 'elder' }

// ctx: { rng, now(), say(text, big), slog(text), first(key, text, kind, toM), U, G, S, p, W, life (world list),
//        regions, regionWord, species(id), speciesWord(s) }
function begin(ctx, s) {
  const { W, rng, p } = ctx;
  const civ = W.civ || (W.civ = { v: 1, nid: 1, t: Math.round(ctx.now()), t0: Math.round(ctx.now()), peoples: [], towns: [], faiths: [], beings: [], lives: [], wars: [], outposts: [], firsts: {}, warmed: 0, met: [], chron: [] });
  // the species' first peoples: one in each of up to three of the lands it lives in
  const lands = s.regs.map(id => W.regions.find(r => r.id === id)).filter(Boolean).sort((a, b) => b.area - a.area).slice(0, 3);
  const area = areaKm2(p);
  for (const r of lands) {
    const P0 = people(ctx, s, r, Math.round(Math.max(800, r.area * area * .02 * (.4 + rng.next() * .4))), null);
    town(ctx, P0, r, true);
  }
  return civ;
}
const areaKm2 = p => 4 * Math.PI * Math.pow(P.radiusOf(p) * P.EARTH_KM, 2);
function newName(ctx, taken) { let n; do n = C.properName(ctx.rng); while (taken.has(n)); taken.add(n); return n }
function names(civ, W) { return new Set(civ.peoples.map(x => x.name).concat(civ.towns.map(x => x.name), civ.faiths.map(x => x.name), W.regions.map(r => r.name), W.sp.map(s => s.name))) }
function people(ctx, s, r, pop, parent) {
  const { W, rng } = ctx, civ = W.civ, base = parent ? parent.cult : null;
  const cult = VALS.map((k, i) => r2(clamp(base ? base[i] + rng.gauss() * .15 : rng.gauss() * .35 + (k === 'co' ? (s.social - .5) * .8 : k === 'ma' ? (s.kind === 'hunter' ? .3 : s.kind === 'grazer' ? -.2 : 0) : 0), -1, 1)));
  const P0 = { id: civ.nid++, name: newName(ctx, names(civ, W)), sp: s.id, born: Math.round(ctx.now()), regs: [r.id], pop, start: pop, crowd: 0, cult, know: parent ? parent.know.slice() : ['language'], faith: parent ? parent.faith : null, leader: null, hue: Math.round(rng.next() * 360), mood: 0, exp: { war: 0, famine: 0, plague: 0, wonder: 0, loss: 0 }, from: parent ? parent.id : null, sea: s.hab === 'sea' ? 1 : 0 };
  civ.peoples.push(P0);
  P0.leader = being(ctx, P0, 'leader', Math.round(ctx.now() - 20 - rng.next() * 20), null).id;
  return P0;
}
// a notable being: born into a people, with a mind of its own (from a parent's, a little changed, if it has one)
function being(ctx, P0, role, born, parent) {
  const { W, rng } = ctx, civ = W.civ, sp = ctx.species(P0.sp);
  const vals = VALS.map((k, i) => clamp((parent ? parent.mind.v[i] * .5 + P0.cult[i] * .5 : P0.cult[i]) + rng.gauss() * .3, -1, 1));
  const span = Math.round((38 + 30 * clamp(sp ? sp.size / 3 : .6, .3, 1.2)) * (P0.know.includes('healing') ? 1.12 : 1) * (P0.know.includes('computing') ? 1.12 : 1) * (civ.fx && civ.fx.span && P0.know.includes('healing') ? civ.fx.span : 1) * (.85 + rng.next() * .3));
  const b = { id: civ.nid++, name: newName(ctx, new Set(civ.beings.map(x => x.name).concat(civ.lives.map(x => x.name)))), people: P0.id, pname: P0.name, role, born, span, par: parent ? parent.id : null, mind: newMind(rng, vals, parent && parent.mind), deeds: [], fame: role === 'leader' ? 1 : 0 };
  const home = civ.towns.filter(t => t.people === P0.id && !t.gone).sort((a, c) => c.pop - a.pop)[0];
  b.deeds.push({ y: born, t: `was born${home ? ` in ${home.name}` : ''}, one of the ${P0.name}` }); b.home = home ? home.id : null;
  civ.beings.push(b);
  return b;
}
// a deed in a notable's life; heroic deeds (for others, at a cost) count for more toward becoming a legend
function deed(ctx, b, t, fame, hero) {
  const last = b.deeds[b.deeds.length - 1];
  if (last && last.t === t) { last.n = (last.n || 1) + 1; last.to = Math.round(ctx.now()) }
  else { const d = { y: Math.round(ctx.now()), t }; if (fame >= 2) d.f = fame; if (hero) d.h = 1; b.deeds.push(d); if (b.deeds.length > 14) b.deeds.splice(1 + b.deeds.slice(1).findIndex(x => !x.h && !(x.f >= 3)) || 1, 1) }
  b.fame = (b.fame || 0) + (fame || 1);
  if (hero) b.hero = (b.hero || 0) + 1;
  legendary(ctx, b);
}

// ---------------------------------------------------------------- legends
// A legend is someone whose deeds rise far above the rest: a great leader, prophet or explorer, or a hero who
// did something for others at a cost to themselves. What counts is great deeds (not the round of ordinary
// ones, however long a life), heroic deeds most of all, and what their people make of them after. Legends are
// few (no more than one in a world a century), are told in the world's own story and its universe's, and their
// stories go on after their death: towns named after them, songs and epics, saints, namesakes, and tales that
// grow in the telling (which can make a legend, long after, of someone who was not one in life)
const LEGEND = 10;
const worthOf = b => (b.deeds || []).reduce((a, d) => a + (d.f >= 2 ? d.f : 0) + (d.h ? 2 : 0), 0) + Math.min(3, (b.after || []).filter(a => !/was named after them/.test(a.t)).length);
function bestDeed(b) {
  const ds = (b.deeds || []).slice(1).filter(d => !/^(was born|died|fell|lived to see|became a legend)/.test(d.t));
  const d = ds.sort((a, c) => (c.h ? 10 : 0) + (c.f || 0) - (a.h ? 10 : 0) - (a.f || 0))[0];
  if (!d) return null;
  const t = d.t.length > 150 ? d.t.slice(0, d.t.lastIndexOf(',', 150) > 40 ? d.t.lastIndexOf(',', 150) : 150) : d.t;
  return t;
}
function legendary(ctx, b) {
  if (b.legend || worthOf(b) < LEGEND || b.how === 'when the cycle ended') return;
  const civ = ctx.W.civ, now = Math.round(ctx.now());
  if (civ.lastLegend && now - civ.lastLegend < 100) return;
  civ.lastLegend = now;
  b.legend = { y: now, after: b.died ? 1 : 0 };
  const best = bestDeed(b), P0 = peopleOf(civ, b.people);
  if (!b.died) { b.deeds.push({ y: now, t: `became a legend among the ${b.pname} in their own lifetime` }); if (b.deeds.length > 14) b.deeds.splice(1, 1) }
  say(ctx, `${b.name} of the ${b.pname}${best ? `, who ${best},` : ''} became a legend${b.died ? ' long after their death' : ''}.`, P0, true);
  enshrine(ctx, b);
}
// legends are kept in the record of their world in the universe too, so they can be found from anywhere
function enshrine(ctx, b) {
  if (!b.legend) return;
  const p = ctx.p, list = p.legends || (p.legends = []);
  const e = { id: b.id, name: b.name, pname: b.pname, role: b.role, born: b.born, died: b.died || null, y: b.legend.y, after: b.legend.after, hero: b.hero || 0, fame: worthOf(b), home: b.home || null, who: bestDeed(b) };
  const i = list.findIndex(x => x.id === b.id); if (i >= 0) list[i] = e; else list.push(e);
  if (list.length > 8) { list.sort((a, c) => c.fame - a.fame); list.length = 8 }
}
// the story goes on after death
const TALL = {
  leader: 'they had never lost a battle', founder: 'they had led their people across a sea no one else could cross', prophet: 'they had walked and talked with their god',
  inventor: 'they had dreamed of machines long before anyone built one', explorer: 'they had walked to the edge of the world and looked over', healer: 'they could heal with a touch',
  warrior: 'they had held the walls alone for a whole season', trader: 'they had bought a peace with a single gift', sage: 'they had known the answer to every question', scholar: 'they had asked the sky a question, and it had answered', artist: 'nobody who saw their work was ever the same shape again', player: 'they had once won without moving',
};
const ORD = ['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
function remember(ctx, P0) {
  const { W, rng } = ctx, civ = W.civ, now = Math.round(ctx.now());
  // its own dead, and those of peoples it conquered and took in (whose memories live on inside it)
  const ours = new Set([P0.id].concat(civ.peoples.filter(Q => Q.gone && Q.how === `were conquered by the ${P0.name}`).map(Q => Q.id)));
  const mine = civ.lives.filter(b => b.died && ours.has(b.people) && b.how !== 'when the cycle ended' && (b.legend || worthOf(b) >= 5) && now - b.died < 3000).sort((a, c) => !!c.legend - !!a.legend || worthOf(c) - worthOf(a)).slice(0, 4);
  if (!mine.length) return;
  const b = rng.pick(mine), towns = civ.towns.filter(t => t.people === P0.id && !t.gone), has = k => towns.some(t => t.inst[k]), F = civ.faiths.find(f => f.id === P0.faith);
  // each way of remembering happens once to a life: a tale, a town, a statue, a song, a saint
  const told = b.told || (b.told = []), opts = ['tale', 'fire'].filter(k => !told.includes(k));
  if (towns.length && !told.includes('town')) opts.push('town');
  if (P0.know.includes('building') && towns.length && !told.includes('statue')) opts.push('statue');
  if ((has('art') || P0.know.includes('writing')) && !told.includes('song')) opts.push('song');
  if (F && F.founder !== b.id && P0.cult[vi('pi')] > 0 && !told.includes('saint')) opts.push('saint');
  if (!opts.length) return;
  const k = rng.pick(opts), them = 'them', theirs = b.people === P0.id ? '' : `, though they had been one of the ${b.pname}`;
  told.push(k);
  let t;
  if (k === 'town') { P0.honour = b.id; return }   // the next town the people founds takes their name
  if (k === 'statue') { const T = towns.slice().sort((a, c) => c.pop - a.pop)[0]; t = `the ${P0.name} raised a statue of ${them} in ${T.name}` }
  else if (k === 'song') t = rng.pick([`the ${P0.name} sang of ${them} in their halls of song`, `the ${P0.name} told the life of ${them} in an epic that every child learned`]);
  else if (k === 'fire') t = `the ${P0.name} still told stories of ${them} by the fire`;
  else if (k === 'saint') t = `the faith of ${F.name} took ${them} as one of its saints`;
  else t = `their story grew in the telling: now it was said ${TALL[b.role] || 'they had done the impossible'}`;
  afterwards(ctx, b, t + (k === 'tale' ? '' : theirs));
}
function afterwards(ctx, b, t) {
  b.after = (b.after || []).concat([{ y: Math.round(ctx.now()), t }]).slice(-6);
  legendary(ctx, b); enshrine(ctx, b);
}
const nameOf = (civ, id) => { const b = civ.beings.find(x => x.id === id) || civ.lives.find(x => x.id === id); return b ? b.name : '' };
const peopleOf = (civ, id) => civ.peoples.find(x => x.id === id);
const alive = P0 => P0 && !P0.gone;

// a town: placed on land in its region (on the coarse grid of the world's regions), near the coast for a
// people of the sea or a seafaring people, and inland too as it grows
function town(ctx, P0, r, first) {
  const { W, rng } = ctx, civ = W.civ;
  const site = siteIn(ctx, r, P0); if (!site) return null;
  const t = { id: civ.nid++, name: newName(ctx, names(civ, W)), people: P0.id, reg: r.id, lat: site[0], lon: site[1], pop: first ? P0.pop : Math.round(P0.pop * .1), founded: Math.round(ctx.now()), inst: {} };
  // a town named for someone the people remember
  const L = P0.honour != null && !first ? civ.lives.find(x => x.id === P0.honour) : null;
  if (L) { const taken = names(civ, W), name = [L.name, `${L.name}'s Rest`, `${L.name}'s Hope`, `${L.name}'s Gate`].find(n => !taken.has(n)); P0.honour = null; if (name) { t.name = name; t.after = L.id; civ.towns.push(t); afterwards(ctx, L, `the ${P0.name} named a new town, ${name}, after them`); return t } }
  civ.towns.push(t);
  return t;
}
function siteIn(ctx, r, P0) {
  const { W, rng } = ctx, cells = ctx.cells(), idx = W.regions.indexOf(r), RW = 96, RH = 48;
  const want = P0.sea ? 'sea' : 'land', ok = [];
  for (let k = 0; k < cells.length; k++) {
    if (cells[k] !== idx) continue;
    const j = (k / RW) | 0, i = k % RW, nb = [j * RW + (i + 1) % RW, j * RW + (i + RW - 1) % RW, j > 0 ? k - RW : -1, j < RH - 1 ? k + RW : -1].filter(x => x >= 0);
    const same = nb.filter(x => cells[x] === idx).length;
    if (want === 'land' && same < 3) continue;   // well inside the land, so the town is on solid ground
    const lat = (90 - (j + .5) * 180 / RH), lon = (-180 + (i + .5) * 360 / RW);
    if (Math.abs(lat) > 72) continue;
    if (civ_near(W.civ, lat, lon, 5)) continue;
    ok.push([lat, lon]);
  }
  if (!ok.length) return null;
  const [la, lo] = ok[Math.floor(rng.next() * ok.length)];
  return [r2(la + (rng.next() - .5) * 2), r2(lo + (rng.next() - .5) * 2)];
}
function civ_near(civ, lat, lon, deg) { return civ.towns.some(t => !t.gone && Math.abs(t.lat - lat) < deg && Math.abs(((t.lon - lon + 540) % 360) - 180) < deg / Math.max(.2, Math.cos(lat * Math.PI / 180))) }

// ---------------------------------------------------------------- a step: some years of a world's minds
// up to the year `end`, five years at a time; while it runs, ctx.sub is the year being lived
function step(ctx, end) {
  const civ = ctx.W.civ; if (!civ) return;
  if (civ.t == null) civ.t = Math.round(end);
  while (civ.t + DY <= end) { civ.t += DY; ctx.sub = civ.t; tick(ctx) }
  ctx.sub = null;
}
function tick(ctx) {
  const { W, rng, p } = ctx, civ = W.civ, now = ctx.now(), area = areaKm2(p);
  const live = civ.peoples.filter(alive);
  if (!live.length) return;
  // the world's pace of discovery, and each people's part in it
  const worldPop = live.reduce((a, P0) => a + P0.pop, 0);
  civ.pace = clamp(Math.pow(worldPop / 1e7, .3), .25, 3);
  civ.paces = live.reduce((a, P0) => a + paceOf(P0, k => civ.towns.some(t => t.people === P0.id && !t.gone && t.inst[k])), 0) || 1;
  // region -> how the peoples living in it share it: by their numbers, but the few find room among the many, so
  // one people never crowds the rest out for good
  const share = new Map(), hold = n => Math.pow(Math.max(1, n), .9);
  for (const P0 of live) for (const id of P0.regs) share.set(id, (share.get(id) || 0) + hold(P0.pop / P0.regs.length));
  for (const P0 of live) {
    const sp = ctx.species(P0.sp); if (!sp) { P0.gone = Math.round(now); continue }
    // ---- how many its lands can feed
    let K = 0;
    for (const id of P0.regs) {
      const r = W.regions.find(x => x.id === id); if (!r) continue;
      const tw = sp.tw * (P0.know.includes('fire') ? 2.4 : 1.5), temps = ctx.temps(r), suit = temps.reduce((a, t) => a + Math.exp(-.5 * Math.pow((t - sp.tc) / tw, 2)), 0) / Math.max(1, temps.length);
      const mine = hold(P0.pop / P0.regs.length), all = share.get(id) || mine;
      K += r.area * area * density(P0) * (P0.sea ? .5 : 1) * suit * (all > 0 ? mine / all : 1);
    }
    // (a world whose soil or sea has been worn out feeds fewer: see culture.js)
    K = Math.max(50, K * (1 - clamp(.05 * (civ.warmed - 2), 0, .6)) * (civ.land ? .7 + .3 * civ.land.live : 1) * (civ.fx && civ.fx.feed && P0.know.includes('power') ? civ.fx.feed : 1));
    const g = P0.know.includes('power') ? .006 : P0.know.includes('engines') ? .01 : P0.know.includes('farming') ? .004 : .0015;
    P0.pop = Math.max(0, Math.round(P0.pop + P0.pop * g * DY * (1 - P0.pop / K)));
    P0.crowd = r2(P0.pop / K);
    // ---- hard times: famine and plague (houses of healing and granaries soften them)
    const towns = civ.towns.filter(t => t.people === P0.id && !t.gone), has = k => towns.some(t => t.inst[k]);
    // famine: rarer once machines work the land; a people's story tells of the worst ones, not every lean year
    const fed = P0.know.includes('power') ? .15 : P0.know.includes('engines') ? .35 : 1, fx = civ.fx || {}, mended = civ.mend && now < civ.mend.until;
    if (!mended && rng.chance(1 - Math.exp(-DY * .0015 * (P0.crowd > .9 ? 3 : 1) * fed * (fx.hunger || 1)))) { const f = (has('store') ? .05 : .15) * fed * (.5 + rng.next()); P0.pop = Math.round(P0.pop * (1 - f)); P0.exp.famine++; P0.mood -= .3; if (f > .14 && P0.pop > 2000 && !(P0.told && ctx.now() - P0.told < 150)) { P0.told = Math.round(ctx.now()); say(ctx, `Famine struck the ${P0.name}; ${Math.round(f * 100)} in every hundred died.`, P0, false); const T = towns.find(x => x.inst.store); notable(ctx, P0, rng.chance(.5) ? 'sage' : 'healer', T ? `opened the granaries of ${T.name} to everyone, and kept the ${P0.name} alive through the great famine` : rng.pick([`shared out the last of the food and kept the ${P0.name} alive through the great famine`, `led the hungry of the ${P0.name} to new lands through the great famine`]), true) } }
    if (!mended && towns.some(t => t.pop > 5000) && rng.chance(1 - Math.exp(-DY * .001 * towns.length))) { const f = (has('heal') ? .06 : .2) * (P0.know.includes('science') ? .5 : 1) * (fx.sick || 1) * (.5 + rng.next()); P0.pop = Math.round(P0.pop * (1 - f)); P0.exp.plague++; P0.mood -= .4; if (f > .14 && !(P0.told && ctx.now() - P0.told < 150)) { P0.told = Math.round(ctx.now()); say(ctx, `A plague swept the towns of the ${P0.name}; ${Math.round(f * 100)} in every hundred died.`, P0, false); const hb = being(ctx, P0, 'healer', Math.round(ctx.now() - 25 - rng.next() * 25), null); deed(ctx, hb, `tended the sick through the great plague of the ${P0.name}`, 2, true); if (rng.chance(.25)) { hb.fate = 'died of the plague they had fought'; hb.span = Math.round(ctx.now() - hb.born) + 1 } } }
    if (P0.pop < 30) { end(ctx, P0, 'dwindled away'); continue }
    if (P0.pop < 500 && now - P0.born > 500 && joins(ctx, P0)) continue;
    // ---- discoveries: the world's pace, shared out by size and curiosity (and schools)
    for (const K0 of KNOW) {
      if (P0.know.includes(K0.k) || !K0.needs.every(n => P0.know.includes(n))) continue;
      if (rng.chance(1 - Math.exp(-DY * civ.pace * paceOf(P0, has) / civ.paces * (P0.sea && !K0.sea ? .5 : 1) / K0.yrs))) discover(ctx, P0, K0);
    }
    // ---- towns: grow with the people, more of them as it settles, institutions as values and knowledge allow
    town_step(ctx, P0, towns);
    // ---- values drift with what the people lives through, and toward its faith
    const F = civ.faiths.find(f => f.id === P0.faith);
    for (let i = 0; i < 6; i++) {
      let pull = -P0.cult[i] * .0006 * DY; if (F) for (const tn of F.tenets) if (tn.v === VALS[i]) pull += (tn.d * .7 - P0.cult[i]) * .0015 * DY;
      P0.cult[i] = r2(clamp(P0.cult[i] + pull + rng.gauss() * .008 * Math.sqrt(DY), -1, 1));
    }
    P0.mood = r2(clamp(P0.mood * .9 + (P0.crowd < .8 ? .05 : -.05), -1, 1));
    // ---- splitting and spreading
    spread(ctx, P0, sp);
    // ---- its notable beings: they age, die, and are followed by others
    lives(ctx, P0);
    if (rng.chance(1 - Math.exp(-DY * .004))) remember(ctx, P0);
    // ---- the leader's choices
    if (rng.chance(1 - Math.exp(-DY * .045))) decide(ctx, P0);
    // ---- prophets
    if (!F || rng.chance(.2)) if (rng.chance(1 - Math.exp(-DY * .00004 * (1 + P0.cult[vi('pi')]) * (P0.know.includes('art') ? 1 : .3)))) prophet(ctx, P0);
    // ---- engines warm the world
    if (P0.know.includes('engines')) { const clean = P0.clean ? .15 : 1; civ.warmed = r3(Math.min(12, civ.warmed + DY * P0.pop / 1e9 * .0008 * clean)); if (!P0.clean && P0.know.includes('power') && civ.warmed > 1 && rng.chance(DY * .02 * clamp(1 + P0.cult[vi('ca')] + P0.cult[vi('cu')], .3, 3) * civ.warmed)) { P0.clean = Math.round(now); say(ctx, `Seeing their world warm, the ${P0.name} turned to cleaner power.`, P0, !civ.firsts.clean); civ.firsts.clean = civ.firsts.clean || Math.round(now) } }
  }
  if (civ.warmed > 0 && live.every(P0 => !P0.know.includes('engines') || P0.clean)) civ.warmed = r3(civ.warmed * Math.exp(-DY / 3000));
  relations(ctx);
  faiths(ctx);
  space(ctx);
  if (hooks.tick) hooks.tick(ctx);
  // the air warms with the smoke of engines
  if (civ.warmed > 0) { p.civG = r2(civ.warmed); if (civ.warmed > 1 && !civ.firsts.warm) { civ.firsts.warm = Math.round(now); say(ctx, `The air of ${p.name} began to warm with the smoke of engines.`, null, true) } }
  if (civ.beings.length > 120) civ.beings = civ.beings.slice(-120);
  // the record keeps the peoples and towns that are gone only so long
  const goneP = civ.peoples.filter(x => x.gone); if (goneP.length > 40) { const keep = new Set(goneP.sort((a, b) => b.gone - a.gone).slice(0, 40).map(x => x.id)); for (const b of civ.lives) keep.add(b.people); civ.peoples = civ.peoples.filter(x => !x.gone || keep.has(x.id)) }   // (and any people a remembered life belongs to)
  const goneT = civ.towns.filter(x => x.gone); if (goneT.length > 30) { const keep = new Set(goneT.sort((a, b) => b.gone - a.gone).slice(0, 30).map(x => x.id)); civ.towns = civ.towns.filter(x => !x.gone || keep.has(x.id)) }
  if (civ.routes && civ.routes.length > 60) civ.routes = civ.routes.slice(-60);
  if (civ.rel) for (const k of Object.keys(civ.rel)) { const [a, b] = k.split('-').map(Number); if (!alive(peopleOf(civ, a)) || !alive(peopleOf(civ, b))) delete civ.rel[k] }
}

// the story of a world's minds (the big moments also go into the world's own story)
// how much of the world's discovering a people does: more for the many, the curious and the schooled
function paceOf(P0, has) { return Math.pow(Math.max(1, P0.pop), .5) * (.4 + (P0.cult[vi('cu')] + 1) / 2) * (has('school') ? 1.6 : 1) }
function say(ctx, t, P0, big) { const civ = ctx.W.civ; civ.chron.unshift({ y: Math.round(ctx.now()), t, p: P0 ? P0.id : null }); if (civ.chron.length > 160) civ.chron.pop(); if (big) ctx.say(t, true) }
function discover(ctx, P0, K0) {
  const { W, rng } = ctx, civ = W.civ, now = Math.round(ctx.now());
  P0.know.push(K0.k); P0.exp.wonder++;
  const firstHere = !civ.firsts[K0.k];
  if (firstHere) {
    civ.firsts[K0.k] = now;
    const who = notable(ctx, P0, K0.k === 'space' || K0.k === 'worlds' || K0.k === 'stars' ? 'explorer' : 'inventor', `was the first on ${ctx.p.name} to master ${kname(K0, P0)}`, false, K0.k === 'space' || K0.k === 'worlds' || K0.k === 'stars' ? 4 : 2);
    const big = ['fire', 'farming', 'writing', 'metal', 'science', 'engines', 'flight', 'space', 'worlds', 'stars'].includes(K0.k);
    say(ctx, `The ${P0.name} ${K0.k === 'language' ? 'spoke' : 'learned ' + kname(K0, P0)}${who ? `, through ${who.name}` : ''}: the first on ${ctx.p.name}.`, P0, big);
    if (K0.k === 'farming') ctx.first('farming', `For the first time, a people learned to farm: the ${P0.name} of ${ctx.p.name}.`, '', false);
    if (K0.k === 'writing') ctx.first('writing', `For the first time, a people learned to write: the ${P0.name} of ${ctx.p.name}.`, '', false);
    if (K0.k === 'space') { ctx.first('space', `For the first time, beings left their world: the ${P0.name} of ${ctx.p.name} flew into space.`, 'space', true); ctx.slog(`The ${P0.name} of ${ctx.p.name} flew into space.`) }
  }
}
// someone notable rises: made now, born some decades ago, with a first deed
function notable(ctx, P0, role, t, hero, fame) {
  const { W, rng } = ctx, civ = W.civ;
  const mine = civ.beings.filter(b => b.people === P0.id && !b.died);
  if (mine.length >= 7) { const least = mine.filter(b => b.role !== 'leader').sort((a, b) => (a.fame || 0) - (b.fame || 0))[0]; if (least) retire(ctx, least, null) }
  const par = rng.chance(.3) ? mine[Math.floor(rng.next() * mine.length)] : null;
  const b = being(ctx, P0, role, Math.round(ctx.now() - 25 - rng.next() * 25), par);
  if (t) deed(ctx, b, t, fame || (hero ? 3 : 2), hero);
  return b;
}
// a notable life ends: kept as a life story if it mattered
function retire(ctx, b, how) {
  const civ = ctx.W.civ;
  civ.beings = civ.beings.filter(x => x !== b);
  if (how) { b.died = Math.round(ctx.now()); b.how = how } else b.left = Math.round(ctx.now());   // no longer followed by name
  if (b.legend) enshrine(ctx, b);
  if ((b.fame || 0) >= 2 || b.legend || b.role === 'leader' || b.role === 'prophet' || b.role === 'founder') { civ.lives.push(b); if (civ.lives.length > 150) { civ.lives.sort((a, c) => !!c.legend - !!a.legend || (c.fame || 0) - (a.fame || 0)); civ.lives.length = 150 } }
}
function lives(ctx, P0) {
  const { W, rng } = ctx, civ = W.civ, now = ctx.now();
  for (const b of civ.beings.filter(x => x.people === P0.id && !x.died)) {
    const age = now - b.born;
    if (age >= b.span) {
      const how = b.fate || (P0.atWar && b.role === 'warrior' && rng.chance(.5) ? 'fell in battle' : rng.chance(.15) ? 'died of illness' : 'died old');
      if (b.fate) deed(ctx, b, `${b.fate}, aged ${Math.round(age)}`, 2, true);
      else deed(ctx, b, `${how === 'died old' ? 'died, old and remembered' : how === 'fell in battle' ? 'fell in battle' : 'died of an illness'}, aged ${Math.round(age)}`, 0);
      b.died = Math.round(now); b.how = how;
      retire(ctx, b, how);
      if (b.id === P0.leader) succeed(ctx, P0, b);
    }
  }
  if (!civ.beings.some(x => x.id === P0.leader)) succeed(ctx, P0, null);
}
function succeed(ctx, P0, old) {
  const { W, rng } = ctx, civ = W.civ;
  const council = civ.towns.some(t => t.people === P0.id && !t.gone && t.inst.council);
  const heir = !council && old && rng.chance(.7);
  const b = being(ctx, P0, 'leader', Math.round(ctx.now() - 25 - rng.next() * 20), heir ? old : null);
  P0.leader = b.id;
  // now and then a leader is named after a legend of their people
  const legends = rng.chance(.06) ? civ.lives.filter(x => x.legend && x.died && x.people === P0.id && x.how !== 'when the cycle ended' && (x.namesakes || 0) < 3) : [];
  if (legends.length) { const L = rng.pick(legends); L.namesakes = (L.namesakes || 0) + 1; b.name = `${L.name} the ${ORD[L.namesakes + 1]}`; b.namesake = L.id; afterwards(ctx, L, `a leader of the ${P0.name} was named after them: ${b.name}`) }
  deed(ctx, b, heir ? `became ${titleOf(P0, civ)} of the ${P0.name} after ${old.name}, their parent` : council ? `was chosen by the assembly to lead the ${P0.name}` : `became ${titleOf(P0, civ)} of the ${P0.name}`, 1);
}

// ---- towns
function town_step(ctx, P0, towns) {
  const { W, rng } = ctx, civ = W.civ;
  const want = P0.know.includes('farming') ? clamp(Math.floor(Math.log10(Math.max(10, P0.pop)) * 2.2 - 6), 1, 14) : clamp(Math.ceil(P0.pop / 6000), 1, 3);
  if (towns.length < want && civ.towns.filter(t => !t.gone).length < 140 && rng.chance(DY * .02)) { const r = W.regions.find(x => x.id === rng.pick(P0.regs)); if (r) { const t = town(ctx, P0, r, false); if (t && towns.length >= 1 && t.pop > 0 && rng.chance(.25)) say(ctx, `The ${P0.name} founded ${t.name}.`, P0, false); if (t) towns.push(t) } }
  // the people lives in its towns, the biggest holding most
  const w = towns.map((t, i) => 1 / (1 + i * .8)), sum = w.reduce((a, b) => a + b, 0) || 1;
  towns.forEach((t, i) => {
    if (t.held || t.taken) return;   // a town the Source holds still, or has taken over: no one in it lives their own life until it lets go
    const before = townWord(t.pop); t.pop = Math.round(P0.pop * w[i] / sum * (P0.know.includes('farming') ? .7 : 1));
    if (townWord(t.pop) === 'great city' && before !== 'great city' && !t.great) t.great = 1, say(ctx, `${t.name} of the ${P0.name} grew into a great city.`, P0, false);
    // institutions: a town builds what its people values, once it knows how
    for (const [k, I] of Object.entries(INST)) {
      if (!P0.know.includes(I.know) || t.pop < 2000 || (I.needs && !t.inst[I.needs])) continue;
      const lvl = t.inst[k] || 0, can = t.pop > 2e5 ? 3 : t.pop > 2e4 ? 2 : 1;
      if (lvl < can && rng.chance(DY * .01 * (1 + P0.cult[vi(I.v)]))) { t.inst[k] = lvl + 1; if (lvl + 1 === 3 && rng.chance(.5)) say(ctx, `${t.name} of the ${P0.name} built ${I.names[2]}.`, P0, false) }
    }
  });
}

// ---- splitting and spreading
function spread(ctx, P0, sp) {
  const { W, rng } = ctx, civ = W.civ;
  if (P0.pop < P0.start * 3 || P0.pop < 20000 || civ.peoples.filter(alive).length >= 24) return;
  if (!rng.chance(1 - Math.exp(-DY * .0008 * (P0.crowd > .7 ? 2 : 1)))) return;
  // a new land: one it can reach (over the sea with boats, far with sails), or a far part of its own
  const lands = W.regions.filter(r => (P0.sea ? r.kind === 'sea' : r.kind !== 'sea') && !P0.regs.includes(r.id) && r.area > .0008);
  const reach = P0.sea ? lands : P0.know.includes('sails') ? lands : P0.know.includes('boats') ? lands.filter(() => rng.chance(.5)) : [];
  const go = reach.length && rng.chance(.6) ? reach[Math.floor(rng.next() * reach.length)] : W.regions.find(r => r.id === rng.pick(P0.regs));
  if (!go) return;
  const n = Math.round(P0.pop * (.25 + rng.next() * .2)); P0.pop -= n; P0.start = P0.pop;
  const D = people(ctx, sp, go, n, P0); setRel(civ, P0.id, D.id, .5);
  const t = town(ctx, D, go, true);
  const by = notable(ctx, D, go.id === P0.regs[0] || P0.regs.includes(go.id) ? 'founder' : 'explorer', P0.regs.includes(go.id) ? `led a part of the ${P0.name} away to become a people of their own, the ${D.name}` : `led ${D.name === P0.name ? 'settlers' : 'settlers of the ' + P0.name} across to ${ctx.regionWord(go)}, where they became the ${D.name}`);
  say(ctx, P0.regs.includes(go.id) ? `A part of the ${P0.name} broke away under ${by.name} and became a people of their own, the ${D.name}.` : `Led by ${by.name}, settlers of the ${P0.name} reached ${ctx.regionWord(go)} and became the ${D.name}.`, D, !P0.regs.includes(go.id) && !civ.firsts['crossing'] && (civ.firsts.crossing = Math.round(ctx.now())));
  if (t) t.pop = n;
}

// ---- the leader's choices: the leader's mind weighs what it sees
function sees(ctx, P0) {
  const civ = ctx.W.civ, enemies = enemiesOf(ctx, P0);
  const threat = enemies.reduce((a, Q) => Math.max(a, Q.pop / Math.max(1, P0.pop) * (Q.cult[vi('ma')] + 1) / 2), 0);
  const wealth = clamp(Math.log10(Math.max(1, P0.pop)) / 9 + P0.know.length / 22, 0, 1.5);
  return [1, clamp(threat, 0, 2), clamp(P0.crowd - .5, 0, 1.5), wealth, clamp(P0.crowd, 0, 2), (P0.cult[vi('pi')] + 1) / 2, (P0.cult[vi('cu')] + 1) / 2, P0.mood, clamp(P0.exp.loss / 5, 0, 1), P0.atWar ? 1 : 0];
}
function neighbours(ctx, P0) {
  const civ = ctx.W.civ;
  return civ.peoples.filter(Q => alive(Q) && Q !== P0 && (Q.regs.some(r => P0.regs.includes(r)) || ((P0.know.includes('sails') || Q.know.includes('sails')) && !P0.sea && !Q.sea) || (civ.met || []).includes(Q.id)));
}
const relKey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
function rel(civ, a, b) { civ.rel = civ.rel || {}; return civ.rel[relKey(a, b)] || 0 }
function setRel(civ, a, b, v) { civ.rel = civ.rel || {}; civ.rel[relKey(a, b)] = r2(clamp(v, -1, 1)) }
function enemiesOf(ctx, P0) { const civ = ctx.W.civ; return neighbours(ctx, P0).filter(Q => rel(civ, P0.id, Q.id) < -.2 || civ.wars.some(w => !w.to && ((w.a === P0.id && w.b === Q.id) || (w.b === P0.id && w.a === Q.id)))) }
function decide(ctx, P0) {
  const { W, rng } = ctx, civ = W.civ, L = civ.beings.find(b => b.id === P0.leader); if (!L) return;
  const x = sees(ctx, P0), score = weigh(L.mind, x), near = neighbours(ctx, P0);
  // only the choices open now: no war or trade with nobody near, no peace without a war
  const open = CHOICES.map((c, j) => [c, score[j] + rng.gauss() * .4]).filter(([c]) => c !== 'trade' || near.length).filter(([c]) => c !== 'war' || near.some(Q => rel(civ, P0.id, Q.id) <= .1)).filter(([c]) => c !== 'peace' || P0.atWar).filter(([c]) => c !== 'teach' || P0.faith != null || P0.know.includes('writing'));
  if (!open.length) return;
  const [choice] = open.sort((a, b) => b[1] - a[1])[0];
  const before = { pop: P0.pop, know: P0.know.length, mood: P0.mood };
  const done = act(ctx, P0, L, choice, near, x);
  if (!done || done.later) return;
  // how it turned out shapes the leader's mind, and its values
  const reward = clamp((P0.pop - before.pop) / Math.max(1, before.pop) * 4 + (P0.know.length - before.know) * .3 + (P0.mood - before.mood) + (done.reward || 0), -1, 1);
  learn(L.mind, choice, x, reward);
  if (done.loss) { L.mind.v[vi('ca')] = r2(clamp(L.mind.v[vi('ca')] + .1, -1, 1)); P0.exp.loss++ }
}
function act(ctx, P0, L, choice, near, x) {
  const { W, rng } = ctx, civ = W.civ, title = titleOf(P0, civ);
  if (choice === 'war') {
    // not on a people it is at peace with, nor again too soon after the last war between them
    const Q = near.filter(Q => !truce(ctx, P0, Q)).sort((a, b) => rel(civ, P0.id, a.id) - rel(civ, P0.id, b.id))[0]; if (!Q || rel(civ, P0.id, Q.id) > .1 || civ.wars.some(w => !w.to && (w.a === P0.id || w.b === P0.id) && (w.a === Q.id || w.b === Q.id))) return null;
    const sameKind = Q.sp === P0.sp;
    civ.wars.push({ a: P0.id, b: Q.id, from: Math.round(ctx.now()), by: L.id, x, pop: P0.pop });
    P0.atWar = Q.atWar = 1; setRel(civ, P0.id, Q.id, -.8);
    deed(ctx, L, `led the ${P0.name} to war against the ${Q.name}${sameKind ? '' : `, a people of another kind`}`, 2);
    say(ctx, `${L.name}, ${title} of the ${P0.name}, went to war against the ${Q.name}.`, P0, !sameKind);
    return { later: 1 };
  }
  if (choice === 'peace') {
    const w = civ.wars.find(w => !w.to && (w.a === P0.id || w.b === P0.id)); if (!w) return null;
    endWar(ctx, w, 'peace', L);
    return { reward: .3 };
  }
  if (choice === 'trade') {
    const Q = near.slice().sort((a, b) => rel(civ, P0.id, b.id) - rel(civ, P0.id, a.id))[0]; if (!Q) return null;
    setRel(civ, P0.id, Q.id, rel(civ, P0.id, Q.id) + .25);
    // trade carries knowledge both ways
    const learnFrom = (A, B) => { const k = B.know.filter(x => !A.know.includes(x) && KN[x].needs.every(n => A.know.includes(n))); if (k.length && rng.chance(.5)) { A.know.push(k[0]); return k[0] } return null };
    const got = learnFrom(P0, Q), gave = learnFrom(Q, P0);
    P0.pop = Math.round(P0.pop * 1.01); Q.pop = Math.round(Q.pop * 1.01); P0.mood += .1;
    civ.routes = civ.routes || []; const key = relKey(P0.id, Q.id); if (!civ.routes.includes(key)) { civ.routes.push(key); const tr = notable(ctx, P0, 'trader', `opened trade between the ${P0.name} and the ${Q.name}`); tr.fame += 1; if (rng.chance(.4)) say(ctx, `${tr.name} opened trade between the ${P0.name} and the ${Q.name}${got ? `; the ${P0.name} learned ${kname(KN[got], P0)}` : ''}${gave ? `${got ? ', and' : ';'} the ${Q.name} learned ${kname(KN[gave], Q)}` : ''}.`, P0, false) }
    return { reward: .15 };
  }
  if (choice === 'explore') { deed(ctx, L, `sent the ${P0.name} out to explore`, 1); P0.start = Math.min(P0.start, P0.pop / 3.01); return { reward: 0 } }
  if (choice === 'build') {
    const t = civ.towns.filter(x => x.people === P0.id && !x.gone).sort((a, b) => b.pop - a.pop)[0]; if (!t) return null;
    const ks = Object.entries(INST).filter(([k, I]) => P0.know.includes(I.know) && (!I.needs || t.inst[I.needs]) && (t.inst[k] || 0) < 3); if (!ks.length) return null;
    const [k, I] = ks.sort((a, b) => P0.cult[vi(b[1].v)] - P0.cult[vi(a[1].v)])[0];
    t.inst[k] = (t.inst[k] || 0) + 1; deed(ctx, L, `built ${I.names[t.inst[k] - 1]} in ${t.name}`, t.inst[k]);
    return { reward: .1 };
  }
  if (choice === 'teach') {
    const F = civ.faiths.find(f => f.id === P0.faith);
    const Q = neighbours(ctx, P0).find(Q => Q.faith !== P0.faith);
    if (F && Q && rng.chance(.5)) { convert(ctx, Q, F, L); return { reward: .1 } }
    P0.mood += .1; deed(ctx, L, `taught the ${P0.name} ${F ? `the ways of ${F.name}` : 'to read and write'}`, 1);
    return { reward: .05 };
  }
  return null;
}
// the leader who started a war learns from how it went: what was won, and what it cost
function warLesson(ctx, w, won) {
  const civ = ctx.W.civ, L = civ.beings.find(b => b.id === w.by), A = peopleOf(civ, w.a); if (!L || !w.x || !A) return;
  const cost = w.pop ? (w.dead || 0) / w.pop : 0;
  learn(L.mind, 'war', w.x, clamp((won === A.id ? .4 : won ? -.7 : -.2) - cost * 4, -1, 1));
  if (won && won !== A.id) { L.mind.v[vi('ma')] = r2(clamp(L.mind.v[vi('ma')] - .2, -1, 1)); L.mind.v[vi('ca')] = r2(clamp(L.mind.v[vi('ca')] + .1, -1, 1)) }
  delete w.x;
}
function truce(ctx, A, B) { return ctx.W.civ.wars.some(w => w.to && ctx.now() - w.to < 40 && ((w.a === A.id && w.b === B.id) || (w.a === B.id && w.b === A.id))) }
function endWar(ctx, w, how, by) {
  const { W, rng } = ctx, civ = W.civ, A = peopleOf(civ, w.a), B = peopleOf(civ, w.b);
  w.to = Math.round(ctx.now()); w.how = how; warLesson(ctx, w, null);
  for (const X of [A, B]) if (X) X.atWar = civ.wars.some(v => !v.to && (v.a === X.id || v.b === X.id)) ? 1 : 0;
  if (how === 'peace' && A && B) { setRel(civ, A.id, B.id, 0); if (by) deed(ctx, by, `made peace between the ${A.name} and the ${B.name}`, 3, true); say(ctx, `The ${A.name} and the ${B.name} made peace${by ? `, through ${by.name}` : ''}.`, A, false) }
}
// the last few of an old people, living among a great one of their own kind that they're friends with, join it
function joins(ctx, P0) {
  const { rng } = ctx, civ = ctx.W.civ;
  if (P0.atWar || !rng.chance(1 - Math.exp(-DY * .004))) return false;
  const Q = neighbours(ctx, P0).filter(Q => Q.sp === P0.sp && Q.pop > P0.pop * 1000 && rel(civ, P0.id, Q.id) > .2).sort((a, b) => b.pop - a.pop)[0];
  if (!Q) return false;
  const n = P0.pop; for (const t of civ.towns) if (t.people === P0.id && !t.gone) t.people = Q.id;
  for (const b of civ.beings.filter(b => b.people === P0.id)) { deed(ctx, b, `lived to see the last of the ${P0.name} join the ${Q.name}`, 0); retire(ctx, b, null) }
  end(ctx, P0, `joined the ${Q.name}`); Q.pop += n;
  say(ctx, `The last ${n} of the ${P0.name} joined the ${Q.name}, and their towns with them.`, Q, false);
  return true;
}
// wars go on: losses on both sides, until one side breaks or both tire
function relations(ctx) {
  const { W, rng } = ctx, civ = W.civ;
  for (const w of civ.wars.filter(w => !w.to)) {
    const A = peopleOf(civ, w.a), B = peopleOf(civ, w.b);
    if (!alive(A) || !alive(B)) { endWar(ctx, w, 'gone'); continue }
    const str = X => X.pop * (1 + X.know.length / 6) * (1.2 + X.cult[vi('ma')]) * (civ.towns.some(t => t.people === X.id && t.inst.guard) ? 1.4 : 1);
    const sa = str(A), sb = str(B), lose = .006 * DY, da = Math.round(A.pop * lose * sb / (sa + sb)), db = Math.round(B.pop * lose * sa / (sa + sb));
    A.pop -= da; B.pop -= db; w.dead = (w.dead || 0) + da;   // the dead of the side that started it
    A.exp.war++; B.exp.war++;
    if (rng.chance(DY * .01)) { const X = rng.chance(.5) ? A : B, Y = X === A ? B : A; notable(ctx, X, 'warrior', `fought for the ${X.name} against the ${Y.name}`) }
    const years = ctx.now() - w.from;
    if (years > 5 && rng.chance(DY * .03)) {
      const ratio = sa / (sa + sb), win = ratio > .5 ? A : B, lost = win === A ? B : A, crush = Math.abs(ratio - .5) > .36 && years > 10 && rng.chance(.6);
      const worldPop = civ.peoples.filter(alive).reduce((a, X) => a + X.pop, 0), bigOne = lost.pop > worldPop * .1;
      w.to = Math.round(ctx.now()); w.how = crush ? 'conquest' : 'victory'; w.win = win.id; warLesson(ctx, w, win.id);
      setRel(civ, A.id, B.id, -.3);
      // the winner takes towns; a crushed people is taken in whole, or (rarely, if it is another kind) wiped out
      const theirs = civ.towns.filter(t => t.people === lost.id && !t.gone && !t.held && !t.taken);
      // the defenders' heroes: one who held a town, if the attacked side won; one who made a last stand, if it fell
      const held = theirs.slice().sort((a, b) => b.pop - a.pop)[0];
      if (win.id === w.b && rng.chance(.6)) { const T = civ.towns.filter(t => t.people === win.id && !t.gone).sort((a, b) => b.pop - a.pop)[0]; if (T) notable(ctx, win, 'warrior', `held ${T.name} against the ${lost.name} when all seemed lost`, true) }
      if (crush && held && rng.chance(.5)) notable(ctx, lost, 'warrior', `made a last stand at ${held.name} against the ${win.name}`, true);
      if (crush && lost.sp !== win.sp && win.cult[vi('ca')] < -.3 && rng.chance(.35)) {
        lost.pop = 0; for (const t of theirs) { t.gone = Math.round(ctx.now()); t.was = 'destroyed' }
        end(ctx, lost, `were wiped out by the ${win.name}`);
        say(ctx, `The ${win.name} wiped out the ${lost.name}.`, win, true); ctx.mark(`The ${win.name} wiped out the ${lost.name}.`, 'wiped');
      } else if (crush) {
        win.pop += Math.round(lost.pop * .8); for (const t of theirs) t.people = win.id; win.regs = [...new Set(win.regs.concat(lost.regs))];
        end(ctx, lost, `were conquered by the ${win.name}`);
        say(ctx, `The ${win.name} conquered the ${lost.name} and took their lands.`, win, bigOne); ctx.mark(`The ${win.name} conquered the ${lost.name} and took their lands.`, 'conquest');
      } else {
        const t = theirs.sort((a, b) => b.pop - a.pop)[0]; if (t && theirs.length > 1) { t.people = win.id; if (!win.regs.includes(t.reg)) win.regs.push(t.reg) }
        say(ctx, `The ${win.name} defeated the ${lost.name}${t && theirs.length > 1 ? ` and took ${t.name}` : ''}.`, win, false);
      }
      const L = civ.beings.find(b => b.id === win.leader); if (L) deed(ctx, L, `led the ${win.name} to ${crush ? 'conquer' : 'defeat'} the ${lost.name}`, 3);
      const L2 = civ.beings.find(b => b.id === lost.leader); if (L2) { deed(ctx, L2, `was defeated by the ${win.name}`, 1); L2.mind.v[vi('ma')] = r2(clamp(L2.mind.v[vi('ma')] - .15, -1, 1)) }
      lost.exp.loss += 2; lost.mood -= .5; win.mood += .3; win.cult[vi('ma')] = r2(clamp(win.cult[vi('ma')] + .05, -1, 1));
      for (const X of [A, B]) X.atWar = civ.wars.some(v => !v.to && (v.a === X.id || v.b === X.id)) ? 1 : 0;
    } else if (years > 15 && rng.chance(DY * .01)) endWar(ctx, w, 'peace', null);
  }
  // peoples left alone grow easier with each other; those crowded together, harder
  for (const P0 of civ.peoples.filter(alive)) for (const Q of neighbours(ctx, P0)) if (P0.id < Q.id) {
    const crowd = (P0.crowd + Q.crowd) / 2, d = (crowd > .95 ? -.005 : .003) + (P0.cult[vi('co')] + Q.cult[vi('co')]) * .002 - (P0.cult[vi('ma')] + Q.cult[vi('ma')]) * .001 + (P0.faith && P0.faith === Q.faith ? .004 : 0) - (P0.sp !== Q.sp ? .003 : 0);
    // (no friendship or grudge lasts by itself: both fade, and either can come out of nowhere)
    const r = rel(civ, P0.id, Q.id);
    setRel(civ, P0.id, Q.id, r + (d - r * .003) * DY + rng.gauss() * .02 * Math.sqrt(DY));
  }
  if (civ.wars.length > 60) civ.wars = civ.wars.filter(w => !w.to).concat(civ.wars.filter(w => w.to).slice(-(60 - civ.wars.filter(w => !w.to).length)));
}
function end(ctx, P0, how) {
  const civ = ctx.W.civ;
  P0.gone = Math.round(ctx.now()); P0.how = how; P0.pop = 0; P0.atWar = 0;
  for (const w of civ.wars) if (!w.to && (w.a === P0.id || w.b === P0.id)) { w.to = P0.gone; w.how = w.how || 'gone' }
  for (const b of civ.beings.filter(x => x.people === P0.id)) { deed(ctx, b, `lived to see the ${P0.name} ${how.replace(/^were /, 'be ')}`, 0); b.died = P0.gone; b.how = 'with their people'; retire(ctx, b, 'with their people') }
  for (const t of civ.towns) if (t.people === P0.id && !t.gone) { t.gone = P0.gone; t.was = 'abandoned' }
  // a thinking kind whose every people is gone is gone from its world
  if (!civ.peoples.some(Q => alive(Q) && Q.sp === P0.sp)) ctx.extinct(P0.sp, how.replace(/^were /, ''));
}

// ---- faiths
function prophet(ctx, P0) {
  const { W, rng } = ctx, civ = W.civ;
  const b = notable(ctx, P0, 'prophet', null);
  const order = VALS.map((k, i) => [k, b.mind.v[i]]).sort((a, c) => Math.abs(c[1]) - Math.abs(a[1])).slice(0, 2);
  const e = P0.exp, top = Object.entries(e).sort((a, c) => c[1] - a[1])[0];
  const god = top[1] < 1 ? rng.pick(P0.sea ? ['the deep', 'the tides', 'the first mothers of the sea'] : [`the light of ${ctx.S.name}`, 'the sky', 'the ancestors', 'the land itself']) : { war: 'a god of battle', famine: 'a giver of rain and harvest', plague: 'a healer god', wonder: 'a god of hidden knowledge', loss: 'a keeper of the dead' }[top[0]];
  const old = civ.faiths.find(f => f.id === P0.faith);
  const F = { id: civ.nid++, name: newName(ctx, names(civ, W)), founder: b.id, god, tenets: order.map(([k, x]) => ({ v: k, d: x > 0 ? 1 : -1, t: TENET[k][x > 0 ? 0 : 1] })), rite: rng.pick(RITES), born: Math.round(ctx.now()), parent: old ? old.id : null, peoples: 1 };
  civ.faiths.push(F); P0.faith = F.id;
  deed(ctx, b, `${old ? `broke from ${old.name} and ` : ''}founded ${F.name}, a faith of ${god}, teaching "${F.tenets.map(x => x.t).join('" and "')}"`, 4);
  say(ctx, `${b.name} of the ${P0.name} founded ${F.name}, a faith of ${god}${old ? `, breaking from ${old.name}` : ''}.`, P0, !civ.firsts.faith && (civ.firsts.faith = Math.round(ctx.now())));
  if (civ.faiths.length > 24) civ.faiths = civ.faiths.filter(f => civ.peoples.some(Q => alive(Q) && Q.faith === f.id)).concat(civ.faiths.filter(f => !civ.peoples.some(Q => alive(Q) && Q.faith === f.id)).slice(-4));
}
function convert(ctx, Q, F, by) {
  const civ = ctx.W.civ; Q.faith = F.id;
  if (by) deed(ctx, by, `brought ${F.name} to the ${Q.name}`, 1);
  if (ctx.rng.chance(.3)) say(ctx, `The ${Q.name} took up ${F.name}.`, Q, false);
}
function faiths(ctx) {
  const { W, rng } = ctx, civ = W.civ;
  for (const F of civ.faiths) {
    const holders = civ.peoples.filter(Q => alive(Q) && Q.faith === F.id); F.peoples = holders.length;
    for (const P0 of holders) for (const Q of neighbours(ctx, P0)) if (Q.faith !== F.id && rng.chance(DY * .002 * (1 + P0.cult[vi('pi')]) * (1 - (Q.faith ? .6 : 0)))) convert(ctx, Q, F, null);
  }
}

// ---- beyond the world: ships to the other worlds of the system, and to other stars
function space(ctx) {
  const { W, rng, S, p } = ctx, civ = W.civ;
  for (const P0 of civ.peoples.filter(alive)) {
    if (P0.know.includes('worlds') && rng.chance(DY * .01)) {
      const others = S.planets.filter(q => q !== p && !q.gone && !civ.outposts.some(o => o.world === q.id));
      if (others.length) { const q = rng.pick(others), n = newName(ctx, names(civ, W)); civ.outposts.push({ world: q.id, name: n, people: P0.id, pname: P0.name, founded: Math.round(ctx.now()) }); q.outposts = (q.outposts || []).concat([{ name: n, people: P0.name, from: p.name, y: Math.round(ctx.now()) }]); const ex = notable(ctx, P0, 'explorer', `led the first settlers of the ${P0.name} to ${q.name}`); say(ctx, `The ${P0.name} founded ${n} on ${q.name}, ${ex.name} leading the way.`, P0, civ.outposts.length === 1); if (civ.outposts.length === 1) ctx.slog(`The ${P0.name} of ${p.name} settled on ${q.name}.`) }
    }
    if (P0.know.includes('stars') && !hooks.stars && !civ.firsts.starship && rng.chance(DY * .005)) {
      civ.firsts.starship = Math.round(ctx.now());
      const to = ctx.nearestStar();
      const ex = notable(ctx, P0, 'explorer', `led the first voyage to another star${to ? `, ${to.name}` : ''}`, false, 5);
      say(ctx, `A ship of the ${P0.name} left ${ctx.S.name} for ${to ? to.name : 'another star'}, carrying ${ex.name} and thousands more.`, P0, true);
      ctx.first('starship', `For the first time, a ship crossed between the stars: the ${P0.name} of ${p.name} reached ${to ? to.name : 'another star'}.`, 'starship', true);
      if (to) { civ.outposts.push({ star: to.id, name: to.name, people: P0.id, pname: P0.name, founded: Math.round(ctx.now()) }); ctx.meet(to, P0) }
    }
  }
}

// ---------------------------------------------------------------- reading a world's minds
function summary(civ) {
  if (!civ) return null;
  const live = civ.peoples.filter(alive), pop = live.reduce((a, P0) => a + P0.pop, 0);
  let best = live[0]; for (const P0 of live) if (P0.know.length > best.know.length) best = P0;
  return { ...(civ.left ? { left: civ.left } : {}), pop, peoples: live.length, towns: civ.towns.filter(t => !t.gone).length, age: best ? ageOf(best) : '', space: live.some(P0 => P0.know.includes('space')) ? 1 : 0, outposts: civ.outposts.length, ...(civ.stars && civ.stars.length ? { stars: civ.stars.filter(s => !s.end).length } : {}) };
}
// a person's leaning: the choice its mind favours most when things are calm
function leaning(mind) { const s = weigh(mind, [1, 0, 0, .5, .5, .5, .5, 0, 0, 0]); const j = s.indexOf(Math.max(...s)); return { war: 'war', peace: 'peace', trade: 'trade', explore: 'exploring', build: 'building', teach: 'teaching' }[CHOICES[j]] }

// ---- from outside: what the Source, the Keepers and a One do to a world's minds
// a line in a notable's life story, at a given year
function note(b, y, t, fame) {
  const last = b.deeds[b.deeds.length - 1];
  if (last && last.t === t) { last.n = (last.n || 1) + 1; last.to = Math.round(y) } else { b.deeds.push({ y: Math.round(y), t }); if (b.deeds.length > 14) b.deeds.splice(1, 1) }
  b.fame = (b.fame || 0) + (fame || 0);
}
// a line in the minds' own story
function tell(civ, y, t, pid) { civ.chron.unshift({ y: Math.round(y), t, p: pid == null ? null : pid }); if (civ.chron.length > 160) civ.chron.pop() }
// a cycle ends and the Source brings minds back: only the lineages it chose, each a small people again with
// nothing but speech, in one town of its old lands; every other people is unmade, every notable life ends
function restart(ctx, keep, words) {
  const { W, rng } = ctx, civ = W.civ, now = Math.round(ctx.now()), live = civ.peoples.filter(alive);
  const best = live.slice().sort((a, b) => b.know.length - a.know.length)[0];
  civ.cycles = (civ.cycles || []).concat([{ to: now, age: best ? ageOf(best) : 'speech', peoples: live.length, pop: live.reduce((a, P0) => a + P0.pop, 0) }]).slice(-20);
  for (const b of civ.beings.slice()) { deed(ctx, b, words.life, 0); b.died = now; b.how = 'when the cycle ended'; retire(ctx, b, 'when the cycle ended') }
  for (const w of civ.wars) if (!w.to) { w.to = now; w.how = 'gone' }
  for (const P0 of live) if (!keep.includes(P0.id)) {
    P0.gone = now; P0.how = words.people; P0.pop = 0; P0.atWar = 0;
    for (const t of civ.towns) if (t.people === P0.id && !t.gone) { t.gone = now; t.was = 'unmade' }
  }
  for (const P0 of live) if (keep.includes(P0.id)) {
    for (const t of civ.towns) if (t.people === P0.id && !t.gone) { t.gone = now; t.was = 'unmade' }
    const r = W.regions.find(x => x.id === P0.regs[0]) || W.regions.find(x => (x.kind === 'sea') === !!P0.sea);
    if (r) P0.regs = [r.id];
    P0.pop = P0.start = Math.round(2000 + rng.next() * 18000); P0.know = ['language']; P0.faith = null; P0.atWar = 0; P0.crowd = 0; P0.mood = 0; P0.told = null;
    delete P0.clean; P0.cult = P0.cult.map(v => r2(clamp(v + rng.gauss() * .2, -1, 1)));
    if (r) town(ctx, P0, r, true);
    succeed(ctx, P0, null);
  }
  civ.rel = {}; civ.routes = []; civ.outposts = []; civ.warmed = 0; civ.met = []; civ.mend = null; civ.ct = [];
  if (hooks.restart) hooks.restart(ctx);
  civ.past = (civ.past || []).concat([civ.firsts]).slice(-5); civ.firsts = {};
  // whole kinds of thinking beings with no lineage brought back are gone
  for (const id of new Set(live.map(P0 => P0.sp))) if (!civ.peoples.some(Q => alive(Q) && Q.sp === id)) ctx.extinct(id, 'unmade when the cycle ended');
  say(ctx, words.world, null, true);
}
return { hooks, say, notable, rel, setRel, endWar, begin, step, summary, valueWords, ageOf, density, leaning, townWord, note, tell, restart, alive, KNOW, KN, INST, VALS, VAL, CHOICES, SEES, TENET, DY };
});
