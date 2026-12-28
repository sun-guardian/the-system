#!/usr/bin/env node
// The tick: advances the System from its last record to now on the real clock, and writes the record back.
// Created by Ryan Yorke.
//
// On the main branch (the chronicle):
//   multiverse.json          the multiverse: its clock, its chronicle and marks, a summary of each universe,
//                            and the snapshot it belongs to (stateSha, written by the workflow)
// On the state branch (only ever the latest snapshot, so main's history stays small):
//   universes/<u>.json       each universe: its laws, galaxies, star systems, planets and chronicle
//   worlds/<u>-<p>.json      each world's life: its species, regions and minds
//   control.json             each universe's Source and those who resist it, and every One's record
//
// The first tick, with no record yet, is the big bang. It also writes the commit message that becomes this
// record's entry in the chronicle.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../engine/cosmos.js');
require('../engine/life.js');      // life plugs into the cosmos engine
require('../engine/control.js');   // and so does the Source, with those who resist it
require('../engine/others.js');    // and the other worlds that think, and what passes between them

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metaPath = path.join(root, 'multiverse.json');
const stateIn = path.resolve(process.env.STATE_DIR || path.join(root, 'state'));
const stateOut = path.resolve(process.env.STATE_OUT || path.join(root, 'state-out'));
const msgFile = process.env.MSG_FILE || path.join(os.tmpdir(), 'the-system-record.txt');
// the real moment this tick reaches; TICK_NOW lets a test play the real clock faster
const now = +process.env.TICK_NOW || Date.now();

const readJSON = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch (e) { return null } };
const fmt = n => Math.round(n).toLocaleString('en-US');
function years(y) {
  y = Math.max(0, Math.round(y)); const f = (v, d) => String(+v.toFixed(d));
  if (y >= 1e9) return f(y / 1e9, y >= 1e10 ? 1 : 2) + ' billion years';
  if (y >= 1e6) return f(y / 1e6, y >= 1e8 ? 0 : 1) + ' million years';
  return fmt(y) + (y === 1 ? ' year' : ' years');
}

const E = C.create();
const meta = readJSON(metaPath);
let before = null;
if (meta && meta.era === 2 && Array.isArray(meta.universes)) {
  // the record of the second era: read it back exactly as it was written
  const rec = { meta: { ...meta }, universes: {}, worlds: {}, control: readJSON(path.join(stateIn, 'control.json')) };
  for (const k of ['summaries', 'record', 'stateSha', 'files']) delete rec.meta[k];
  for (const id of meta.universes) {
    const U = readJSON(path.join(stateIn, 'universes', `${id}.json`));
    if (!U) { console.error(`The snapshot is missing universe ${id}; nothing is written.`); process.exit(1) }
    rec.universes[id] = U;
  }
  const wd = path.join(stateIn, 'worlds');
  for (const f of fs.existsSync(wd) ? fs.readdirSync(wd) : []) {
    if (!f.endsWith('.json')) continue;
    const i = f.indexOf('-'), W = readJSON(path.join(wd, f)); if (i < 0 || !W) continue;
    rec.worlds[f.slice(0, i) + '/' + f.slice(i + 1, -5)] = W;
  }
  if (!rec.control) { console.error('The snapshot is missing the record of control; nothing is written.'); process.exit(1) }
  E.unpack(rec);
  before = { year: meta.year, savedAt: meta.savedAt, chron: (meta.chron || [])[0] || null, record: meta.record || 0 };
  E.advance(Math.max(0, now - meta.savedAt));
} else {
  // the very first launch: a big bang
  E.start({ launched: now });
}

// ---- the snapshot, for the state branch
const out = E.pack();
out.meta.savedAt = now;
fs.rmSync(stateOut, { recursive: true, force: true });
for (const d of ['universes', 'worlds']) fs.mkdirSync(path.join(stateOut, d), { recursive: true });
let bytes = 0;
const write = (rel, o) => { const s = JSON.stringify(o); bytes += s.length; fs.writeFileSync(path.join(stateOut, rel), s) };
for (const [id, U] of Object.entries(out.universes)) write(`universes/${id}.json`, U);
for (const [k, W] of Object.entries(out.worlds || {})) write(`worlds/${k.replace('/', '-')}.json`, W);
write('control.json', out.control);
fs.writeFileSync(path.join(stateOut, 'README.md'), 'This branch holds only the latest snapshot of The System: every universe, the life on every world, and the hidden side of each universe. It is replaced on every tick. The chronicle lives on the main branch.\n');

// ---- the record, for main
const M = E.M;
const record = { ...out.meta, summaries: M.universes.map(id => E.summary(E.univ[id])), record: (before ? before.record : 0) + 1 };
fs.writeFileSync(metaPath, JSON.stringify(record, null, 1) + '\n');

// ---- the chronicle entry: what the multiverse saw since the last record
const fresh = [];
for (const c of M.chron) { if (before && before.chron && c.y === before.chron.y && c.t === before.chron.t) break; if (before && c.y < Math.floor(before.year) - 1) break; fresh.push(c) }
const when = M.firstMinds ? `Year ${fmt(M.year - M.firstMinds.year)} of minds` : `${years(M.year)} after the big bang`;
const S = record.summaries, living = S.reduce((a, s) => a + (s.living || 0), 0), minds = S.reduce((a, s) => a + (s.minds || 0), 0), ones = S.filter(s => s.one);
const many = (n, one, more) => `${fmt(n)} ${n === 1 ? one : more}`;
const state = ones.length ? `a One lives: ${ones.map(s => s.one.name).join(', ')}` : minds ? `${many(living, 'world', 'worlds')} with life, ${minds} with minds` : living ? `${many(living, 'world', 'worlds')} with life` : many(S.reduce((a, s) => a + s.galaxies, 0), 'galaxy', 'galaxies');
const head = !before ? 'The big bang. The second era of The System begins.' : fresh.length ? fresh[fresh.length - 1].t : state;
const short = t => t.length > 110 ? t.slice(0, 107).replace(/\s+\S*$/, '') + '…' : t;
const lines = fresh.slice().reverse().slice(0, 40).map(c => `- ${c.t}`);
const stage = C.STAGES[M.stage];
const msg = `${when}: ${short(head.replace(/\.$/, ''))}\n\n${lines.length ? lines.join('\n') + '\n\n' : ''}${M.universes.length} universe${M.universes.length === 1 ? '' : 's'}; ${state}. ${stage.label}: the clock runs at ${stage.rate >= 1 ? years(stage.rate * 3600) + ' an hour' : stage.rate * 60 >= 1.5 ? Math.round(stage.rate * 60) + ' years a minute' : 'a year every ' + Math.round(1 / stage.rate / 60) + ' minutes'}.\nRecord ${record.record}${before ? `, ${Math.round((now - before.savedAt) / 60000)} minutes after the last` : ''}; snapshot ${(bytes / 1e6).toFixed(1)} MB.\n`;
fs.writeFileSync(msgFile, msg);
console.log(msg);
