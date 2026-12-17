// Builds a preview of the new System: one universe run from its big bang, saved at several ages.
// Usage: node v2/scripts/preview.mjs <out dir> [seed]
// Authored by Ryan Yorke.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../engine/cosmos.js');

const out = process.argv[2] || 'v2/data', seed = +process.argv[3] || 20261217;
const ages = [[.1, '0.1', '100 million years'], [.3, '0.3', '300 million years'], [1, '1', '1 billion years'], [2, '2', '2 billion years'], [4, '4', '4 billion years']];
const E = C.create();
const U = E.start({ seed, launched: Date.now() });
fs.rmSync(out, { recursive: true, force: true });
const snaps = [];
for (const [gyr, at, label] of ages) {
  E.advanceYears(gyr * 1e9 - E.M.year);
  const rec = E.pack(), dir = path.join(out, at);
  fs.mkdirSync(path.join(dir, 'universes'), { recursive: true });
  // the pages read the multiverse first: its state, plus a short summary of each universe
  const meta = { ...rec.meta, preview: true, summaries: E.M.universes.map(id => E.summary(E.univ[id])) };
  // the launch is set so the snapshot's age matches the real clock
  meta.launched = meta.savedAt - (meta.year / C.STAGES[0].rate) * 1000;
  const shift = meta.launched - E.M.launched; meta.marks = meta.marks.map(m => ({ ...m, real: m.real + shift }));
  fs.writeFileSync(path.join(dir, 'multiverse.json'), JSON.stringify(meta));
  for (const [id, u] of Object.entries(rec.universes)) fs.writeFileSync(path.join(dir, 'universes', id + '.json'), JSON.stringify(u));
  const S = E.summary(U);
  console.log(`${label}: ${S.galaxies} galaxies, ${S.systems} systems, ${S.planets} planets, ${S.hab} habitable, ${(fs.statSync(path.join(dir, 'universes', 'u1.json')).size / 1e6).toFixed(2)} MB`);
  snaps.push({ at, label });
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ snapshots: snaps, default: snaps.length - 1 }));
console.log(`${U.name} (seed ${seed}) written to ${out}`);
