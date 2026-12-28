// Tests for control and resistance: the Source, Keepers, the awakened, the refuge, the Keymaker, doors, exiles,
// the rogue, and the One. Run: node tests/control.test.js
// Created by Ryan Yorke.
const C = require('../engine/cosmos.js'), L = require('../engine/life.js'), K = require('../engine/control.js'), Mi = L.Minds;
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && !isFinite(x)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };
const ctlOf = E => E.plugins.find(p => p.name === 'control');
const planets = U => { const o = {}; for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) o[p.id] = p; return o };

// the hidden side of every universe makes sense on its own
function check(E, label) {
  const c = ctlOf(E).ctl, probs = [], no = why => probs.push(why);
  if (bad(c).length) no(`broken numbers at ${bad(c).slice(0, 3).join(' ')}`);
  let kms = 0, alive = 0;
  for (const [id, X] of Object.entries(c.u)) {
    const U = E.univ[id]; if (!U) { no(`control kept for a universe that is gone: ${id}`); continue }
    const pp = planets(U), realNow = E.M.launched + C.realSeconds(E.M, E.M.year) * 1000;
    if (X.one != null) { const O = c.ones.find(o => o.id === X.one); if (!O || O.end) no(`${id}: its One is ended or missing`); else alive++ }
    if (c.ones.filter(o => o.u === id && !o.end).length > 1) no(`${id}: two Ones alive at once`);
    for (const d of X.doors) for (const end of [d.a, d.b].filter(Boolean)) {
      if (!pp[end.p]) no(`${id}: door ${d.id} stands on a world not in its universe`);
      if (!(Math.abs(end.lat) <= 90 && Math.abs(end.lon) <= 180)) no(`${id}: door ${d.id} is off the map`);
    }
    if (X.src.door && !pp[X.src.door.p]) no(`${id}: the door of the Source is on a world not in its universe`);
    for (let i = 1; i < X.plan.length; i++) if (X.plan[i].real < X.plan[i - 1].real) { no(`${id}: door uses planned out of order`); break }
    if (X.plan.some(it => it.real < realNow - 1000)) no(`${id}: a planned door use was left behind`);
    if (X.plan.some(it => !X.doors.some(d => d.id === it.door))) no(`${id}: a door use planned for a door that doesn't exist`);
    const aw = X.awake.filter(a => !a.died);
    if (aw.length > 80) no(`${id}: ${aw.length} awakened`);
    if (X.awake.some(a => !(a.skill >= 0 && a.skill <= 1) || (a.died && !a.how))) no(`${id}: an awakened life is malformed`);
    if (aw.length >= 2 && !X.refuge) no(`${id}: awakened with no refuge`);
    if (X.keepers.some(k => !['active', 'serving', 'exile', 'rogue', 'gone', 'recalled', 'rogue-copy'].includes(k.state))) no(`${id}: a Keeper in an unknown state`);
    if (X.rogue && !X.keepers.some(k => k.id === X.rogue.id && k.state === 'rogue')) no(`${id}: the rogue is not among the Keepers`);
    if (X.keymaker && !X.keymaker.died) { kms++; if (c.km !== id) no(`${id}: its Keymaker is not the multiverse's one Keymaker`) }
  }
  if (kms > 1) no(`${kms} Keymakers alive at once`);
  if (c.km && !(c.u[c.km] && c.u[c.km].keymaker && !c.u[c.km].keymaker.died)) no('the multiverse points at a Keymaker who is gone');
  if ((alive > 0) !== (E.M.stage === 3)) no(`the clock is at stage ${E.M.stage} with ${alive} Ones alive`);
  for (const O of c.ones) {
    for (let i = 1; i < O.deeds.length; i++) if (O.deeds[i].y < O.deeds[i - 1].y) { no(`${O.name}'s life story is out of order`); break }
    if (O.end && O.end.y < O.born) no(`${O.name} ended before being born`);
    if (O.woke != null && O.woke < O.born) no(`${O.name} woke before being born`);
  }
  ok(!probs.length, `${label}: ${Object.keys(c.u).length} universe(s) watched, ${c.ones.length} Ones so far, ${Object.values(c.u).reduce((a, X) => a + X.awake.filter(x => !x.died).length, 0)} awakened, all of it makes sense ${probs.slice(0, 4).join('; ')}`);
}

// one universe from its big bang to its first minds, then on at the pace of minds
const E = C.create(); E.start({ seed: 20261217, launched: 1 });
while (E.M.stage < 2 && E.M.year < 8e9) E.advanceYears(5e6);
ok(E.M.stage === 2, `the first minds arose at ${(E.M.year / 1e9).toFixed(2)} Gyr`);
E.advanceYears(1000);
{
  const X = ctlOf(E).ctl.u.u1;
  ok(X && X.src.door && X.keepers.some(k => k.state === 'active') && X.doors.some(d => d.kind === 'backdoor') && X.pockets.length, `the Source settled in: a door (${X.src.door.looks}), ${X.keepers.length} Keepers, ${X.doors.length} doors and hidden spaces`);
}
let slow = 0, y0 = E.M.year;
while (E.M.year - y0 < 20000) {
  const t = Date.now(); E.advanceYears(E.M.stage === 3 ? 1 : 1000); slow = Math.max(slow, Date.now() - t);
  if (Math.floor((E.M.year - y0) / 5000) !== Math.floor((E.M.year - y0 - (E.M.stage === 3 ? 1 : 1000)) / 5000)) check(E, `+${Math.round(E.M.year - y0).toLocaleString('en-US')} years`);
}
ok(slow < 4000, `the slowest step took ${slow} ms`);
{
  const X = ctlOf(E).ctl.u.u1;
  ok(X.stats.glitches > 10 && X.stats.woke > 0, `glitches (${X.stats.glitches}) woke ${X.stats.woke} beings`);
  ok(X.stats.uses > 0 && X.used.length > 0 && X.used.every(u => typeof u.t === 'string'), `doors were used ${X.stats.uses} times, and the uses are told`);
  ok(X.src.ver > 1, `the Keepers have had ${X.src.ver} versions`);
}
// a One's life, lived at a year every ten minutes
{
  const c = ctlOf(E), X = c.ctl.u.u1;
  while (c.ctl.ones.some(o => !o.end)) E.advanceYears(1);   // let any One living now, in any universe, finish their life first
  if (E.M.stage === 3) E.advanceYears(1);
  const n0 = c.ctl.ones.length, shifts0 = E.M.shifts.length;
  c.summon(E.univ.u1); E.advanceYears(E.M.stage === 3 ? 1 : 1000);
  const O = c.ctl.ones[n0];
  ok(O && X.one === O.id && E.M.stage === 3 && E.M.shifts.length === shifts0 + 1, `a One was born: ${O && O.name} of the ${O && O.pname}, and the clock slowed to a year every ten minutes`);
  const real0 = E.M.launched + C.realSeconds(E.M, E.M.year) * 1000, ya = E.M.year;
  let years = 0; while (!O.end && years < 1000) { E.advanceYears(1); years++ }   // (one whose power reaches far can live six times as long as its kind)
  ok(O.end && E.M.stage === 2, `${O.name}'s life ended after ${years} years (${O.end && O.end.how}: ${O.end && O.end.t}), and the clock returned to the pace of minds`);
  const realSpan = (E.M.launched + C.realSeconds(E.M, E.M.year) * 1000 - real0) / 60000;
  ok(Math.abs(realSpan - (E.M.year - ya) * 10) < 15, `their ${Math.round(E.M.year - ya)} years took ${Math.round(realSpan)} real minutes`);
  ok(O.deeds.length > 3 && /^was born/.test(O.deeds[0].t) && O.power.length > 0 && O.v.length === 6, `their record: ${O.deeds.length} lines, values ${O.v0.map(v => v.toFixed(1)).join(' ')} → ${O.v.map(v => v.toFixed(1)).join(' ')}`);
  ok(E.M.marks.some(m => m.k === 'one') && E.M.marks.some(m => m.k === 'oneend'), 'their birth and the end of their life are marked on the multiverse');
  check(E, 'after their life');
}
// a One whose power has grown far: the Source fears them, and stops holding back
{
  const c = ctlOf(E);
  while (c.ctl.ones.some(o => !o.end)) E.advanceYears(1);
  if (E.M.stage === 3) E.advanceYears(1);
  // (if a One before has rewritten the Source, it fears no one: for this, it is as it was)
  const X0 = c.ctl.u.u1; if (X0.src.rewritten) { ok(true, `the Source had been rewritten by ${X0.src.rewritten.by}; for this test it is as it was before`); delete X0.src.rewritten; X0.truce = 0; X0.src.life = .7 }
  const n0 = c.ctl.ones.length; c.summon(E.univ.u1); E.advanceYears(E.M.stage === 3 ? 1 : 1000);
  const O = c.ctl.ones[n0];
  // (awake for years already, their reach their galaxy, with hundreds of Keepers unmade behind them)
  O.tau = 8; O.woke = Math.round(E.M.year - 15 * O.tau); O.born = O.woke - 30; O.deeds[0].y = O.born;
  Object.assign(O, { phase: 'awake', lp: 15, reach: 2, reachMax: 2, unmade: 300, hunted: O.woke, span: 400, next: Math.round(E.M.year + 1) });
  let years = 0; const steps = new Set();
  while (!O.end && years < 160) { E.advanceYears(1); years++; if (O.fear) steps.add(O.fear.step); if (O.asleep) steps.add('asleep') }
  const top = Math.max(...[...steps].filter(s => typeof s === 'number')), said = re => O.deeds.some(d => re.test(d.t));
  const seen = ['against them alone', 'whole of .* at once', 'Harrows', 'two doors', 'gave themselves up', 'refused, and chose', 'turn everything it had against', 'taken in a single night', 'rewrote them into an ordinary life', 'rewrote the Source itself'].filter(w => said(new RegExp(w)));
  ok(top >= 3 && said(/against them alone/), `the Source feared ${O.name} (a threat of ${O.threat}) and stopped holding back, as far as step ${top}: ${seen.join('; ')}${O.end ? `; their life ended: ${O.end.t}` : ''}`);
  const firsts = {}; for (const o of c.ctl.ones) for (const d of o.deeds) if (/for the first time/.test(d.t)) firsts[o.id + d.t] = (firsts[o.id + d.t] || 0) + (d.n || 1);
  ok(Object.values(firsts).every(n => n === 1), `no One's record tells the same first time twice (${Object.keys(firsts).length} first times told)`);
  // a One's choices are its own: what it can think of doing comes from what it has come to understand
  const I = (O.mind || {}).ideas || {};
  ok(Object.keys(I).length >= 3 && O.mind.aim, `${O.name} came to understand ${Object.keys(I).length} things (${Object.keys(I).join(', ')}), and chose by them`);
  const X = c.ctl.u.u1, wrong = [];
  for (const o of c.ctl.ones) {
    const J = (o.mind || {}).ideas || {}, at = re => (o.deeds.find(d => re.test(d.t)) || {}).y;
    const rw = at(/^rewrote the Source itself|^took neither door/), sp = at(/^set out to speak with the Source|^spoke (with|to) the Source/), mk = at(/^worked with the Source to will/);
    if (rw != null && !(J.rewritable && J.rewritable.y <= rw)) wrong.push(`${o.name} rewrote or went for the Source without understanding it could be`);
    if (sp != null && !(J.alive && J.alive.y <= sp)) wrong.push(`${o.name} spoke to the Source without understanding it could be spoken to`);
    if (mk != null && !(J.making || o.dealt)) wrong.push(`${o.name} made a universe without understanding one could be made`);
    if (J.universes && E.M.universes.length < 2) wrong.push(`${o.name} believed in other universes, and there were none`);
    if (J.cycles && !X.src.won) wrong.push(`${o.name} believed the Source had wiped out life before, and it never had`);
  }
  ok(!wrong.length, `no One did what it had not come to understand it could, or believed what was not true${wrong.length ? ': ' + wrong.join('; ') : ''}`);
  check(E, 'after a One the Source feared');
}
// a rogue has something of the One in it, and to end it costs them: they are asked, and whatever they answer is so
{
  const c = ctlOf(E), born = () => {
    while (c.ctl.ones.some(o => !o.end)) E.advanceYears(1);
    if (E.M.stage === 3) E.advanceYears(1);
    const X = c.ctl.u.u1; if (X.src.rewritten) { delete X.src.rewritten; X.src.life = .7 } X.truce = 0;
    const n0 = c.ctl.ones.length; c.summon(E.univ.u1); E.advanceYears(E.M.stage === 3 ? 1 : 1000);
    const O = c.ctl.ones[n0]; O.tau = 8; O.woke = Math.round(E.M.year - 9 * O.tau); O.born = O.woke - 30; O.deeds[0].y = O.born;
    return Object.assign(O, { phase: 'awake', lp: 9, reach: 1, reachMax: 1, hunted: O.woke, span: 300, loved: 'Someone', next: Math.round(E.M.year + 1) });
  };
  const rogue = (O, copies) => { const X = c.ctl.u.u1, k = { id: X.nid++, name: 'Testrogue', ver: 2, state: 'rogue', made: O.woke, deeds: [] }; X.keepers.push(k); X.rogue = { id: k.id, name: k.name, since: Math.round(E.M.year), copies, hosts: 0, of: O.id } };
  const said = (O, re) => O.deeds.some(d => re.test(d.t)), run = (O, until, most) => { let y = 0; while (!O.end && !until() && y < most) { E.advanceYears(1); y++ } return y };
  let O = born(); rogue(O, 5000); let y = run(O, () => false, 220), X = c.ctl.u.u1;
  ok(said(O, /^learned what the rogue Testrogue was: something of them/) && O.end && !X.rogue && (O.paid ? O.paid.k === 'self' && O.end.how === 'balanced' : O.unpaid === 2), `the rogue ended only with ${O.name}: after ${y} years they had ${O.paid ? 'given themselves' : 'refused twice'}${O.tried ? ', having tried to give less' : ''}${O.end ? ` (${O.end.how})` : ''}`);
  check(E, 'after a price was asked');
  // refused twice already, it does not ask again
  O = born(); rogue(O, 5000); O.unpaid = 2; O.deal = null; const cy = c.ctl.u.u1.src.cycle; run(O, () => false, 90);
  ok(O.end && O.end.how === 'overwritten' && c.ctl.u.u1.src.cycle === cy + 1 && !c.ctl.u.u1.rogue, `a price no one would pay: ${O.name} ${O.end && O.end.t}`);
  check(E, 'after a price no one paid');
  // nothing less than the One ends it: what they love, given instead, only quiets it, and it comes back
  O = born(); rogue(O, 5000); O.tried = { y: Math.round(E.M.year) - 5, what: 'Someone' }; O.loved = null; X = c.ctl.u.u1; run(O, () => false, 90);
  ok(said(O, /^found that it had not been enough/) && O.end && /balanced|overwritten/.test(O.end.how) && !X.rogue, `giving up less was not enough for ${O.name}, who ${O.end && O.end.t}`);
  // and so for one who gave it while that was still thought to be enough
  O = born(); X = c.ctl.u.u1; X.rogue = null; O.phase = 'free'; O.dealt = 1; O.deal = 'peace'; O.loved = null; O.paid = { y: Math.round(E.M.year) - 12, k: 'love', what: 'Someone' }; O.deeds.push({ y: Math.round(E.M.year) - 12, t: 'gave up what they felt for Someone. That was what had gone into it. The rogue Oldrogue came apart, all 5,000 of it, and afterwards they knew the name, and felt nothing at all' }); X.truce = Math.round(E.M.year) + 100;
  run(O, () => false, 90);
  ok(said(O, /^found that it had not been enough\. The rogue Oldrogue was back/) && O.end && /balanced|overwritten/.test(O.end.how), `a rogue thought ended came back for ${O.name}, who ${O.end && O.end.t}`);
  check(E, 'after an old deal came due');
}
// a One that could rewrite the Source is set two doors: give themselves up, or refuse, and the Source goes to war on
// everything they love, and does not stop until the One is gone or has come to it
{
  const c = ctlOf(E), X = c.ctl.u.u1;
  while (c.ctl.ones.some(o => !o.end)) E.advanceYears(1);
  if (E.M.stage === 3) E.advanceYears(1);
  if (X.src.rewritten) { delete X.src.rewritten; X.src.life = .7 }
  X.truce = 0;   // (the One before may have left a peace behind them)
  const n0 = c.ctl.ones.length; c.summon(E.univ.u1); E.advanceYears(E.M.stage === 3 ? 1 : 1000);
  const O = c.ctl.ones[n0];
  O.tau = 8; O.woke = Math.round(E.M.year - 21 * O.tau); O.born = O.woke - 30; O.deeds[0].y = O.born;
  Object.assign(O, { phase: 'awake', lp: 21, reach: 4, reachMax: 4, unmade: 200, hunted: O.woke, span: 400, next: Math.round(E.M.year + 3), fear: { step: 5, at: Math.round(E.M.year - 5), loved: 1, sieged: 1 } });
  let years = 0, war = null;
  while (!O.end && years < 60) { E.advanceYears(1); years++; if (X.war) { war = war || { frac: 0 }; war.frac = Math.max(war.frac, X.war.frac) } }
  const said = re => O.deeds.some(d => re.test(d.t)), gave = said(/^chose the door to the Source, and gave themselves up/), refused = said(/^refused, and chose|^refused to forget/);
  ok(said(/^was brought before the Source/), `${O.name}, able to rewrite the Source, was set the two doors`);
  // (one of them may reach the Source, and win or lose there, before the first town is taken)
  ok(gave || (war && war.frac > .03) || (refused && said(/^saw the Source turn everything it had/) && O.end), gave ? `${O.name} gave themselves up: ${O.end && O.end.t}` : `${O.name} refused, and the Source went to war on everything they loved: it took ${Math.round(((war || {}).frac || 0) * 100)}% of their world${O.end ? `; their life ended: ${O.end.t}` : ''}`);
  ok(!(O.end && X.war), 'once the One is gone, the war is over, and the Source lets go of what it took');
  check(E, 'after the doors');
}
// a One the Source takes in leaves it their code: it learns from it, and the next One is born carrying part of it
{
  const c = ctlOf(E), X = c.ctl.u.u1, taken = c.ctl.ones.filter(o => o.end && ['returned', 'defeated'].includes(o.end.how) && o.mind);
  const codes = X.src.codes || [], missing = taken.filter(o => !o.codeTaken);
  ok(taken.length && !missing.length && codes.length, `the Source took in the code of every One it took in (${taken.map(o => o.name).join(', ')}), and understands choice ${Math.round((X.src.choice || 0) * 100)}%: ${codes.length ? X.src.lessons.filter(l => /^what a One gives itself for|^how close a One can come|^that choice grows/.test(l.t)).map(l => l.t).slice(-2).join('; ') : ''}`);
  while (c.ctl.ones.some(o => !o.end)) E.advanceYears(1);
  if (E.M.stage === 3) E.advanceYears(1);
  const n0 = c.ctl.ones.length, waiting = codes.find(k => !k.carried); c.summon(E.univ.u1); E.advanceYears(E.M.stage === 3 ? 1 : 1000);
  const N = c.ctl.ones[n0];
  ok(!waiting || (N && N.trace && N.trace.one === waiting.one), N && N.trace ? `${N.name} was born carrying part of the code of ${N.trace.name}` : 'no code was waiting for the next One');
  check(E, 'after the code');
}
// the record: read back unchanged, and two reloads carry on exactly the same way
{
  const rec = JSON.stringify(E.pack()), A = C.create(), B = C.create(); A.unpack(JSON.parse(rec)); B.unpack(JSON.parse(rec));
  const again = A.pack(), was = JSON.parse(rec);
  ok(JSON.stringify(again.control) === JSON.stringify(was.control), 'the record of control reads back unchanged');
  ctlOf(A).summon(A.univ.u1); ctlOf(B).summon(B.univ.u1);
  A.advanceYears(1000); B.advanceYears(1000); for (let i = 0; i < 40; i++) { A.advanceYears(1); B.advanceYears(1) }
  ok(JSON.stringify(A.pack().control) === JSON.stringify(B.pack().control) && JSON.stringify(A.pack().worlds) === JSON.stringify(B.pack().worlds), 'a reloaded multiverse always carries on the same way, a One\'s life included');
  check(A, 'after a reload');
  const size = JSON.stringify(A.pack().control).length;
  ok(size < 800000, `the record of control is ${(size / 1e3).toFixed(0)} KB`);
}
// the clock: years and real time agree through every change of pace
{
  const M = E.M, at = y => C.realSeconds(M, y);
  let mono = true; for (let y = M.firstMinds.year; y < M.year; y += (M.year - M.firstMinds.year) / 500) if (at(y + 1) <= at(y)) mono = false;
  ok(mono && M.shifts.every((s, i) => i === 0 || s[0] >= M.shifts[i - 1][0]), `real time always moves forward with the years, through ${M.shifts.length} changes of pace`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
