// Tests for minds: peoples, towns, faiths, wars and notable lives. Run: node tests/minds.test.js
// Created by Ryan Yorke.
const C = require('../engine/cosmos.js'), L = require('../engine/life.js'), Mi = L.Minds;
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && !isFinite(x)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };
const NW = Mi.SEES.length * Mi.CHOICES.length;

// a world's minds make sense on their own
function checkCiv(E, key, label) {
  const W = E.plugins[0].worlds[key], civ = W.civ, now = E.M.year, probs = [], no = why => probs.push(why);
  const peoples = new Map(civ.peoples.map(P => [P.id, P])), regions = new Set(W.regions.map(r => r.id)), live = civ.peoples.filter(P => !P.gone);
  if (bad(civ).length) no(`broken numbers at ${bad(civ).slice(0, 3).join(' ')}`);
  const names = new Set();
  for (const P of live) {
    if (names.has(P.name)) no(`two living peoples named ${P.name}`); names.add(P.name);
    if (!(P.pop >= 1) || P.pop !== Math.round(P.pop)) no(`the ${P.name} number ${P.pop}`);
    if (!P.regs.length || P.regs.some(r => !regions.has(r))) no(`the ${P.name} live in no region, or one that is gone`);
    if (P.cult.length !== 6 || P.cult.some(v => v < -1 || v > 1)) no(`the ${P.name}'s values are out of range`);
    for (const k of P.know) { const K = Mi.KN[k]; if (!K) no(`the ${P.name} know something unknown: ${k}`); else if (K.needs.some(n => !P.know.includes(n))) no(`the ${P.name} know ${k} without what it needs`) }
    if (P.faith != null && !civ.faiths.some(f => f.id === P.faith)) no(`the ${P.name} keep a faith that is not recorded`);
    if (P.leader != null && !civ.beings.some(b => b.id === P.leader)) no(`the ${P.name} are led by someone not living`);
    if (!W.sp.some(s => s.id === P.sp && s.mind)) no(`the ${P.name} belong to no living minded kind`);
  }
  const townNames = new Set();
  for (const t of civ.towns) {
    const P = peoples.get(t.people);
    if (!P) { no(`${t.name} belongs to a people not recorded`); continue }
    if (t.gone) continue;
    if (P.gone) no(`${t.name} still stands, but the ${P.name} are gone`);
    if (townNames.has(t.name)) no(`two towns named ${t.name}`); townNames.add(t.name);
    if (!(Math.abs(t.lat) <= 90 && Math.abs(t.lon) <= 180)) no(`${t.name} is off the map`);
    if (!(t.pop >= 0)) no(`${t.name} has ${t.pop} beings`);
  }
  const ids = new Set();
  for (const b of civ.beings.concat(civ.lives)) {
    if (ids.has(b.id)) no(`${b.name} is recorded twice`); ids.add(b.id);
    if (!peoples.has(b.people)) no(`${b.name} belongs to a people not recorded`);
    if (b.mind.w.length !== NW || b.mind.v.length !== 6 || b.mind.v.some(v => v < -1 || v > 1) || b.mind.w.some(v => v < -3 || v > 3)) no(`${b.name}'s mind is malformed`);
    if (b.born > now + 1 || (b.died && b.died < b.born)) no(`${b.name} was born ${b.born} and died ${b.died}`);
    for (let i = 1; i < b.deeds.length; i++) if (b.deeds[i].y < b.deeds[i - 1].y) { no(`${b.name}'s life story is out of order`); break }
    if (b.died && b.died - b.born > 140) no(`${b.name} lived ${b.died - b.born} years`);
  }
  for (const b of civ.beings) if (b.died) no(`${b.name} died but is counted among the living`);
  for (const w of civ.wars) {
    if (w.a === w.b) no('a people at war with itself');
    if (!w.to && (!peoples.get(w.a) || !peoples.get(w.b) || peoples.get(w.a).gone || peoples.get(w.b).gone)) no('a war still fought by a people that is gone');
  }
  for (const k of Object.keys(civ.rel || {})) for (const id of k.split('-').map(Number)) if (!peoples.has(id)) no(`relations kept with a people not recorded (${k})`);
  if (!(civ.warmed >= 0 && civ.warmed <= 12)) no(`warmed by ${civ.warmed} K`);
  if (civ.chron.length > 160 || civ.lives.length > 150) no('the story or the remembered lives grew past their limits');
  ok(!probs.length, `${label}: ${live.length} peoples, ${Math.round(live.reduce((a, P) => a + P.pop, 0)).toLocaleString('en-US')} beings, ${civ.towns.filter(t => !t.gone).length} towns, ${civ.faiths.length} faiths, ${civ.beings.length} notables, all of it makes sense ${probs.slice(0, 4).join('; ')}`);
  return W;
}

// one universe, from its first minds onwards
const E = C.create(); E.start({ seed: 20261217, launched: 1 });
while (E.M.stage < 2 && E.M.year < 8e9) E.advanceYears(5e6);
ok(E.M.stage === 2 && E.M.firstMinds, `the first minds arose at ${(E.M.firstMinds.year / 1e9).toFixed(2)} Gyr: the ${E.M.firstMinds.species} of ${E.M.firstMinds.name}`);
const key = 'u1/' + E.M.firstMinds.p;
{
  const W = E.plugins[0].worlds[key];
  ok(W.civ && W.civ.peoples.length === 1 && W.civ.towns.length >= 1 && W.civ.beings.length >= 1, `their first people: the ${W.civ.peoples[0].name}, with ${W.civ.towns.length} town and a leader, ${W.civ.beings[0].name}`);
}
let slow = 0;
for (let y = 3000; y <= 18000; y += 3000) {
  for (let k = 0; k < 3; k++) { const t = Date.now(); E.advanceYears(1000); slow = Math.max(slow, Date.now() - t) }
  checkCiv(E, key, `+${y.toLocaleString('en-US')} years`);
}
ok(slow < 3000, `the slowest thousand years took ${slow} ms`);
{
  const W = E.plugins[0].worlds[key], civ = W.civ, p = E.univ.u1.galaxies.flatMap(G => G.systems).flatMap(S => S.planets).find(q => q.id === E.M.firstMinds.p);
  const sum = Mi.summary(civ);
  ok(p.life && p.life.civ && p.life.civ.peoples === sum.peoples && p.life.civ.pop === sum.pop, `the planet's summary is up to date: ${sum.peoples} peoples, age of ${sum.age}`);
  ok(civ.chron.length > 5 && civ.lives.length > 5, `their story has ${civ.chron.length} lines and ${civ.lives.length} remembered lives`);
  const b = civ.lives.slice().sort((a, c) => (c.fame || 0) - (a.fame || 0))[0];
  ok(b.deeds.length >= 3 && /^was born/.test(b.deeds[0].t) && Mi.valueWords(b.mind.v, 3).length >= 1 && Mi.CHOICES.map(c => ({ war: 'war', peace: 'peace', trade: 'trade', explore: 'exploring', build: 'building', teach: 'teaching' })[c]).includes(Mi.leaning(b.mind)), `the most remembered life: ${b.name}, ${b.role} of the ${b.pname}, ${b.deeds.length} deeds, ${Mi.valueWords(b.mind.v, 3).join(', ')}, leaning to ${Mi.leaning(b.mind)}`);
  ok(civ.beings.concat(civ.lives).some(x => x.mind.xp > 0), 'notable minds learn from how their choices turn out');
  const size = JSON.stringify(civ).length;
  ok(size < 600000, `the record of their minds is ${(size / 1e3).toFixed(0)} KB`);
  ok(Mi.townWord(300) === 'camp' && Mi.townWord(2e6) === 'great city' && Mi.ageOf({ know: ['language'] }) === 'speech', 'words for towns and ages');
}
// the record: read back it is unchanged, and two reloads carry on exactly the same way
{
  const rec = JSON.stringify(E.pack()), A = C.create(), B = C.create(); A.unpack(JSON.parse(rec)); B.unpack(JSON.parse(rec));
  const again = A.pack(), was = JSON.parse(rec); again.meta.savedAt = was.meta.savedAt = 0;
  ok(JSON.stringify(again.worlds[key]) === JSON.stringify(was.worlds[key]), 'the record of minds reads back unchanged');
  A.advanceYears(3000); B.advanceYears(3000);
  ok(JSON.stringify(A.pack().worlds[key]) === JSON.stringify(B.pack().worlds[key]), 'a reloaded world of minds always carries on the same way');
  checkCiv(A, key, 'after a reload');
}
// a world that has gone still, with one vast people filling the land, the rest down to a last few beside them, and
// all of them friends for good, doesn't stay that way
{
  const F = C.create(); F.unpack(JSON.parse(JSON.stringify(E.pack())));
  const civ = F.plugins[0].worlds[key].civ, all = civ.peoples.filter(P => !P.gone).sort((a, b) => b.pop - a.pop), top = all[0], live = all.filter(P => P.sp === top.sp);
  const know = ['language', 'tools', 'art', 'fire', 'farming', 'boats', 'building', 'writing', 'wheel', 'numbers', 'healing', 'metal', 'sails', 'printing', 'science', 'engines', 'power', 'flight', 'computing', 'space', 'worlds', 'stars'];
  for (const P of live) { P.know = know.slice(); P.regs = top.regs.slice(); P.faith = top.faith; P.atWar = 0; P.born -= 5000; if (P !== top) { P.pop = 63; P.start = 20 } }
  top.pop = 2e10; top.start = 2e9;
  for (const t of civ.towns) if (!t.gone) t.inst = { school: 3, heal: 3, store: 3 };   // (granaries and hospitals keep the last few alive, and stuck)
  for (const w of civ.wars) if (!w.to) { w.to = Math.round(F.M.year); w.how = 'peace' }
  const one = civ.faiths.find(f => f.id === top.faith) || civ.faiths[0]; one.tenets = [{ v: 'co', d: 1, t: 'share what you have' }, { v: 'ma', d: -1, t: 'never draw the first blade' }]; civ.faiths = [one];
  for (const P of live) { P.faith = one.id; P.cult[Mi.VALS.indexOf('co')] = .6; P.cult[Mi.VALS.indexOf('ma')] = -.6 }   // (and one gentle faith keeps the peace)
  for (const P of live) for (const Q of live) if (P.id < Q.id) civ.rel[P.id + '-' + Q.id] = 1;
  F.advanceYears(6000);
  const at = checkCiv(F, key, 'a still world, 6,000 years on').civ.peoples.filter(P => !P.gone && P.sp === top.sp), few = at.filter(P => P.pop < 500).length;
  ok(few <= at.length / 3, `a world gone still stirs again: of ${at.length} peoples, ${few} are down to a last few`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
