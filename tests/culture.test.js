// Tests for culture, science and resources: ways of building, harvest, arts, games, what a people longs for, its ships,
// what a world has found out, and who sells what to whom.
// Run: node tests/culture.test.js
// Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.
const C = require('../engine/cosmos.js'), L = require('../engine/life.js'), Mi = L.Minds, Cu = require('../engine/culture.js'), Sc = require('../engine/science.js');
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && !isFinite(x)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };

function check(civ, label) {
  const probs = [], no = t => probs.push(t), live = civ.peoples.filter(P => !P.gone), now = civ.t;
  if (bad(civ).length) no(`broken numbers at ${bad(civ).slice(0, 3)}`);
  if (JSON.stringify(civ).includes('undefined') || civ.chron.some(c => /undefined|NaN|null|\[object/.test(c.t))) no(`a broken line: ${(civ.chron.find(c => /undefined|NaN|null|\[object/.test(c.t)) || {}).t}`);
  if (!civ.land || ['ore', 'fuel', 'live'].some(k => !(civ.land[k] >= 0 && civ.land[k] <= 1))) no('what is left of the world is out of range');
  for (const P of live) {
    const W = Cu.ways(P); if (!W) { no(`the ${P.name} have no ways`); continue }
    if (!W.play || !W.fest || !W.drive || !W.drive.why) no(`the ${P.name} are missing a game, a festival or a longing`);
    const m = Cu.matOf(P); if (!m || (m.at === 's') !== !!P.sea || (m.need && !P.know.includes(m.need))) no(`the ${P.name} build in something they could not have`);
    for (const a of P.cul.arts) { const A = Cu.artOf(a.k); if (!A || !P.know.includes(A.need) || (A.at !== 'a' && (A.at === 's') !== !!P.sea)) no(`the ${P.name} keep an art they could not have: ${a.k}`) }
    if (P.cul.arts.length > 4 || new Set(P.cul.arts.map(a => a.k)).size !== P.cul.arts.length) no(`the ${P.name}'s arts are counted twice, or too many`);
  }
  if (!(civ.land.rare >= 0 && civ.land.rare <= 1)) no('the bright metals are out of range');
  const found = new Set(); for (const f of civ.finds) { const F = Sc.FN[f.k]; if (!F || found.has(f.k)) no(`found twice, or unknown: ${f.k}`); if (!F.deep && F.need.some(n => Sc.FN[n] && !Sc.FN[n].deep && !civ.finds.some(x => x.k === n))) no(`${f.k} was found before what it needs`); found.add(f.k) }
  for (const P of live) { if (!P.cul.has || P.cul.has.length !== 2 || P.cul.has[0] === P.cul.has[1] || P.cul.has.includes(P.cul.lacks)) no(`what the ${P.name} have and lack makes no sense`); if (Sc.how(P, civ).some(([a, t]) => !t)) no(`the ${P.name} have no way of doing something`) }
  for (const d of civ.deals) { const S = live.find(P => P.id === d.a), B = live.find(P => P.id === d.b); if (S && B && !S.cul.has.includes(d.r) && civ.t - d.y > 10 && d.r !== B.cul.lacks) no(`the ${S.name} sell what they do not have`) }
  for (const w of civ.works) if (!w.t || !w.by || w.y > now || (w.lost && w.lost < w.y)) no(`a work is malformed: ${w.t}`);
  for (const v of civ.ships) if (!(v.eta > v.y) || v.d / (v.eta - v.y) > .34) no(`${v.n} is faster than a ship can be`);
  for (const s of civ.stars) {
    if (!s.old && s.left != null && Math.hypot(...s.at) / (s.y - s.left) > 1 && s.from == null) no(`${s.set} was reached faster than light`);
    if (s.end ? s.pop !== 0 : !(s.pop >= 1 && s.pop <= s.max * 1.01)) no(`${s.set} holds ${s.pop}`);
    if (s.news && s.news.y < s.y + s.ly - 1) no(`word of ${s.set} came home faster than light`);
  }
  if (civ.stars.filter(s => !s.end).length + civ.ships.length > Cu.MAX_STARS || civ.works.length > 70 || civ.wonders.length > 24) no('the record grew past its limits');
  ok(!probs.length, `${label}: ${live.length} peoples, ${civ.works.length} works, ${civ.wonders.length} great works, ${civ.stars.filter(s => !s.end).length} stars settled, ${civ.sent} ships sent, ${civ.finds.length} questions answered, ${civ.deals.length} buying from another; all of it makes sense ${probs.slice(0, 4).join('; ')}`);
}

const E = C.create(); E.start({ seed: 20261217, launched: 1 });
while (E.M.stage < 2 && E.M.year < 8e9) E.advanceYears(5e6);
const key = 'u1/' + E.M.firstMinds.p, W = E.plugins[0].worlds[key];
E.advanceYears(500);
ok(W.civ.land && W.civ.land.live > .9 && W.civ.land.ore === 1 && !W.civ.stars.length, 'a young people starts with a whole world, and with ways of its own');
for (let y = 6000; y <= 48000; y += 6000) { E.advanceYears(6000); check(W.civ, `+${y.toLocaleString('en-US')} years`) }
const civ = W.civ, chron = () => civ.chron.map(c => c.t).join('\n');
ok(new Set(civ.peoples.filter(P => !P.gone).map(P => P.cul.build.m + P.cul.build.f)).size >= Math.min(3, civ.peoples.filter(P => !P.gone).length), 'peoples do not all build alike');

// give one world everything it needs to know, and see where it goes
for (const P of civ.peoples.filter(P => !P.gone)) { P.know = Mi.KNOW.map(k => k.k); P.cul.drive = { k: 'wonder', s: 1, y: null, why: 'someone asked' } }
for (const k of Mi.KNOW) civ.firsts[k.k] = civ.firsts[k.k] || civ.t;
for (let i = 0; i < 6; i++) { E.advanceYears(2500); check(W.civ, `with ships, +${((i + 1) * 2500).toLocaleString('en-US')} years`) }
if (civ.sent) {
  ok(civ.ships.concat(civ.stars).every(s => s.old || s.why), 'every ship left for a reason');
  ok(E.M.chron.concat(E.univ.u1.chron).some(c => /set out between the stars/.test(c.t) && /Their reason: /.test(c.t)), 'and the first of them is told, with why');
}
// give them long enough, and they get close to the grain of it
for (const f of Sc.FINDS) if (!Sc.has(civ, f.k) && !f.deep) civ.finds.push({ k: f.k, y: civ.t, by: 'Someone', people: null, pname: 'them' });
for (let i = 0; i < 90 && !Sc.has(civ, 'grain') && !(civ.lost || []).length; i++) E.advanceYears(1000);
ok(Sc.has(civ, 'grain') || (civ.lost || []).length, 'a world that has answered everything else finds the grain of the world');
check(W.civ, 'after it');
// the end of a cycle takes what they made, but leaves a trace
{ const made = civ.works.filter(w => !w.lost).length, ctx = { W, p: {} }; Cu.restart(ctx); ok(!civ.works.length && !civ.stars.length && civ.relics.length === Math.min(6, made) && civ.land.live === 1 && civ.peoples.every(P => !P.cul), 'when a cycle ends the works are lost, but a few lie waiting to be dug up'); E.advanceYears(500); check(W.civ, 'after it') }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
