/* The System, reimagined: science, technology and resources.
   Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.

   What a world's peoples come to understand about the world they are in, and what they do with it.

   Science here is a list of open questions, not a ladder of ages. Someone, somewhere, answers one: it has a name on it,
   it overturns what everybody had been taught, and it changes how they live (fewer die of sickness, a worn sea feeds
   more, a ship's crew can sleep the whole way). Each answer opens other questions. The last of them are about the
   grain of the world itself, and lie very close to what the Source would rather nobody asked.

   Technology is how a people does the ordinary things: light, power, getting about, talking to someone far away, work,
   healing, food. It follows from what is known, and a people can refuse some of it. Inventors make small things too.

   Resources: every people's lands are rich in a few things and lack another, so they buy and sell, come to depend on
   each other, and quarrel over it. It works in the same five-year steps as minds.js, after culture.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./minds.js'), require('./culture.js'));
  else root.Science = factory(root.Cosmos, root.Minds, root.Culture);
})(typeof self !== 'undefined' ? self : this, function (C, Mi, Cu) {
'use strict';
const clamp = C.clamp, r2 = x => Math.round(x * 100) / 100, DY = Mi.DY, val = (P, k) => P.cult[Mi.VALS.indexOf(k)], alive = P => P && !P.gone;
const fmt = n => Math.round(n).toLocaleString('en-US'), chance = (rng, perYear) => rng.next() < 1 - Math.exp(-DY * perYear);
const has = (civ, k) => !!(civ.finds && civ.finds.some(f => f.k === k));

// ---------------------------------------------------------------- the questions
// need: what must be known first (things people know, and earlier answers); yrs: how long a world of ten million takes;
// q: the question while it is open; t: what they showed; was: what everyone had been taught; so: what came of it
const FINDS = [
  { k: 'orbits', need: ['numbers', 'printing'], yrs: 900, q: 'Why does the sun not fall on us?', t: 'that their world is falling round its star, for ever, and never lands', was: 'the star was a lamp that had been hung there for them' },
  { k: 'germs', need: ['healing', 'science'], yrs: 700, q: 'What is a sickness made of?', t: 'that sickness is alive, and very small', was: 'sickness came of bad thoughts and worse water', so: 'Fewer die in plagues' },
  { k: 'deeptime', need: ['science'], yrs: 900, q: 'How old is all this?', t: 'how old their world is: billions of years, nearly all of them without anybody in it', was: 'the world was about as old as the oldest song' },
  { k: 'kin', need: ['science', 'deeptime'], yrs: 900, q: 'Where did we come from?', t: 'that every living thing on their world is a distant cousin of every other', was: 'each kind had been made on its own, and they had been made last' },
  { k: 'inherit', need: ['kin', 'power'], yrs: 900, q: 'Why do children look like that?', t: 'how a body is written down, and copied, and now and then misspelled', was: 'a child was mixed, like dye' },
  { k: 'atoms', need: ['power'], yrs: 700, q: 'What is the smallest piece of a thing?', t: 'that everything solid is mostly nothing', was: 'solid things were solid' },
  { k: 'beginning', need: ['power', 'orbits'], yrs: 1500, q: 'Has there always been a sky?', t: 'that everything there is was once in the same place, and has been moving apart ever since', was: 'the sky had always been there' },
  { k: 'dice', need: ['atoms', 'computing'], yrs: 1600, q: 'Can anything be known for certain?', t: 'that the smallest things do not make up their minds until someone looks', was: 'if you knew where everything was, you could know everything that would happen' },
  { k: 'bottle', need: ['atoms', 'computing'], yrs: 2600, late: 1, q: 'Can we make a star?', t: 'how to keep a small star alight in a bottle', was: 'it was always going to be forty years away', so: 'They need burn nothing any more' },
  { k: 'writebody', need: ['inherit', 'computing'], yrs: 2800, late: 1, q: 'Could it have been written differently?', t: 'how to change what a living body is told to be', was: 'what you were born as was the end of the matter', so: 'Their harvests take half as much out of the world, and hunger is rarer' },
  { k: 'stones', need: ['worlds'], yrs: 2400, late: 1, q: 'What is in the falling stones?', t: 'how to mine the stones that fall between the worlds', was: 'there was only as much metal as there was in the ground', so: 'New metal comes down out of the sky' },
  { k: 'stacked', need: ['bottle'], yrs: 2600, late: 1, q: 'Does food have to come from somewhere?', t: 'how to grow food in the dark, in towers, out of almost nothing', was: 'you could only eat what the world gave', so: 'The world can rest, and there is room for more of them' },
  { k: 'unmake', need: ['bottle', 'atoms'], yrs: 4200, late: 1, q: 'Where does a thing go, when it is thrown away?', t: 'how to take anything apart, right down to what it is made of, and use all of it again', was: 'rubbish was a kind of thing', so: 'Nothing they use is ever used up' },
  { k: 'sleep', need: ['writebody', 'space'], yrs: 3600, late: 1, q: 'Could someone who leaves also arrive?', t: 'how to sleep for a hundred years, and wake', was: 'those who left would never arrive, only their children would', so: 'The ones who board a ship are the ones who step off it' },
  { k: 'lightsail', need: ['bottle', 'stars'], yrs: 4600, late: 1, q: 'Why take the engine with you?', t: 'how to push a ship with nothing but light', was: 'a ship had to carry everything it would ever burn', so: 'Their ships cross in half the time' },
  { k: 'thought', need: ['computing', 'healing', 'inherit'], yrs: 5200, late: 1, q: 'What is a thought made of?', t: 'what a thought is made of, which was not what anyone had hoped', was: 'there was somebody in there, doing the thinking' },
  { k: 'weather', need: ['bottle', 'space'], yrs: 5200, late: 1, q: 'Can we put it back the way it was?', t: 'how to hold the weather of a whole world steady', was: 'weather was what happened to you', so: 'The heat of their old engines is being drawn back out of the air' },
  { k: 'breath', need: ['writebody', 'stars', 'stones'], yrs: 6400, late: 1, q: 'Could a dead world be taught?', t: 'how to teach a dead world to hold its breath', was: 'a world was alive or it was not', so: 'More of their ships find somewhere they can live in the open' },
  { k: 'oldage', need: ['writebody', 'thought'], yrs: 7600, late: 1, q: 'Do we have to?', t: 'why they grow old, and how to put it off', was: 'it was only fair', so: 'They live half as long again' },
  { k: 'listen', need: ['beginning', 'stars'], yrs: 5600, late: 1, q: 'Is anybody else asking this?', t: 'how to listen to every star in their galaxy at once. So far it is very quiet', was: 'somebody would have said something', so: 'Fewer of the places they have settled fall out of hearing' },
  { k: 'grain', need: ['dice', 'beginning', 'thought'], yrs: 8200, late: 1, deep: 1, q: 'What is all of it made on?', t: 'that the world has a grain: there is a smallest distance and a smallest moment, like the squares on a board, and nobody can say why there should be', was: 'you could always cut a thing in half', so: 'More of them begin to look at the world sideways' },
  { k: 'changed', need: ['grain', 'listen'], yrs: 9000, late: 1, deep: 1, q: 'Why those numbers?', t: 'that the numbers everything depends on have been changed, at least once, a very long time ago', was: 'the laws of the world were nobody\'s doing', so: 'Some of those who read it woke, and could not go back to sleep' },
];
const FN = Object.fromEntries(FINDS.map(f => [f.k, f]));
// what a finding changes, for the rest of the engine: read as civ.fx
function effects(civ) {
  const h = k => has(civ, k), fx = {};
  if (h('germs')) fx.sick = .6; if (h('writebody')) { fx.load = .6; fx.hunger = .5 } if (h('stacked')) { fx.load = (fx.load || 1) * .5; fx.feed = 1.12 }
  if (h('bottle')) fx.burn = 0; if (h('stones')) fx.dig = .5; if (h('unmake')) fx.dig = .02; if (h('stones') || h('unmake')) fx.ore = (h('stones') ? .3 : 0) + (h('unmake') ? .35 : 0);
  if (h('sleep')) fx.sleep = 1; if (h('lightsail')) fx.speed = 2.1; if (h('breath')) fx.open = 6; if (h('oldage')) fx.span = 1.4; if (h('listen')) fx.quiet = .3; if (h('weather')) fx.cool = 1;
  if (h('grain')) fx.wake = h('changed') ? 2.2 : 1.35;
  civ.fx = fx;
}
// what they were wrong about for a while: every age has some
const WRONG = ['that dreams were weather', 'that the deaf could hear stars', 'that a town had a temperature of its own, and was sickening for something', 'that there was a second, smaller sun behind the first', 'that very old people weighed less than they should', 'that all music was one note, slowed down', 'that children under six could see further than instruments', 'that metal got tired, and could be rested', 'that the left side of everything was older than the right'];

// ---------------------------------------------------------------- small inventions
const INV = [
  ['a net that lets the young ones out', 's', 'farming'], ['a weight for staying still in a strong current', 's', 'tools'], ['a door that keeps currents out and lets neighbours in', 's', 'building'], ['a harness for riding the deep tide home', 's', 'metal'], ['a shell that keeps a voice for a day', 's', 'power'], ['a street lamp that fish like', 's', 'power'], ['a bed that rocks the way open water does', 's', 'engines'],
  ['a plough that two people can pull without quarrelling', 'l', 'metal'], ['a stove that burns half as much', 'l', 'metal'], ['a boot that says when it is about to leak', 'l', 'computing'], ['a bridge that can be rolled up at night', 'l', 'wheel'], ['a gate that a goat cannot open', 'l', 'farming'], ['a roof that sings in the rain', 'l', 'building'],
  ['a toy that teaches counting, which the grown-ups kept taking', 'a', 'numbers'], ['paper that forgets what is written on it after a year', 'a', 'printing'], ['a medicine for being afraid', 'a', 'science'], ['a lamp that goes out when the last person falls asleep', 'a', 'power'], ['a map that corrects itself', 'a', 'computing'], ['a lock that can be talked round', 'a', 'computing'], ['a window that shows yesterday', 'a', 'computing'], ['a false arm that can feel heat', 'a', 'computing'],
  ['a machine that finds what you have lost, and is a little smug about it', 'a', 'computing'], ['a way of keeping bread for ten years', 'l', 'science'], ['a bell that only the person it is for can hear', 'a', 'power'], ['a cup that cannot be spilled', 'a', 'science'], ['a book that reads itself to the blind', 'a', 'computing'], ['an alarm for when a room has gone too quiet', 'a', 'power'], ['a cloth that mends its own holes', 'a', 'space'],
];
const FATE = [[8, 'It saved more lives than any war had taken', 'People cannot think how they managed before'], [6, 'There is one in every house', 'Its inventor gave it away, and was thought to be a fool, and was not', 'It made nobody rich and a great many people late', 'It is the first thing they lend to a new neighbour'],
  [4, 'It is used for something quite different now', 'It sells badly, and the people who have one will not stop talking about it', 'It was copied within a month, and the copies were better', 'It is given as a wedding present, and kept in a cupboard', 'The children understood it first'], [3, 'It was banned in two cities, for reasons nobody can now explain', 'It needed a second one to mend it'], [2, 'Nobody bought one', 'It frightened animals'], [1, 'It worked once', 'It has been going round and round in the same workshop ever since']];

// ---------------------------------------------------------------- what a people will not use
const REFUSE = [
  { k: 'computing', n: 'let a thinking machine decide anything about a person', why: 'it cannot be ashamed' }, { k: 'power', n: 'light their streets at night', why: 'the dark was there first' }, { k: 'engines', n: 'use an engine for anything that a person can do sitting down', why: 'they say that hurry is a kind of theft' },
  { k: 'flight', n: 'fly over a graveyard', why: 'the dead have earned the view' }, { k: 'printing', n: 'print the sayings of their faith', why: 'they are supposed to be told by someone, to someone' }, { f: 'writebody', n: 'change a child before it is born', why: 'nobody could ask it' }, { f: 'oldage', n: 'put off old age', why: 'somebody is waiting for the room' }, { f: 'sleep', n: 'sleep through a crossing', why: 'they think that whatever wakes up may not be the same person' }, { f: 'thought', n: 'look at a thought from the outside', why: 'there has to be one place left to be alone' },
];

// ---------------------------------------------------------------- resources: names in the sea, and on land
const RES = [
  { k: 'food', s: 'fish and reef-fruit', l: 'grain' }, { k: 'fibre', s: 'kelp cloth', l: 'timber' }, { k: 'stone', s: 'black rock', l: 'good stone', need: 'building' }, { k: 'metal', s: 'vent metal', l: 'iron', need: 'metal' }, { k: 'bright', s: 'bright metals', l: 'bright metals', need: 'power' },
  { k: 'salt', s: 'salt crystal', l: 'salt' }, { k: 'glass', s: 'clear sand', l: 'clear sand', need: 'metal' }, { k: 'heat', s: 'vent heat', l: 'coal', need: 'engines', off: 'bottle' }, { k: 'herbs', s: 'healing weeds', l: 'healing plants', need: 'healing' }, { k: 'dye', s: 'pearl and dye', l: 'dyes and spice', need: 'boats' },
];
const RN = Object.fromEntries(RES.map(r => [r.k, r])), rword = (P, k) => RN[k][P && P.sea ? 's' : 'l'];
const wants = (civ, P) => RES.filter(r => (!r.need || P.know.includes(r.need)) && !(r.off && has(civ, r.off)));

// ================================================================ a step
function start(ctx, civ) {
  if (civ.finds) return;
  civ.finds = []; civ.inv = []; civ.deals = [];
  // a world with a long history has answered the first questions already, so long ago that no one kept the names
  const known = k => civ.firsts[k] != null && civ.peoples.some(P => alive(P) && P.know.includes(k)), since = k => civ.t - civ.firsts[k];
  for (const f of FINDS) if (!f.late && f.need.every(n => Mi.KN[n] ? known(n) && since(n) > f.yrs * 2 : has(civ, n))) civ.finds.push({ k: f.k, y: null });
  const L = civ.land; if (L.rare == null) L.rare = +clamp(Math.exp(-(civ.firsts.computing != null && known('computing') ? since('computing') : 0) * 4e-5), .02, 1).toFixed(4);
  effects(civ);
}
function begin(rng, civ, P) {
  const c = P.cul, w = wants(civ, P).map(r => r.k); c.has = []; while (c.has.length < 2) { const k = rng.pick(w); if (!c.has.includes(k)) c.has.push(k) }
  const rest = w.filter(k => !c.has.includes(k) && k !== 'food'); c.lacks = rest.length ? rng.pick(rest) : null;
}
function tick(ctx) {
  const { rng } = ctx, civ = ctx.W.civ, live = civ.peoples.filter(P => alive(P) && P.cul); if (!live.length) return;
  start(ctx, civ);
  for (const P of live) if (!P.cul.has) begin(rng, civ, P);
  inquiry(ctx, civ, live);
  for (const P of live) { invent(ctx, civ, P); refuse(ctx, civ, P) }
  trade(ctx, civ, live);
  // what the findings do to the world itself
  const L = civ.land, fx = civ.fx || (effects(civ), civ.fx), eng = live.filter(P => P.know.includes('computing')).reduce((a, P) => a + P.pop, 0);
  if (eng) L.rare = +clamp(L.rare * Math.exp(-DY * 2e-5 * Math.sqrt(eng / 1e9) * (fx.dig == null ? 1 : fx.dig)), .002, 1).toPrecision(9);
  if (fx.ore) for (const k of ['ore', 'rare']) if (L[k] < fx.ore) L[k] = +(L[k] + (fx.ore - L[k]) * DY / 2500).toPrecision(9);
  if (fx.cool && civ.warmed > 0) civ.warmed = Math.round(civ.warmed * Math.exp(-DY / 600) * 1e4) / 1e4;
}
const say = (ctx, P, t, big) => Mi.say(ctx, t, P, !!big), line = (ctx, P, t, often) => { if (ctx.rng.next() < often) Mi.say(ctx, t, P, false) };

// ---------------------------------------------------------------- answering
const openTo = (civ, P, f) => f.need.every(n => Mi.KN[n] ? P.know.includes(n) : has(civ, n));
function inquiry(ctx, civ, live) {
  const { rng } = ctx, folk = live.filter(P => P.know.includes('printing')); if (!folk.length) return;
  const pop = folk.reduce((a, P) => a + P.pop, 0), pace = clamp(Math.pow(pop / 1e7, .22), .3, 2.6), school = P => civ.towns.some(t => t.people === P.id && !t.gone && t.inst.school), mind = P => Math.pow(Math.max(1, P.pop), .4) * (.3 + (val(P, 'cu') + 1) / 2) * (school(P) ? 1.6 : 1) * (P.cul.drive && P.cul.drive.k === 'wonder' ? 1.5 : 1) * (P.atWar ? .8 : 1);
  for (const f of FINDS) {
    if (has(civ, f.k) || civ.shut && civ.shut[f.k] > civ.t) continue; const can = folk.filter(P => openTo(civ, P, f)); if (!can.length || !chance(rng, pace / f.yrs / (f.late ? 3.2 : 1))) continue;
    const tot = can.reduce((a, P) => a + mind(P), 0); let v = rng.next() * tot, P = can[0]; for (const Q of can) { v -= mind(Q); if (v <= 0) { P = Q; break } }
    const b = Mi.notable(ctx, P, 'scholar', `showed ${f.t}`, false, f.late ? 5 : 3), old = rng.next() < .25;
    civ.finds.push({ k: f.k, y: civ.t, by: b.name, bid: b.id, people: P.id, pname: P.name }); effects(civ); P.exp.wonder++;
    const again = civ.lost && civ.lost.includes(f.k);
    say(ctx, P, `${b.name} of the ${P.name} showed ${f.t}. ${again ? 'It had been shown before, and lost, and nobody believed that either.' : `Until then, everybody had been taught that ${f.was}.`}${old ? ` ${b.name} was not thanked for it.` : ''}`, f.late);
    if (f.k === 'bottle') for (const Q of live) if (Q.know.includes('engines')) Q.clean = Q.clean || civ.t;
    if (f.k === 'grain') ctx.first('grain', `For the first time, beings found the grain of the world they live in: ${b.name} of the ${P.name}, on ${ctx.p.name}. They could not say why it should have one.`, 'found', true);
    if (f.k === 'changed') ctx.first('changed', `For the first time, beings worked out that the numbers their world depends on had been changed: ${b.name} of the ${P.name}, on ${ctx.p.name}. They did not know by whom.`, 'found', true);
  }
  // the Source does not leave some answers lying about for good
  const deep = civ.finds.filter(f => FN[f.k].deep && f.y != null && civ.t - f.y > 150).pop();
  if (deep && chance(rng, 1 / 3200)) {
    civ.finds = civ.finds.filter(f => f !== deep); (civ.shut = civ.shut || {})[deep.k] = civ.t + 1500; civ.lost = [...new Set((civ.lost || []).concat([deep.k]))]; effects(civ);
    say(ctx, null, `The experiment that ${deep.by} had made famous stopped working. Everyone who tried it now got a different number, a rounder one, and within a lifetime it was taught as an old mistake. The Source had gone back and tidied up.`, true);
  }
  // and every age is wrong about something
  if (chance(rng, 1 / 1500)) { const P = rng.pick(folk), y = 40 + Math.round(rng.next() * 260), b = Mi.notable(ctx, P, 'scholar', 'checked something that everyone knew, and it was not so', false, 2); line(ctx, P, `For ${fmt(y)} years the scholars of the ${P.name} had taught ${rng.pick(WRONG)}. ${b.name}, who was a student, checked.`, .9) }
}
function invent(ctx, civ, P) {
  const { rng } = ctx; if (!P.know.includes('tools') || !chance(rng, 1 / 1500 * (1 + val(P, 'cu') * .5 - val(P, 'tr') * .3))) return;
  const ok = INV.filter(([n, at, need]) => (at === 'a' || at === (P.sea ? 's' : 'l')) && P.know.includes(need) && !civ.inv.some(x => x.n === n)); if (!ok.length) return;
  const [n] = rng.pick(ok), g = Math.round(clamp(4.5 + rng.gauss() * 2, 1, 9)), fate = rng.pick((FATE.find(f => g >= f[0]) || FATE[FATE.length - 1]).slice(1)), b = Mi.notable(ctx, P, 'inventor', `invented ${n}`, false, g >= 7 ? 3 : 1);
  civ.inv.unshift({ n, by: b.name, people: P.id, pname: P.name, y: civ.t, g, fate }); if (civ.inv.length > 20) civ.inv.length = 20;
  line(ctx, P, `${b.name} of the ${P.name} invented ${n}. ${fate}.`, g >= 7 ? .9 : .35);
}
function refuse(ctx, civ, P) {
  const { rng } = ctx, c = P.cul;
  if (c.no) { if (chance(rng, 1 / 1800 * (1.2 - val(P, 'tr')))) { const n = REFUSE[c.no.i].n; c.no = null; line(ctx, P, `The young of the ${P.name} could not see any longer why they should not ${n}, and did.`, .6) } return }
  if (!chance(rng, 1 / 2600 * clamp(.4 + val(P, 'tr') + val(P, 'pi') * .7, .05, 2))) return;
  const ok = REFUSE.map((r, i) => [r, i]).filter(([r]) => r.k ? P.know.includes(r.k) : has(civ, r.f)); if (!ok.length) return;
  const [r, i] = rng.pick(ok); c.no = { i, y: civ.t }; line(ctx, P, `The ${P.name} decided that they would not ${r.n}: ${r.why}.`, .8);
}

// ---------------------------------------------------------------- having, lacking, buying and selling
function trade(ctx, civ, live) {
  const { rng } = ctx, by = id => live.find(P => P.id === id), war = (a, b) => civ.wars.some(w => !w.to && (w.a === a && w.b === b || w.a === b && w.b === a));
  for (const d of civ.deals.slice()) {
    const S = by(d.a), B = by(d.b), end = () => civ.deals.splice(civ.deals.indexOf(d), 1);
    if (!S || !B || B.cul.lacks !== d.r || !S.cul.has.includes(d.r)) { end(); continue }
    if (war(d.a, d.b)) { end(); B.mood = r2(clamp(B.mood - .15, -1, 1)); line(ctx, B, `The ${S.name} stopped selling ${rword(S, d.r)} to the ${B.name} when the war began. The ${B.name} had not kept any back.`, .3); continue }
    if (chance(rng, .01)) Mi.setRel(civ, d.a, d.b, Mi.rel(civ, d.a, d.b) + .04);
  }
  for (const P of live) {
    const c = P.cul;
    if (chance(rng, 1 / 4000)) {   // a seam runs out, or is found
      const w = wants(civ, P).map(r => r.k), i = Math.floor(rng.next() * c.has.length), old = c.has[i], nw = rng.pick(w.filter(k => !c.has.includes(k)).concat(w.length > 2 ? [] : w)); if (!nw || nw === old) continue;
      if (rng.next() < .5 && c.lacks === nw) { c.has[i] = nw; c.lacks = old === 'food' ? null : old; line(ctx, P, /fibre|herbs|dye/.test(nw) ? `The ${P.name} learned to raise their own ${rword(P, nw)}, after a thousand years of paying for it.` : `The ${P.name} found ${rword(P, nw)} at last, under a street they had walked along for a thousand years.`, .9) }
      else { c.has[i] = nw; if (c.lacks === nw || !c.lacks) c.lacks = old === 'food' ? null : old; line(ctx, P, rng.pick([`The last of the ${rword(P, old)} of the ${P.name} was sold. They had thought that there would always be more.`, `The ${rword(P, old)} of the ${P.name} gave out. It had paid for every street they had.`, `Nobody could tell the ${P.name} when they had begun to run short of ${rword(P, old)}, only that it was before anyone said so.`]), .5) }
    }
    if (c.lacks && !wants(civ, P).some(r => r.k === c.lacks)) c.lacks = null;
    if (!c.lacks || civ.deals.some(d => d.b === P.id)) continue;
    // someone who has it, and is not an enemy
    const S = live.filter(Q => Q !== P && Q.cul.has.includes(c.lacks) && !war(P.id, Q.id) && Mi.rel(civ, P.id, Q.id) > -.15).sort((a, b) => Mi.rel(civ, P.id, b.id) - Mi.rel(civ, P.id, a.id))[0];
    if (S && P.know.includes('boats') && chance(rng, .02)) { civ.deals.push({ a: S.id, b: P.id, r: c.lacks, y: civ.t }); Mi.setRel(civ, P.id, S.id, Mi.rel(civ, P.id, S.id) + .1); line(ctx, P, `The ${P.name}, who have no ${rword(P, c.lacks)}, began to buy it from the ${S.name}.`, .12) }
    else if (chance(rng, .0025)) { const qs = live.filter(Q => Q !== P && Q.cul.has.includes(c.lacks)), Q = qs.length ? rng.pick(qs) : null; if (Q) { Mi.setRel(civ, P.id, Q.id, Mi.rel(civ, P.id, Q.id) - .25); P.mood = r2(clamp(P.mood - .1, -1, 1)); line(ctx, P, rng.pick([`The ${P.name} have no ${rword(P, c.lacks)}, and the ${Q.name} have more than they can use. Everyone on both sides knows it.`, `The ${Q.name} would not sell ${rword(P, c.lacks)} to the ${P.name} that year, and would not say why.`, `A cart of ${rword(P, c.lacks)} went missing on the road of the ${Q.name}. The ${P.name} said that they knew nothing about it, all at once.`.replace(/A cart (.*) on the road of/, P.sea ? 'A net $1 from the stores of' : 'A cart $1 on the road of')]), .16) } }
  }
}
function restart(ctx) { const civ = ctx.W.civ; civ.finds = null; civ.inv = []; civ.deals = []; civ.fx = {}; civ.shut = null; civ.lost = null; if (civ.land) civ.land.rare = Math.max(civ.land.rare || 0, .6) }

// ================================================================ in words: how a people does things now
function how(P, civ) {
  const k = x => P.know.includes(x), h = x => has(civ, x), s = P.sea, first = list => (list.find(x => x[0]) || [0, ''])[1];
  return [
    ['Light', first([[h('bottle') && k('power'), 'as much as they like, from a star in a bottle'], [k('power'), s ? 'cold lamps, along every street' : 'electric lamps, along every street'], [k('engines'), s ? 'vent-lamps, lit at dusk' : 'gas lamps, lit at dusk'], [k('metal'), s ? 'glowing weed in glass jars' : 'oil lamps'], [k('fire'), s ? 'the glow of the vents' : 'firelight'], [1, s ? 'their own, and what comes down from above' : 'none, once it is dark']])],
    ['Power', first([[h('bottle') && k('computing'), 'small stars, kept in bottles'], [k('power') && P.clean, s ? 'the currents, and the heat of the vents' : 'wind, water and sunlight'], [k('power'), s ? 'gas from under the seabed, which they burn' : 'coal and oil, which they burn'], [k('engines'), s ? 'steam from the vents' : 'coal and steam'], [k('farming'), 'their own arms, and their animals'], [1, 'their own arms']])],
    ['Getting about', first([[k('worlds'), 'ships between the worlds; sealed craft at home'], [k('flight'), s ? 'craft that leave the water and come down again on the other side of the world' : 'by air'], [k('engines'), s ? 'engine boats, under the water' : 'by rail'], [k('wheel'), s ? 'the seabed roads, and carts drawn by great slow fish' : 'carts, on roads'], [k('boats'), s ? 'the great currents, if you can catch one' : 'boats'], [1, s ? 'swimming' : 'on foot']])],
    ['Talking far off', first([[k('space'), 'at once, with anyone on the world'], [k('power'), 'voices on wires, and in the air'], [k('printing'), 'printed news, a few days old'], [k('writing'), 'letters'], [1, s ? 'a song, passed from town to town' : 'someone who can run']])],
    ['Work', first([[k('computing') && h('unmake'), 'machines that make anything, out of anything'], [k('computing'), 'thinking machines do the counting, and more than the counting'], [k('engines'), 'engines, and long rooms full of people minding them'], [k('metal'), 'metal tools, and trades handed down'], [k('tools'), 'stone and shell tools, made by whoever needs one'], [1, 'by hand']])],
    ['The sick', first([[h('writebody') && k('healing'), 'mended from the inside, by changing what the body is told'], [h('germs') && k('healing'), 'medicines that work, and clean hands'], [k('healing'), 'healers, herbs, and a good deal of hope'], [1, 'somebody sits with them']])],
    ['Food', first([[h('stacked') && k('power'), 'grown in towers, in the dark'], [k('engines'), s ? 'reef farms a day across, worked by machines' : 'fields a day across, worked by machines'], [k('farming'), s ? 'reef gardens and kept fish' : 'fields and flocks'], [1, s ? 'what they can catch' : 'what they can find']])],
  ];
}
const refusal = P => P.cul && P.cul.no ? REFUSE[P.cul.no.i] : null;
// the questions open now: what is needed is known, and nobody has answered it yet
function open(civ) { const live = civ.peoples.filter(P => alive(P)); return FINDS.filter(f => civ.finds && !has(civ, f.k) && live.some(P => P.know.includes('printing') && openTo(civ, P, f))) }
Cu.parts.push({ tick, restart });
return { tick, restart, effects, how, open, refusal, has, rword, FINDS, FN, RES, INV, REFUSE };
});
