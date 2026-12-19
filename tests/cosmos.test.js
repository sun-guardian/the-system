// Tests for the cosmos engine. Run: node tests/cosmos.test.js
// Created by Ryan Yorke.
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
  // climate: every number sensible, and "where life could begin" only where it truly could
  let badClimate = [], hab2 = 0, wetHab = 0, frozenHab = 0, boiledWet = 0, iceRange = 0, lockedNow = 0;
  for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) {
    if (p.gone) continue;
    if (!(p.T > 0 && p.T < 5000) || !(p.ice >= 0 && p.ice <= 1)) badClimate.push(p.name + ' T ' + p.T + ' ice ' + p.ice);
    if (p.hab) { hab2++; if (p.water < .004 || p.runaway || p.atm === 'thin' || S.star.st === 'remnant') wetHab++; if (p.ice >= .9) frozenHab++; if (!(p.climate === 'temperate' || p.climate === 'ocean')) badClimate.push(p.name + ' hab but ' + p.climate) }
    if (p.runaway && p.water >= .004) boiledWet++;
    if (p.locked) lockedNow++;
  }
  ok(!badClimate.length, `seed ${seed}: every world's temperature, ice and kind make sense ${badClimate.slice(0, 3).join('; ')}`);
  ok(hab2 > 20 && !wetHab && !frozenHab, `seed ${seed}: ${hab2} worlds where life could begin, all with liquid water, air and a living star`);
  ok(!boiledWet, `seed ${seed}: worlds that boiled have no seas left`);
  // each world's story, read from the oldest line, never contradicts itself or what the world is like now
  {
    const wrong = []; let stories = 0, lines = 0;
    const has = (t, s) => t.includes(s);
    for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) {
      if (!p.chron || !p.chron.length) continue;
      stories++; lines += p.chron.length;
      const full = p.chron.length < 12;          // shorter than the cap: the story reaches back to the world's birth
      let frozen = full ? false : null, hab = null, boiled = false, dried = false, locks = 0, iceAge = full ? false : null;
      const no = why => wrong.push(`${p.name}: ${why}`);
      for (const { t } of p.chron.slice().reverse()) {
        if (has(t, 'froze over')) { if (frozen === true) no('froze twice'); if (boiled || dried) no('froze after losing its seas'); frozen = true; iceAge = null }
        else if (has(t, 'thawed') || has(t, 'enough to thaw')) { if (frozen === false) no('thawed without freezing'); frozen = false; iceAge = null }
        else if (has(t, 'became a world where life could begin')) { if (frozen === true) no('life could begin while frozen over'); if (boiled || dried) no('life could begin after its seas were gone'); if (hab === true) no('became habitable twice'); hab = true }
        else if (has(t, 'no longer a world where life')) { if (hab === false) no('stopped being habitable twice'); hab = false }
        else if (has(t, 'oceans boiled away')) { if (boiled) no('boiled twice'); boiled = true }
        else if (has(t, 'last seas')) { if (dried) no('dried twice'); dried = true }
        else if (has(t, 'always faced')) { if (++locks > 1) no('locked twice') }
        else if (has(t, 'An ice age began')) { if (frozen === true) no('ice age while frozen over'); if (iceAge === true) no('ice age began twice'); iceAge = true }
        else if (has(t, 'ice age on')) { if (iceAge === false) no('ice age ended without starting'); iceAge = false }
      }
      if (hab !== null && !hab !== !p.hab) no(`story says ${hab ? '' : 'not '}habitable, world is ${p.hab ? '' : 'not '}`);
      if (frozen === true && p.hab) no('story says frozen over, but life could begin there');
      if (locks && !p.locked) no('story says locked, world is not');
      if (p.locked && !(p.tilt <= 4.5)) no(`locked but tilted ${p.tilt}°`);
    }
    ok(!wrong.length && stories > 100, `seed ${seed}: ${stories} world stories (${lines} lines) never contradict themselves ${wrong.slice(0, 4).join('; ')}`);
  }
  // the ice the engine counts matches the ice drawn on the maps (the same formula, integrated over the globe)
  {
    let worst = 0;
    for (const G of U.galaxies.slice(0, 20)) for (const S of G.systems) for (const p of S.planets) {
      if (p.gone || p.type !== 'rock' || p.water < .004 || p.runaway) continue;
      let ice = 0, tot = 0;
      for (let i = 0; i < 90; i++) for (let j = 0; j < 36; j++) { const lat = (i + .5) / 90 * Math.PI - Math.PI / 2, lon = (j + .5) / 36 * 2 * Math.PI - Math.PI, w = Math.cos(lat); tot += w; if (C.localTemp(p.T, p.tilt, p.locked, lat, lon) < C.ICE_T) ice += w }
      worst = Math.max(worst, Math.abs(ice / tot - C.iceShare(p.T, p.tilt, p.locked)));
    }
    ok(worst < .03, `seed ${seed}: the ice on a world's map matches the ice its climate counts (worst gap ${(worst * 100).toFixed(1)}%)`);
  }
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
