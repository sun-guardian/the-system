#!/usr/bin/env node
// The tick: advances the shared System from its last record to now and writes it back.
//
// On the main branch (the living chronicle):
//   multiverse.json        the multiverse's own state and an index of its universes
// On the state branch (only ever the latest snapshot, so the history stays small even with a
// record every few minutes):
//   universes/<name>.json  one file per living universe: its laws, galaxies, planets and chronicle
//   planets/<id>.json      one file per planet that can hold life: its peoples, towns and history
//
// It also writes the commit message that becomes this record's entry in the chronicle.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const SystemEngine = require('../engine/system.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metaPath = path.join(root, 'multiverse.json');
const uniDir = path.join(root, 'universes'); // where universes lived on main before they moved
const oldRealmsDir = path.join(root, 'realms');
const stateIn = path.resolve(process.env.STATE_DIR || path.join(root, 'state'));
const stateOut = path.resolve(process.env.STATE_OUT || path.join(root, 'state-out'));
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

let A, elapsed = 0, began = false, cycled = 0, converted = false;
// Ending a cycle is only for the System's creator or an appointed Guardian. The workflow checks
// guardians.json before it ever sets NEW_CYCLE.
const newCycleBy = process.env.NEW_CYCLE ? (process.env.CYCLE_BY || 'The creator') : '';

if (meta) {
  let data;
  if (meta.uorder) {
    // a record with universes, galaxies and planets
    data = {universes: {}, planets: {}};
    for (const [uid, f] of Object.entries(meta.files || {})) {
      const d = readJSON(path.join(stateIn, 'universes', f)) || readJSON(path.join(uniDir, f));
      if (!d) continue;
      data.universes[uid] = d;
      for (const P of d.planets || []) {
        const pd = readJSON(path.join(stateIn, 'planets', `${P.id}.json`));
        if (pd) data.planets[P.id] = pd;
      }
    }
  } else {
    // an older record of one-world realms: each realm becomes a universe
    data = {realms: {}};
    for (const [id, f] of Object.entries(meta.files || {})) {
      const d = readJSON(path.join(oldRealmsDir, f));
      if (d) data.realms[id] = d;
    }
    converted = true;
  }
  E.restoreAll(meta, data, true);
  elapsed = Math.max(0, now - (meta.savedAt || now));
  cycled = E.M.cycle || 1;
  if (newCycleBy) { E.newCycle(newCycleBy, now); elapsed = 0; }
  // Most of the gap is played out as unseen time, in up to 40 stretches. At the end, the busiest
  // planets that have waited longest are stepped being by being for 20 years, so minds are born,
  // compete and are selected; the rest get one more stretch of unseen time. A short gap gets fewer
  // stretches and fewer planets stepped, so a record every few minutes stays cheap: about one
  // planet's minds for every 7 minutes of real time, at least two and at most nine.
  const gapMin = elapsed / 60000;
  const stretches = Math.max(4, Math.min(40, Math.round(gapMin * 40 / 180)));
  const stepped = Math.max(2, Math.min(9, Math.round(gapMin / 7)));
  A = E.advance(Math.round(elapsed / 1000 * E.TPS), stretches, 2000, 2000 * stepped);
  cycled = E.M.cycle > cycled ? cycled : 0; // the cycle changed: by the creator, a Guardian, or an Exception's return
  if (cycled) began = true;
} else {
  E.fresh();
  began = true;
  A = E.advance(0);
}

// a fresh snapshot for the state branch: universes and planets
fs.rmSync(stateOut, {recursive: true, force: true});
fs.mkdirSync(path.join(stateOut, 'universes'), {recursive: true});
fs.mkdirSync(path.join(stateOut, 'planets'), {recursive: true});
const before = new Set(Object.values((meta && meta.files) || {}));
const files = {}, used = new Set(), index = [];
const G = E.genCount();
for (const U of E.ulive()) {
  let f = E.slug(U.spec.name) || U.id;
  if (used.has(f)) f += '-' + U.id;
  used.add(f);
  f += '.json';
  files[U.id] = f;
  const d = E.packUniverse(U);
  fs.writeFileSync(path.join(stateOut, 'universes', f), JSON.stringify(d) + '\n');
  const living = d.planets.filter(P => P.pop > 0);
  const links = {};
  for (const P of d.planets) for (const r of P.doors || []) if (r.u && r.u !== U.id) links[r.u] = (links[r.u] || '') + r.kind[0];
  index.push({
    id: U.id, name: U.spec.name, file: f, kind: U.spec.kind, tint: U.spec.tint, stab: Math.round(U.stab * 1e4) / 1e4, dying: d.dying, t: U.t,
    galaxies: d.galaxies.length, planets: d.planets.length, living: living.length,
    pop: living.reduce((a, P) => a + P.pop, 0), towns: living.reduce((a, P) => a + P.towns, 0),
    great: living.reduce((a, P) => a + P.great, 0), links, room: U.spec.room || 6, bud: U.spec.bud || 1, parent: U.spec.parent || '', exc: d.planets.some(P => P.exc) ? 1 : 0, km: d.planets.some(P => P.km) ? 1 : 0,
    // what the pages need to carry stability forward between records: the stability lost each
    // year is sa * (1 + .5 * max(0, G / rm - 1)), where G counts the universes that aren't anchors
    ...(U.spec.kind === 'anchor' ? {} : {sa: E.strain(U.spec, 0) * U.spec.decay, rm: E.rg(U.spec, 'room')}),
  });
}
const kept = new Set(Object.values(files));
const removed = [...before].filter(f => !kept.has(f));
// universes used to live on main; once they're on the state branch, main keeps only the record
if (fs.existsSync(uniDir)) fs.rmSync(uniDir, {recursive: true, force: true});
if (converted && fs.existsSync(oldRealmsDir)) fs.rmSync(oldRealmsDir, {recursive: true, force: true});

let bytes = 0;
for (const w of E.live()) {
  const s = JSON.stringify(E.packLite(w));
  bytes += s.length;
  fs.writeFileSync(path.join(stateOut, 'planets', `${w.id}.json`), s);
}
fs.writeFileSync(path.join(stateOut, 'README.md'), 'This branch holds only the latest snapshot of every universe and planet in The System. It is replaced on every tick. The history lives on the main branch.\n');

const years = elapsed / 1000 * E.TPS / 100;
const notes = E.highlights(A);
const out = E.packMeta();
out.savedAt = now;
out.files = files;
out.universes = index;
out.G = G;
out.uniOn = 'state'; // universes are read from the state branch now
out.record = ((meta && meta.record) || 0) + 1;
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
  if (A.gone.length) parts.push(A.gone.length === 1 ? `${A.gone[0]} collapsed` : `${A.gone.length} universes collapsed`);
  if (A.born.length) parts.push(A.born.length === 1 ? `${A.born[0]} formed` : `${A.born.length} universes formed`);
  if (A.ships) parts.push(`${fmt(A.ships)} ${A.ships === 1 ? 'ship' : 'ships'} between worlds`);
  title = `Year ${year}: ${parts.length ? parts.join(', ') : `${fmt(years)} more years passed`}`;
}
const events = A.m.slice(-14);
const UL = E.ulive();
const body = [
  cycled
    ? (() => { const c = E.M.cycles[E.M.cycles.length - 1]; return `${c.auto ? `${c.by} returned to the source, and the System reloaded` : `${c.by} ended the cycle`} after ${fmt(c.years)} years of cycle ${c.n}. Three anchor universes hold life again, each sealed from the others.`; })()
    : began
    ? 'Three anchor universes, each sealed from the others: the Shallows, the Drift and the Ember Reach. Life holds on a few of their worlds. Everything else will have to start on its own.'
    : `${duration(elapsed)} of real time since the last record. That was ${fmt(years)} years in the System.`,
  ...(converted ? ['', 'The System looked again and found that every realm was a universe of its own, full of galaxies and planets. Each old realm is now one planet among many in its universe.'] : []),
  '',
  ...notes.map(n => `- ${n}`),
  ...(events.length ? ['', 'From the multiverse chronicle:', ...events.map(e => `- ${e}`)] : []),
  '',
  `Universes now: ${index.map(u => `${u.name} (${u.living} living ${u.living === 1 ? 'planet' : 'planets'}, ${fmt(u.pop)} beings)`).join(', ')}.`,
].join('\n');
fs.writeFileSync(msgFile, `${title}\n\n${body}\n`);

console.log(title);
console.log(body);
console.log(`\nPlanet snapshot: ${E.live().length} planets, ${(bytes / 1e6).toFixed(1)} MB.`);
if (removed.length) console.log(`Collapsed: ${removed.join(', ')}`);
