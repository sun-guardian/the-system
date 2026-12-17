// Builds a preview of the new System: one universe run from its big bang, saved at several ages.
// Usage: node v2/scripts/preview.mjs <out dir> [seed]
// Authored by Ryan Yorke.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../engine/cosmos.js');
require('../engine/life.js');   // life plugs into the cosmos engine

const out = process.argv[2] || 'v2/data', seed = +process.argv[3] || 20261217;
// snapshots through the cosmos and the build-up of life, the moment the first minds arise ('minds'), and
// their peoples some thousands of years on ('+N': years after the first minds)
const ages = [[.3, '0.3', '300 million years'], [1.5, '1.5', '1.5 billion years'], [3, '3', '3 billion years'], [4.5, '4.5', '4.5 billion years'], [5.5, '5.5', '5.5 billion years'], ['minds', 'minds', 'the first minds'],
  ['+3000', 'minds-3k', '3,000 years after the first minds'], ['+12000', 'minds-12k', '12,000 years after'], ['+25000', 'minds-25k', '25,000 years after']];
// real milliseconds from the launch to a year, through the stages of the clock (as the engine counts them)
function realSince(meta, years) {
  let ms = 0, y = 0; const b = [meta.firstLife ? meta.firstLife.year : Infinity, meta.firstMinds ? meta.firstMinds.year : Infinity];
  for (let s = 0; s < 3 && y < years; s++) { const end = s < 2 ? Math.min(years, b[s]) : years; ms += (end - y) / C.STAGES[s].rate * 1000; y = end }
  return ms;
}
const E = C.create();
const U = E.start({ seed, launched: Date.now() });
fs.rmSync(out, { recursive: true, force: true });
const snaps = [];
for (const [gyr, at, label] of ages) {
  if (gyr === 'minds') { while (E.M.stage < 2 && E.M.year < 9e9) E.advanceYears(5e6); if (E.M.stage < 2) { console.log('no minds by 9 billion years'); break } }
  else if (typeof gyr === 'string') E.advanceYears(E.M.firstMinds.year + +gyr.slice(1) - E.M.year);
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
  const S = E.summary(U), yrs = (E.M.year / 1e9).toFixed(typeof gyr === 'string' ? 6 : 2);
  console.log(`${label} (${yrs} billion years): ${S.galaxies} galaxies, ${S.systems} systems, ${S.planets} planets, ${S.hab} habitable, ${S.living} with life (${S.land} on land, ${S.minds} with minds), ${(fs.statSync(path.join(dir, 'universes', 'u1.json')).size / 1e6).toFixed(2)} MB + worlds ${(wb / 1e6).toFixed(2)} MB`);
  snaps.push({ at, label });
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ snapshots: snaps, default: snaps.length - 1 }));
console.log(`${U.name} (seed ${seed}) written to ${out}`);
