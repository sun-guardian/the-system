// Tests for the cosmos engine. Run: node tests/cosmos.test.js
const C = require('../engine/cosmos.js');
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && !isFinite(x)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };

for (const seed of [1, 12345, 777, 31337, 4242, 99991]) {
  const E = C.create(); const t0 = Date.now(); const U = E.start({ seed, launched: 1.7e12 });
  ok(U.seeds.length >= 120 && U.seeds.length <= 300, `seed ${seed}: ${U.seeds.length} galaxies will form (120-300)`);
  ok(U.seeds.every((s, i) => !i || s[3] >= U.seeds[i - 1][3]), `seed ${seed}: galaxies form in time order`);
  const T0 = E.totals(U).all; let worst = 0, slow = 0;
  // updates of about 17 minutes of real time, out to 6 billion years
  while (E.M.year < 6e9) { const a = Date.now(); E.advance(17 * 60 * 1000); slow = Math.max(slow, Date.now() - a); worst = Math.max(worst, Math.abs(E.totals(U).all - T0) / T0) }
  ok(worst < 1e-9, `seed ${seed}: matter is never created or lost (worst drift ${worst.toExponential(1)})`);
  ok(slow < 2000, `seed ${seed}: slowest update ${slow} ms`);
  const rec = E.pack(), b = bad(rec);
  ok(!b.length, `seed ${seed}: no broken numbers in the record ${b.slice(0, 3).join(' ')}`);
  let rockyEarly = 0, planets = 0, hab = 0, sys = 0;
  for (const G of U.galaxies) for (const S of G.systems) { sys++; for (const p of S.planets) { planets++; if (p.hab) hab++; if (p.type === 'rock' && S.Z < C.Z_ROCK) rockyEarly++ } }
  ok(rockyEarly === 0, `seed ${seed}: no rocky planet around a first-generation star`);
  ok(sys > 100 && planets > 200 && hab > 20, `seed ${seed}: ${sys} star systems, ${planets} planets, ${hab} that could hold life by 6 Gyr`);
  ok(U.galaxies.length >= 90, `seed ${seed}: ${U.galaxies.length} galaxies at 6 Gyr`);
  const firsts = ['stars', 'sn', 'bh', 'galaxy', 'rocky', 'hab', 'allGalaxies'].filter(k => !U.firsts[k]);
  ok(!firsts.length, `seed ${seed}: milestones reached ${firsts.length ? '(missing ' + firsts + ')' : ''}`);
  ok(U.firsts.stars < U.firsts.galaxy && U.firsts.galaxy < U.firsts.rocky, `seed ${seed}: first stars, then the first galaxy, then the first rocky world`);
  ok(E.M.marks.length >= 5 && E.M.marks.every((m, i) => !i || m.real >= E.M.marks[i - 1].real), `seed ${seed}: ${E.M.marks.length} timeline marks in order`);
  const real1 = E.M.marks.find(m => m.k === 'galaxy'); ok(Math.abs((real1.real - 1.7e12) / 1000 - real1.y / C.STAGES[0].rate) < 2, `seed ${seed}: the first galaxy's real time matches the clock`);
  // the record round-trips and the universe carries on
  const json = JSON.stringify(rec), E2 = C.create(); E2.unpack(JSON.parse(json)); const U2 = E2.univ[U.id];
  ok(U2.galaxies.length === U.galaxies.length && E2.M.year === E.M.year, `seed ${seed}: record reloads (${(json.length / 1e6).toFixed(2)} MB)`);
  const A0 = E2.totals(U2).all; E2.advance(60 * 60 * 1000); const A1 = E2.totals(U2).all;
  ok(Math.abs(A1 - A0) / A0 < 1e-9, `seed ${seed}: a reloaded universe carries on without losing matter`);
  console.log(`     (${Date.now() - t0} ms)`);
}
// the same seed makes the same universe
{
  const a = C.create(), b = C.create(); a.start({ seed: 5, launched: 1 }); b.start({ seed: 5, launched: 1 });
  a.advanceYears(3e9); b.advanceYears(3e9);
  const pa = a.pack(), pb = b.pack(); delete pa.meta.savedAt; delete pb.meta.savedAt;
  ok(JSON.stringify(pa) === JSON.stringify(pb), 'the same seed makes exactly the same universe');
}
// the field and the web are the same in the engine and the pages (both rebuild them from the seed)
{
  const f1 = C.makeField(42), f2 = C.makeField(42); let same = true; for (let i = 0; i < f1.px.length; i += 97) if (f1.px[i] !== f2.px[i]) same = false;
  ok(same, 'the primordial field rebuilds identically from its seed');
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
