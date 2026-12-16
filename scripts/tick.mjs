#!/usr/bin/env node
// The tick: advances the shared System from its last record to now, then writes
// one file per living realm into realms/, deletes the files of realms that
// collapsed, and writes the commit message that becomes this record's chronicle.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const SystemEngine = require('../engine/system.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realmsDir = path.join(root, 'realms');
const metaPath = path.join(root, 'multiverse.json');
const msgFile = process.env.MSG_FILE || path.join(os.tmpdir(), 'the-system-record.txt');

const E = SystemEngine();
const now = Date.now();
const fmt = E.fmt;

function readJSON(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

function duration(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'}`;
  const h = Math.floor(m / 60), mm = m % 60;
  if (h < 48) return `${h} hour${h === 1 ? '' : 's'}${mm ? `, ${mm} minute${mm === 1 ? '' : 's'}` : ''}`;
  const d = Math.floor(h / 24);
  return `${d} days, ${h % 24} hours`;
}

const meta = readJSON(metaPath);
// GitHub's own schedule and the relay can both start a tick. When a record was made only a short
// while ago, a scheduled run stands down instead of writing a near-empty one.
const minGap = Number(process.env.MIN_GAP_MINUTES || 0);
if (meta && minGap && now - (meta.savedAt || 0) < minGap * 60000) {
  console.log(`The last record is only ${Math.round((now - meta.savedAt) / 60000)} minutes old, so this run stands down.`);
  process.exit(0);
}
const before = new Set(fs.existsSync(realmsDir) ? fs.readdirSync(realmsDir).filter(f => f.endsWith('.json')) : []);
let A, elapsed = 0, began = false, cycled = 0;
// Ending a cycle is only for the System's creator or an appointed Guardian. The workflow checks
// guardians.json before it ever sets NEW_CYCLE.
const newCycleBy = process.env.NEW_CYCLE ? (process.env.CYCLE_BY || 'The creator') : '';

if (meta) {
  const realms = {};
  for (const id of meta.order || []) {
    const f = meta.files && meta.files[id];
    const d = f && readJSON(path.join(realmsDir, f));
    if (d) realms[id] = d;
  }
  E.restoreAll(meta, realms, true);
  elapsed = Math.max(0, now - (meta.savedAt || now));
  cycled = E.M.cycle || 1;
  if (newCycleBy) { E.newCycle(newCycleBy, now); elapsed = 0; }
  // Most of the gap is played out as unseen time; the last ~33 seconds (20 years) are stepped
  // being by being, so minds are born, compete and are selected in every tick. The window shrinks
  // when there are many realms, so a tick takes about the same time however crowded the multiverse is.
  A = E.advance(Math.round(elapsed / 1000 * E.TPS), 300, 2000, 18000);
  cycled = E.M.cycle > cycled ? cycled : 0; // the cycle changed: by the creator, a Guardian, or an Exception's return
  if (cycled) began = true;
} else {
  E.fresh();
  began = true;
  A = E.advance(0);
}

// Write one file per living realm, named after the realm.
fs.mkdirSync(realmsDir, {recursive: true});
const files = {}, used = new Set();
for (const w of E.live()) {
  let f = E.slug(w.spec.name) || w.id;
  if (used.has(f)) f += '-' + w.id;
  used.add(f);
  f += '.json';
  files[w.id] = f;
  fs.writeFileSync(path.join(realmsDir, f), JSON.stringify(E.packLite(w), null, 1) + '\n');
}
const kept = new Set(Object.values(files));
const removed = [...before].filter(f => !kept.has(f));
for (const f of removed) fs.unlinkSync(path.join(realmsDir, f));

const years = elapsed / 1000 * E.TPS / 100;
const notes = E.highlights(A);
const out = E.packMeta();
out.savedAt = now;
out.files = files;
out.record = ((meta && meta.record) || 0) + 1;
out.cur = 'shallows';
out.notes = {years: Math.round(years), real: began ? '' : duration(elapsed), items: notes};
fs.writeFileSync(metaPath, JSON.stringify(out, null, 1) + '\n');

// The commit message is the record's entry in the chronicle.
const year = fmt(E.myear());
let title;
if (cycled) {
  title = `Cycle ${E.M.cycle} began`;
} else if (began) {
  title = 'The System began';
} else {
  const parts = [];
  if (A.gone.length) parts.push(A.gone.length === 1 ? `${A.gone[0]} collapsed` : `${A.gone.length} realms collapsed`);
  if (A.born.length) parts.push(A.born.length === 1 ? `${A.born[0]} formed` : `${A.born.length} realms formed`);
  if (A.made.length) parts.push(`${A.made.length} ${A.made.length === 1 ? 'reality was' : 'realities were'} made by its people`);
  title = `Year ${year}: ${parts.length ? parts.join(', ') : `${fmt(years)} more years passed`}`;
}
const events = A.m.slice(-14);
const body = [
  cycled
    ? (() => { const c = E.M.cycles[E.M.cycles.length - 1]; return `${c.auto ? `${c.by} returned to the source, and the System reloaded` : `${c.by} ended the cycle`} after ${fmt(c.years)} years of cycle ${c.n}. Three anchor realms hold life again, each a universe sealed from the others.`; })()
    : began
    ? 'Three anchor realms hold life, each a universe sealed from the others: the Shallows, the Drift and the Ember Reach. Everything else will have to form on its own.'
    : `${duration(elapsed)} of real time since the last record. That was ${fmt(years)} years in the System.`,
  '',
  ...notes.map(n => `- ${n}`),
  ...(events.length ? ['', 'From the multiverse chronicle:', ...events.map(e => `- ${e}`)] : []),
  '',
  `Realms now: ${E.live().map(w => `${w.spec.name} (${fmt(w.beings.length)})`).join(', ')}.`,
].join('\n');
fs.writeFileSync(msgFile, `${title}\n\n${body}\n`);

console.log(title);
console.log(body);
if (removed.length) console.log(`\nDeleted: ${removed.join(', ')}`);
