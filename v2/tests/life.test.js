// Tests for life. Run: node v2/tests/life.test.js
// Authored by Ryan Yorke.
const C = require('../engine/cosmos.js'), P = require('../engine/planet.js'), L = require('../engine/life.js');
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const bad = o => { const out = []; (function walk(x, path) { if (typeof x === 'number' && !isFinite(x)) out.push(path); else if (x && typeof x === 'object') for (const k in x) walk(x[k], path + '.' + k) })(o, ''); return out };
const planets = U => { const o = {}; for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) o[p.id] = [S, p]; return o };

// every world's life makes sense on its own
function checkWorlds(E, label) {
  const pl = E.plugins[0], U = E.univ.u1, pp = planets(U), probs = [];
  let living = 0, stages = Array(8).fill(0), species = 0;
  for (const [k, W] of Object.entries(pl.worlds)) {
    const at = pp[W.id], p = at && at[1];
    const no = why => probs.push(`${W.name}: ${why}`);
    if (W.dead) { if (p && p.life && p.life.s) no('dead, but its planet says it lives'); continue }
    living++; stages[W.stage]++; species += W.sp.length;
    if (!p) { no('its planet is missing'); continue }
    if (!p.life || p.life.s !== W.stage || p.life.n !== W.sp.length) no('its planet\'s summary is out of date');
    if (!(W.o2 >= 0 && W.o2 <= 1.3)) no(`oxygen ${W.o2}`);
    if (!W.sp.length) no('living, but with no species');
    if (!W.sp.some(s => L.isProducer(s))) no('no producers at all');
    const ids = new Set(W.regions.map(r => r.id)), names = new Set();
    for (const s of W.sp) {
      if (names.has(s.name)) no(`two species named ${s.name}`); names.add(s.name);
      if (!s.regs.length) no(`${s.name} lives nowhere`);
      if (s.regs.some(id => !ids.has(id))) no(`${s.name} lives in a region that no longer exists`);
      for (const id of s.regs) { const r = W.regions.find(x => x.id === id); if (r && ((s.hab === 'sea') !== (r.kind === 'sea'))) no(`${s.name} (${s.hab}) lives in ${r.kind}`) }
      if (L.isAnimal(s) && s.brain > Math.min(1, Math.max(.08, .55 + .22 * s.size)) + 5e-4) no(`${s.name}'s brain is too big for its body`);
      if (s.mind && (s.brain < L.MIND.brain || s.hands < L.MIND.hands || s.social < L.MIND.social)) no(`${s.name} thinks without the brain, hands or company for it`);
    }
    // food chains: every pool of food that feeds animals has something making it
    for (const r of W.regions) {
      const here = W.sp.filter(s => s.regs.includes(r.id)), eaters = here.filter(s => !L.isProducer(s));
      if (eaters.length && !here.some(L.isProducer) && !(r.kind === 'sea' && W.sp.some(s => s.kind === 'vent' && s.regs.includes(r.id)))) no(`animals in ${L.regionWord(r)} with nothing there to eat`);
    }
    // the tree of life: every species' ancestor is one the record still keeps
    const known = new Set(W.sp.map(s => s.id).concat(W.rec.map(n => n.id)));
    for (const n of W.sp.concat(W.rec)) if (n.par != null && !known.has(n.par)) no(`${n.name}'s ancestor is lost from the tree`);
    // the stages came in order, and the land came after oxygen
    if (W.stage >= L.ST.LAND && W.o2 < .1) no(`life on land with oxygen ${W.o2}`);
  }
  ok(!probs.length, `${label}: ${living} living worlds (stages ${stages.slice(1).join('/')}), ${species} species, all of them make sense ${probs.slice(0, 4).join('; ')}`);
  return { living, stages };
}

// one universe, run until its first minds: life starts, builds up, and slows the clock
{
  const E = C.create(); E.start({ seed: 20261217, launched: 1 });
  let slow = 0, lastY = 0, checked = 0;
  while (E.M.stage < 2 && E.M.year < 8e9) {
    const t = Date.now(); E.advanceYears(5e6); slow = Math.max(slow, Date.now() - t);
    if (E.M.year - lastY >= 1e9) { lastY = E.M.year; checkWorlds(E, `${(E.M.year / 1e9).toFixed(0)} Gyr`); checked++ }
  }
  ok(slow < 1500, `slowest step ${slow} ms`);
  ok(E.M.firstLife && E.M.firstLife.year > 5e8 && E.M.firstLife.year < 2e9, `the first life began at ${(E.M.firstLife.year / 1e9).toFixed(2)} Gyr, and the clock slowed (stage ${E.M.stage})`);
  ok(E.M.firstMinds && E.M.firstMinds.year < 8e9, `the first minds arose at ${E.M.firstMinds ? (E.M.firstMinds.year / 1e9).toFixed(2) : '?'} Gyr: the ${E.M.firstMinds && E.M.firstMinds.species} of ${E.M.firstMinds && E.M.firstMinds.name}`);
  ok(E.M.stage === 2, 'minds slowed the clock to the pace of minds');
  const R = checkWorlds(E, 'at the first minds');
  ok(R.stages[L.ST.LAND] + R.stages[L.ST.MINDS] > 20, `life reached the land on ${R.stages[L.ST.LAND] + R.stages[L.ST.MINDS]} worlds`);
  const rec = E.pack(); ok(!bad(rec.worlds).length, `no broken numbers in the life record ${bad(rec.worlds).slice(0, 3).join(' ')}`);
  ok(E.M.marks.some(m => m.k === 'life') && E.M.marks.some(m => m.k === 'minds'), 'the first life and the first minds are marked on the multiverse timeline');
  // the record: the regions grid comes back exactly, and the size stays reasonable
  const sizes = Object.values(rec.worlds).map(w => JSON.stringify(w).length);
  ok(Math.max(...sizes) < 60000 && sizes.reduce((a, b) => a + b, 0) < 6e6, `largest world record ${(Math.max(...sizes) / 1e3).toFixed(0)} KB, all ${(sizes.reduce((a, b) => a + b, 0) / 1e6).toFixed(2)} MB`);
  // the pace of minds: the clock now steps years, and a thousand years pass quickly
  const t0 = Date.now(), y0 = E.M.year; E.advanceYears(5000); ok(Math.abs(E.M.year - y0 - 5000) < 1e-6 && Date.now() - t0 < 20000, `5,000 years at the pace of minds took ${Date.now() - t0} ms`);
}

// the record: read back and written again it is unchanged, and a reloaded universe always carries on the
// same way (the live multiverse reloads its record at every update)
{
  const A = C.create(); A.start({ seed: 31337, launched: 1 }); A.advanceYears(3.5e9);
  const rec = JSON.stringify(A.pack()), B = C.create(), D = C.create(); B.unpack(JSON.parse(rec)); D.unpack(JSON.parse(rec));
  const again = B.pack(), was = JSON.parse(rec); again.meta.savedAt = was.meta.savedAt = 0;
  ok(JSON.stringify(again) === JSON.stringify(was), `the record reads back unchanged (${Object.keys(B.plugins[0].worlds).length} worlds)`);
  B.advanceYears(3e8); D.advanceYears(3e8);
  ok(JSON.stringify(B.pack().worlds) === JSON.stringify(D.pack().worlds), 'a reloaded universe always carries on the same way');
  checkWorlds(B, 'after a reload');
}
// the same seed makes the same life
{
  const A = C.create(); A.start({ seed: 4242, launched: 1 }); A.advanceYears(3.5e9);
  const B = C.create(); B.start({ seed: 4242, launched: 1 }); B.advanceYears(3.5e9);
  ok(JSON.stringify(A.pack().worlds) === JSON.stringify(B.pack().worlds), 'the same seed makes exactly the same life');
}
// regions: found from the geography, every cell in one region, and they come back the same
{
  const E = C.create(); E.start({ seed: 777, launched: 1 }); E.advanceYears(3e9);
  const W = Object.values(E.plugins[0].worlds).find(w => !w.dead && w.regions.length > 2);
  const cells = W.cells.split(',').reduce((a, r) => a + +r.split('*')[1], 0);
  ok(W && cells === 96 * 48 && W.regions.some(r => r.kind === 'sea'), `${W.name}: ${W.regions.length} regions (${W.regions.map(r => L.regionWord(r)).join(', ')}) cover all ${cells} cells`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
