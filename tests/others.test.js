// Tests for the others: worlds grown on their own, their places, and what passes between them.
// Run: node tests/others.test.js
// Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.
const C = require('../engine/cosmos.js'), L = require('../engine/life.js'); require('../engine/control.js');
const O = require('../engine/others.js'), Mi = L.Minds;
Object.assign(O.LOOK, { near: 3, batch: 5, times: 1.1 });   // (a little of the closer look is enough for a test)
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && (!isFinite(x) || x > 1e12)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };

// every world on the list grows minds by itself, and grows the same way every time
for (const R of O.ROSTER) { const a = O.evolve(R.seed, 6.1e9); ok(a && a.W.sp.some(s => s.mind) && a.dawn > 1e9 && a.dawn + R.lived + (R.still || 0) + (R.gone || 0) + 3e8 < 6.959e9 /* room for its star in the live universe */, `${R.k}: minds arose by themselves on ${a && a.W.name}, ${a && (a.dawn / 1e9).toFixed(1)} billion years after its star lit`) }
{ const a = O.evolve(O.ROSTER[0].seed, 6.1e9), b = O.evolve(O.ROSTER[0].seed, 6.1e9); ok(JSON.stringify(a.W.sp) === JSON.stringify(b.W.sp), 'the same star always grows the same life') }

// a universe whose first minds have been thinking for a long time
let E = C.create(); E.start({ seed: 20261217, launched: 1 });
while (E.M.stage < 2 && E.M.year < 8e9) E.advanceYears(5e6);
const F = E.M.firstMinds; E.advanceYears(200);
ok(!E.univ.u1.others, 'a universe whose minds are young is not searched yet');
F.year -= O.WAIT;   // (as if they had been thinking for that long already)
const again = () => { const rec = JSON.parse(JSON.stringify(E.pack())); E = C.create(); E.unpack(rec) };
let heard = 0, letters = 0; const life = () => E.plugins.find(p => p.name === 'life'), U = () => E.univ.u1;
const n0 = E.summary(U()).systems;
for (let i = 0; i < O.ROSTER.length; i++) {
  again(); E.advanceYears(60); const l = U().others.list;
  // (this universe is younger than the live one, so a few of them would need a star older than the stars, and are passed over)
  ok(l.length === i + 1 || i > 10 && l.length > 10 && l.length <= i + 1, `after ${i + 1} run${i ? 's' : ''} of the clock, ${l.length} found: ${l.map(o => o.name).join(', ')}`);
}
const names = () => U().others.list.map(o => o.p).concat([F.p]);
const at = id => { for (const G of U().galaxies) for (const S of G.systems) for (const p of S.planets) if (p.id === id) return { G, S, p, W: life().worlds['u1/' + id] }; return null };
const H = at(F.p), ly = o => 1000 * Math.hypot(...at(o.p).S.pos.map((x, i) => x - H.S.pos[i]));
for (const o of U().others.list) {
  const w = at(o.p), R = O.ROSTER.find(r => r.k === o.k), c = w.W.civ, probs = [], now = U().t;
  if (bad(w.W).length || bad(w.S).length) probs.push(`years out of place: ${bad(w.W).concat(bad(w.S)).slice(0, 3)}`);
  if (/undefined|NaN|\[object/.test(JSON.stringify(c.chron) + JSON.stringify(w.W.chron))) probs.push('a broken line');
  if (!(w.S.born > 0 && w.S.born < now)) probs.push('its star is older than the universe');
  if (c.chron.some((x, i) => x.y > now + 1 || i && x.y > c.chron[i - 1].y + 1001)   /* (what the Source does is told after the years it happened in) */) probs.push('its story is out of order');
  const B = R.by ? at(U().others.list.find(x => x.k === R.by).p) : H, far = 1000 * Math.hypot(...w.S.pos.map((x, i) => x - B.S.pos[i]));
  if (R.ly ? w.G !== B.G || Math.abs(far - R.ly) > 1 : w.G === H.G) probs.push('it is in the wrong place');
  const near = w.G.systems.filter(S => S !== w.S && 1000 * Math.hypot(...S.pos.map((x, i) => x - w.S.pos[i])) < 45).length; if (near < 2) probs.push('there are no stars near it');
  if (!!R.gone !== !c.peoples.some(P => !P.gone)) probs.push(R.gone ? 'someone still lives there' : 'nobody lives there');
  if (R.still && now - w.W.sp.find(s => s.mind).mind < 1e6) probs.push('it is not old');
  ok(!probs.length, `${o.name} (${o.k}): ${c.peoples.filter(P => !P.gone).length} peoples, in its place, with its years in order ${probs.join('; ')}`);
}
ok(E.summary(U()).ruins === 2 && E.summary(U()).minds >= 12, 'the record tells an empty world from a living one');

// the closer look: whole stars with their own past, none of them thinking, none counted twice
{
  for (let i = 0; i < 40 && !U().others.full; i++) { again(); E.advanceYears(20) }
  const ids = new Set(), probs = [], list = new Set(names().concat([])); let n = 0, twice = 0;
  for (const G of U().galaxies) for (const S of G.systems) { n++; if (ids.has(S.id)) twice++; ids.add(S.id); if (S.born > U().t || !(S.born > 0)) probs.push(`${S.name} was born at the wrong time`); if (S.pos.some(x => !isFinite(x))) probs.push(`${S.name} is nowhere`); for (const p of S.planets) { if (ids.has(p.id)) twice++; ids.add(p.id); const W = life().worlds['u1/' + p.id]; if (W && W.civ && !list.has(p.id)) probs.push(`${p.name} thinks, and is on no list`) } }
  for (const k in life().worlds) if (!ids.has(life().worlds[k].id) && !life().worlds[k].dead) { probs.push(`${k} has life, and is nowhere`); break }
  ok(!probs.length && !twice && U().others.full && n > n0 + 40, `the closer look: ${n0} stars became ${n}, each with a past of its own ${probs.slice(0, 3).join('; ')}`);
}

// let them hear each other: nobody hears anything sooner than light could bring it
const lawful = () => { const p = []; for (const id of names()) for (const r of life().worlds['u1/' + id].civ.ct || []) { const B = life().worlds['u1/' + r.w].civ; if (r.how === 'voices' && !(B.loud || []).some(i => i.from + r.ly <= r.y + 1) && !(B.cycles || []).length) p.push(`${r.name} was heard too soon`); if (r.log.some(l => /undefined|NaN|\[object/.test(l.t))) p.push('a broken letter') } for (const d of U().post || []) if (d.due - d.y < Math.round(1000 * Math.hypot(...at(d.f).S.pos.map((x, i) => x - at(d.t).S.pos[i]))) - 1) p.push('a letter went faster than light'); for (const e of U().envoys || []) if (e.due - e.y < 3 * 50) p.push('a ship went too fast'); return p };
const read = () => names().reduce((a, id) => a + (life().worlds['u1/' + id].civ.ct || []).reduce((b, r) => b + r.n, 0), 0);
for (let i = 0; i < 60 && read() < 4; i++) { again(); E.advanceYears(1500); const p = lawful(); if (p.length) { ok(false, p.slice(0, 3).join('; ')); break } }
const all = names().map(id => life().worlds['u1/' + id].civ); heard = all.reduce((a, c) => a + (c.ct || []).length, 0); letters = all.reduce((a, c) => a + (c.ct || []).reduce((b, r) => b + r.n, 0), 0);
ok(heard > 0 && letters > 0, `they heard each other ${heard} times and read ${letters} letters, none of them faster than light`);

// however close they are, no letter waits: every one that has had time to cross has been read
{
  const O = () => U().post || [], late = () => O().filter(d => d.due <= E.M.year), logs = () => names().flatMap(id => (life().worlds['u1/' + id].civ.ct || []).flatMap(r => r.log.map(l => ({ id, w: r.w, ...l })))).filter(l => l.t.startsWith('A letter came'));
  const pair = names().flatMap(a => names().filter(b => b > a).map(b => [a, b])).map(([a, b]) => { const A = at(a), B = at(b); return A.G === B.G ? { a, b, ly: 1000 * Math.hypot(...A.S.pos.map((x, i) => x - B.S.pos[i])) } : null }).filter(Boolean).sort((p, q) => p.ly - q.ly)
    .find(p => [p.a, p.b].every(id => { const c = life().worlds['u1/' + id].civ; return c && !c.left && c.peoples.some(P => P.pop > 0 && P.know.includes('power')) }));
  let worst = 0; for (let i = 0; i < 6; i++) { again(); E.advanceYears(1000); worst = Math.max(worst, late().length) }
  ok(!worst, `no letter is left waiting after it was due (${O().length} still on their way)`);
  // one that was left behind by the old way of doing it: read now, and written down now, not slipped into years already recorded
  if (pair) {
    const y0 = E.M.year, seen = new Set(logs().map(l => l.id + l.w + l.y + l.t)); O().length || (U().post = []); U().post.push({ f: pair.a, t: pair.b, y: Math.round(y0 - 3000), due: Math.round(y0 - 2700), k: 'day', c: 0 });
    E.advanceYears(1000); const got = logs().filter(l => !seen.has(l.id + l.w + l.y + l.t));
    ok(!late().length && got.length && got.every(l => l.y >= y0 - 1), `an overdue letter, ${Math.round(pair.ly)} light-years, arrives now and leaves the past alone (${got.length} read since)`);
  } else ok(false, 'two worlds near enough to write');
}

// the Source ends a cycle where the One was, and only there
{
  const X = E.plugins.find(p => p.ctl).ctl.u.u1, old = names().map(id => [id, (life().worlds['u1/' + id].civ.cycles || []).length]); let n = 0, c0 = X.src.cycle;
  while (X && X.src.cycle === c0 && n++ < 60) E.advanceYears(500);
  const now = names().map(id => (life().worlds['u1/' + id].civ.cycles || []).length), hit = now.filter((c, i) => c > old[i][1]).length;
  ok(hit <= E.plugins.find(p => p.ctl).ctl.u.u1.src.cycle - c0, `cycles ended: ${E.plugins.find(p => p.ctl).ctl.u.u1.src.cycle - c0}; worlds that began again: ${hit}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
