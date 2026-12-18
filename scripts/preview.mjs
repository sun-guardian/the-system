// Builds a preview of the new System: one universe run from its big bang, saved at several ages.
// Usage: node scripts/preview.mjs <out dir> [seed], then serve the repository with that folder as data/
// Authored by Ryan Yorke.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../engine/cosmos.js');
require('../engine/life.js');   // life plugs into the cosmos engine
require('../engine/control.js');   // and so does the Source, with those who resist it

const out = process.argv[2] || 'data', seed = +process.argv[3] || 20261217;
// snapshots through the cosmos and the build-up of life, the moment the first minds arise ('minds'), and
// then moments of the hidden side as they come (nothing is forced: the run goes on until each happens)
const ages = [[.3, '0.3', '300 million years'], [3, '3', '3 billion years'], [5.5, '5.5', '5.5 billion years'], ['minds', 'minds', 'the first minds'],
  ['awake', 'awake', 'the first awakened'], ['one', 'one', 'a One is born'], ['woke', 'woke', 'the One wakes'], ['rise', 'rise', 'the One comes into their power'], ['end', 'end', "the One's end"], ['after', 'after', '3,000 years after']];
const ctl = () => E.plugins.find(p => p.name === 'control').ctl;
const lastOne = () => { const c = ctl(); return c.ones[c.ones.length - 1] || null };
// run on until something is true, at the clock's own steps (a year at a time while a One lives)
function until(f, cap) { const y0 = E.M.year; while (!f() && E.M.year - y0 < cap) E.advanceYears(E.M.stage === 3 ? 1 : 1000); return f() }
// real milliseconds from the launch to a year, through the stages of the clock (as the engine counts them)
const realSince = (meta, years) => C.realSeconds(meta, years) * 1000;
const E = C.create();
const U = E.start({ seed, launched: Date.now() });
fs.rmSync(out, { recursive: true, force: true });
const snaps = [];
for (const [gyr, at, label] of ages) {
  let one = null;
  if (gyr === 'minds') { while (E.M.stage < 2 && E.M.year < 9e9) E.advanceYears(5e6); if (E.M.stage < 2) { console.log('no minds by 9 billion years'); break } }
  else if (gyr === 'awake') { if (!until(() => Object.values(ctl().u).some(X => X.stats.woke > 0), 60000)) { console.log('no one woke'); continue } }
  else if (gyr === 'one') { if (!until(() => ctl().ones.length > 0, 2e6)) { console.log('no One came'); break } }
  else if (gyr === 'woke') { if (!until(() => { const O = lastOne(); return O.woke != null && !O.end || O.end && ctl().ones.length > 1 && lastOne().woke != null }, 3e6)) { console.log('no One woke'); break } }
  else if (gyr === 'rise') { if (!until(() => { const O = lastOne(); return O.reach >= 2 || !!O.end }, 1000)) continue; if (lastOne().end) { console.log('the One ended before coming into their power'); continue } }
  else if (gyr === 'end') { if (!until(() => !!lastOne().end, 1000)) { console.log('the One lives on'); continue } }
  else if (gyr === 'after') E.advanceYears(3000);
  else E.advanceYears(gyr * 1e9 - E.M.year);
  const rec = E.pack(), dir = path.join(out, at);
  fs.mkdirSync(path.join(dir, 'universes'), { recursive: true });
  // the pages read the multiverse first: its state, plus a short summary of each universe
  const meta = { ...rec.meta, preview: true, summaries: E.M.universes.map(id => E.summary(E.univ[id])) };
  // the launch is set so the snapshot's age matches the real clock
  meta.launched = meta.savedAt - realSince(meta, meta.year);
  const shift = meta.launched - E.M.launched; meta.marks = meta.marks.map(m => ({ ...m, real: m.real + shift }));
  fs.writeFileSync(path.join(dir, 'multiverse.json'), JSON.stringify(meta));
  for (const [id, u] of Object.entries(rec.universes)) fs.writeFileSync(path.join(dir, 'universes', id + '.json'), JSON.stringify(u));
  // every world's life, in one file for the snapshot (the live record keeps a file for each world)
  const wt = JSON.stringify(rec.worlds || {}); fs.writeFileSync(path.join(dir, 'worlds.json'), wt); const wb = wt.length;
  // door uses are planned on the real clock too: move them with it
  const control = rec.control || { v: 1, u: {}, ones: [], km: null };
  for (const X of Object.values(control.u)) { for (const it of X.plan) it.real += shift; for (const it of X.used) it.real += shift }
  fs.writeFileSync(path.join(dir, 'control.json'), JSON.stringify(control));
  const S = E.summary(U), yrs = (E.M.year / 1e9).toFixed(typeof gyr === 'string' ? 6 : 2), O = lastOne();
  if (typeof gyr === 'string' && O) console.log(`   the One: ${O.name} of the ${O.pname}, ${O.end ? O.end.how : O.phase}, reach ${O.reach}; universes ${E.M.universes.length}; Ones so far ${ctl().ones.length}`);
  console.log(`${label} (${yrs} billion years): ${S.galaxies} galaxies, ${S.systems} systems, ${S.planets} planets, ${S.hab} habitable, ${S.living} with life (${S.land} on land, ${S.minds} with minds), ${(fs.statSync(path.join(dir, 'universes', 'u1.json')).size / 1e6).toFixed(2)} MB + worlds ${(wb / 1e6).toFixed(2)} MB`);
  snaps.push({ at, label });
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ snapshots: snaps, default: snaps.length - 1 }));
console.log(`${U.name} (seed ${seed}) written to ${out}`);
