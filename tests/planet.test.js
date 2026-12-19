// Tests for the geography of worlds. Run: node tests/planet.test.js
// Created by Ryan Yorke.
const C = require('../engine/cosmos.js'), P = require('../engine/planet.js');
let fails = 0; const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg) } else console.log('ok  ', msg) };
const E = C.create(); const U = E.start({ seed: 777 }); E.advanceYears(5e9);
const worlds = []; for (const G of U.galaxies) for (const S of G.systems) for (const p of S.planets) if (!p.gone) worlds.push([S, p]);
const pick = f => worlds.find(([S, p]) => f(p, S));
const cases = [['a world where life could begin', p => p.hab], ['an ocean world', p => p.climate === 'ocean'], ['a frozen world', p => p.type === 'rock' && p.climate === 'ice'], ['a desert', p => p.climate === 'desert'], ['a molten world', p => p.climate === 'molten'], ['a scorched world', p => p.climate === 'scorched'], ['a locked world', p => p.locked && p.hab], ['an icy moonless body', p => p.type === 'icy'], ['a gas giant', p => p.type === 'gas']];
for (const [label, f] of cases) {
  const w = pick(f); if (!w) { console.log('     (no ' + label + ' in this universe)'); continue }
  const [S, p] = w, age = S.age / 1e9;
  if (p.type === 'gas' || p.type === 'icegiant') { const t = Date.now(), c = P.giantColors(p, 512, 256); ok(c.length === 512 * 256 * 4, `${label} (${p.name}): bands drawn in ${Date.now() - t} ms`); continue }
  let t = Date.now(); const m = P.map(p, S, age, 512, 256), tm = Date.now() - t; t = Date.now(); const col = P.colors(m, p, S), tc = Date.now() - t; t = Date.now(); P.clouds(p, 512, 256); const tcl = Date.now() - t;
  ok(tm + tc + tcl < 3000, `${label} (${p.name}, ${p.climate}): map ${tm} ms, colours ${tc} ms, clouds ${tcl} ms`);
  const m2 = P.map(p, S, age, 512, 256); let same = true; for (let k = 0; k < m.h.length; k += 101) if (m.h[k] !== m2.h[k]) same = false;
  ok(same, `${label}: the same world is built identically every time`);
  let bad = 0; for (const a of [m.h, m.km, m.temp]) for (const v of a) if (!isFinite(v)) bad++;
  ok(!bad, `${label}: no broken numbers in the map`);
  ok(Math.abs(m.stats.ocean - m.share) < .01, `${label}: seas cover ${(m.stats.ocean * 100).toFixed(1)}% for water that should cover ${(m.share * 100).toFixed(1)}%`);
  if (m.flow) {
    // every river cell drains, step by step, to the sea, and never climbs above where it started
    // (water runs over the ground with its hollows filled, the way lakes fill and spill)
    let stuck = 0, climbs = 0; const n = m.W * m.H;
    for (let k = 0; k < n; k += 7) { if (m.ocean[k]) continue; let q = k, steps = 0; while (!m.ocean[q] && m.down[q] >= 0 && steps < n) { if (!m.ocean[m.down[q]] && m.fill[m.down[q]] > m.fill[q] + 1e-6) climbs++; q = m.down[q]; steps++ } if (!m.ocean[q]) stuck++ }
    ok(!stuck, `${label}: every drop of rain finds its way to the sea (${m.lakes} lake cells, longest river ${m.stats.river} km)`);
    ok(climbs === 0, `${label}: water only ever runs downhill (${climbs} climbs)`);
  }
  ok((p.type === 'icy' || m.stats.highest > 0) && m.stats.highest < 40 && m.stats.deepest > -15, `${label}: heights from ${m.stats.deepest.toFixed(1)} to ${m.stats.highest.toFixed(1)} km, ${m.stats.continents} continents, ${m.stats.islands} islands`);
  // the map's ice matches the climate's ice; only where the nudge ran out can snow on very tall mountains add more
  if (m.wet) ok(Math.abs(m.stats.ice - p.ice) < .01 || (Math.abs(m.nudge) >= P.NUDGE - 1e-6 && (m.stats.ice > p.ice) === (m.nudge > 0)), `${label}: ice on the map ${(m.stats.ice * 100).toFixed(1)}%, climate says ${(p.ice * 100).toFixed(1)}% (nudge ${m.nudge.toFixed(1)} degrees)`);
  // plates drift: the world looks different a billion years earlier
  if (p.type === 'rock') {
    const f0 = P.sampler(p, Math.max(0, age - 1)), f1 = P.sampler(p, age), f2 = P.sampler(p, age); let d = 0, d2 = 0, sd = 0;
    for (let k = 0; k < 2000; k++) { const lat = Math.asin(2 * ((k * .618) % 1) - 1), lon = (k * 2.399) % (2 * Math.PI), v = P.dirOf(lat, lon), a = f0(...v), b = f1(...v); d += Math.abs(a - b); d2 += Math.abs(b - f2(...v)); sd += Math.abs(b) }
    const moved = P.driftOf(p, age) - P.driftOf(p, Math.max(0, age - 1));
    ok(d2 === 0 && (moved < .05 || d / sd > .05), `${label}: plates drift with the world's geology (${(d / sd * 100).toFixed(0)}% of the ground changed in the last billion years, geology ${p.volc})`);
  }
}
// every wet world in this universe: the map's ice agrees with the climate's, the land mostly lies low, and the
// map's average temperature stays close to the climate's
{
  let n = 0, off = 0, far = 0, lowLand = 0, land = 0, nudges = [], tGap = 0;
  for (const [S, p] of worlds) {
    if (p.type !== 'rock' || !(p.water >= .004) || p.runaway) continue;
    const m = P.map(p, S, S.age / 1e9, 192, 96); if (!m.wet) continue;
    n++; const gap = Math.abs(m.stats.ice - p.ice); if (gap > .02) off++; if (gap > .15) far++; nudges.push(Math.abs(m.nudge));
    let ta = 0, tt = 0; for (let k = 0; k < m.W * m.H; k++) { const w = m.area[(k / m.W) | 0]; ta += w * m.temp[k]; tt += w; if (!m.ocean[k]) { land += w; if (m.km[k] < 1) lowLand += w } }
    tGap += Math.abs(ta / tt - m.nudge - p.T);
  }
  nudges.sort((a, b) => a - b);
  ok(off / n < .06 && far / n < .03, `all ${n} wet worlds: map ice within 2 points of the climate's on ${n - off}, more than 15 points off on ${far} (very tall mountains)`);
  ok(nudges[n >> 1] < 3, `all ${n} wet worlds: the median nudge to match the ice is ${nudges[n >> 1].toFixed(1)} degrees`);
  ok(tGap / n < .01, `all ${n} wet worlds: before the nudge, each map averages exactly the climate's temperature`);
  ok(lowLand / land > .4, `all ${n} wet worlds: ${(lowLand / land * 100).toFixed(0)}% of all land lies below 1 km`);
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
