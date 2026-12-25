// The System in code: every glyph means one thing, and every sentence can be read back from its glyphs alone.
// Created by Ryan Yorke.
// Usage: node tests/glyphs.test.js [folder with a snapshot: control.json, universes/, worlds/ and multiverse.json]
'use strict';
const fs = require('fs'), path = require('path'), G = require('../assets/glyphs.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
ok(G.STROKES.length === 122 && G.W.length === 122 + G.REAL.length && G.W.every(w => w && w.w), `all ${G.W.length} glyphs have a meaning`);
ok(G.REAL.length === 1072 && new Set(G.REAL.map(x => x.cp)).size === 1072 && G.REAL.every(x => x.cp >= 0x13000 && x.cp <= 0x1342F), 'all 1,072 of Unicode\'s Egyptian hieroglyphs are here, each once');
ok(G.REAL.filter(x => /^(A1|D10|G17|L1|V11D|AA32)$/.test(x.code)).map(x => x.cp.toString(16)).join() === '13000,13080,13153,131a3,1342f,1342e', 'their numbers match their code points');
ok(Object.keys(G.DRAWN).length === 18 && Object.values(G.DRAWN).every(g => g >= G.H0), 'the gods are drawn from the real signs');
ok(new Set(G.W.map(w => w.k)).size === G.W.length, 'no two glyphs share one');
ok(new Set(G.STROKES).size === 122, 'no two glyphs are drawn the same');
ok(new Set(Object.values(G.LETTER)).size === 26 + 1, 'every letter and the space has a sound of its own');
ok(Object.keys(G.NAMES).length === 55, 'the 55 Egyptian signs are named: ' + ['Eye of Ra', 'Eye of Horus', 'Ra', 'Horus', 'Anubis', 'Isis', 'Osiris'].filter(n => Object.values(G.NAMES).includes(n)).join(', '));
ok(Array.from({ length: 38 }, (_, i) => G.E0 + i).every(g => g === G.CART ? G.SAY[g] === undefined : /^[a-z]$/.test(G.SAY[g])), 'every Egyptian sign but the cartouche is a letter too');

const same = (s, y) => {
  const g = G.encode(s), d = G.decode(g), want = s.f.map(([k, v]) => [k, v == null ? null : typeof v === 'object' ? +v.x : typeof v === 'number' ? G.three(v) : G.BY[k].c === 'as' ? v : G.plain(v)]);
  const got = d && d.f.map(([k, v]) => [k, typeof v === 'string' && G.BY[k].c !== 'as' ? v.toLowerCase() : v]);
  return !!d && !d.cut && d.n === s.n && d.name.toLowerCase() === G.plain(s.name || '') && got.length === want.length && got.every(([k, v], i) => k === want[i][0] && (typeof v === 'number' ? Math.abs(v - want[i][1]) <= Math.abs(want[i][1]) * 1e-9 : v === want[i][1]));
};
for (const n of [0, 7, 999, 9999, 10000, 48646000, 6959181674, 99950, 123456, 1.68e12]) ok(same({ n: 'universe', name: 'The Iron Reach', f: [['galaxy', n], ['star', 3]] }), `the number ${n} reads back as ${G.three(n)}`);

// the kinds of things that happen, as the engines tell them, each with a sentence that says the same
const TOLD = ['Hobro opened trade between the Vrozesh and the Nyshaneind.', 'The Codo learned metal from the vents, through Nuecian: the first on Selazyani.', 'Anoul of the Selild founded Kakailu, a faith of a giver of rain and harvest, breaking from Selain.', 'The Potyst took up Kuxorar.', 'Vefus of the Nyshaneind built a great assembly.', 'Dravfashor of the Selild grew into a great city.', 'The Peikund founded Fypoelial on Leymkhov, Khaistnex leading the way.', 'The Codo founded Vefus.',
  'Mebo, ruler of the Nyshaneind, went to war against the Codo.', 'The Codo defeated the Selild, and took Vefus.', 'The Codo conquered the Selild and took their lands.', 'The Codo wiped out the Selild.', 'The Codo and the Selild made peace, through Mebo.', 'Famine struck the Codo; 12 in every hundred died.', 'A plague swept the towns of the Codo; 9 in every hundred died.', 'The last 63 of the Peikund joined the Nyshaneind, and their towns with them.',
  'A part of the Codo broke away under Mebo and became a people of their own, the Selild.', 'Led by Mebo, settlers of the Codo reached the far shore of Vael and became the Selild.', 'A ship of the Zirind left Eleker for Thartheth, carrying Breseiv and thousands more.', 'Kaigael of the Potyst, who built a great temple in Qerasela, became a legend.', 'The air of Selazyani began to warm with the smoke of engines.', 'Seeing their world warm, the Bexol turned to cleaner power.', 'Gamai swallowed the smaller galaxy Ciavair.', 'A cycle ended in The Iron Reach: the Source won. Cycle 3 began.'];
for (const t of TOLD) { const f = G.news([{ y: 10, t }])[0], s = f && f.make(25), w = s && G.tell(G.decode(G.encode(s))); ok(s && same(s) && /15 years ago\.$/.test(w) && !/undefined|Something happened/.test(w), `${t.slice(0, 60)} -> ${w}`) }

const dir = process.argv[2];
if (dir) {
  const J = p => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8')), meta = J('multiverse.json'), C = J('control.json'), used = new Set(), first = {};
  for (const id of meta.universes) {
    const U = J(`universes/${id}.json`), X = C.u[id], worlds = fs.readdirSync(path.join(dir, 'worlds')).filter(f => f.startsWith(id + '-')).map(f => J('worlds/' + f));
    const all = [G.clock(), ...G.sky(U, meta.summaries.find(s => s.id === id)), ...G.hidden(X, C.ones, U), ...worlds.flatMap(w => [...G.life(w), ...G.minds(w, U)])];
    const told = [U.chron, X.chron, ...worlds.filter(w => w.civ).map(w => w.civ.chron)].flat(), happened = [...G.news(told), ...G.doors(X.used)];
    ok(all.slice(1).every(f => f.ref && f.ref.n === f.make(U.t).n), `${U.name}: every sentence but the clock knows what it is about`);
    let wrong = 0, glyphs = 0, words = 0; const y = U.t + 12.34;
    for (const f of [...all, ...happened]) { const s = f.make(y), g = G.encode(s); glyphs += g.length; for (const x of g) used.add(x); if (!same(s)) { if (!wrong++) console.log('     ', JSON.stringify(s), '->', JSON.stringify(G.decode(g))) }
      const t = G.tell(G.decode(g)); if (/undefined|null|NaN|\?/.test(t)) { if (!words++) console.log('     ', t) } (first[s.n] = first[s.n] || []).push(t);
      for (let c = 1; c < g.length; c += 3) { const d = G.decode(g.slice(0, c)); if (d && (!d.cut || /undefined|NaN/.test(G.tell(d)))) { if (!words++) console.log('      cut', c, JSON.stringify(s), G.tell(d)) } } }
    const seen = new Set(); let egypt = 0, glyphs0 = 0; for (const f of all) for (const g of G.encode(f.make(y))) { glyphs0++; if (G.NAMES[g]) { egypt++; seen.add(g) } }
    const idle = Object.keys(G.NAMES).filter(g => !seen.has(+g) && !happened.some(f => G.encode(f.make(y)).includes(+g))).map(g => G.NAMES[g]); ok(idle.length <= 2, `${U.name}: ${55 - idle.length} of 55 Egyptian signs are in use now, ${Math.round(egypt / glyphs0 * 100)}% of every glyph written${idle.length ? ` (waiting: ${idle.join(', ')})` : ''}`);
    const toks = [...all, ...happened].filter(f => { const s = f.make(y), names = [s.name, ...s.f.filter(x => typeof x[1] === 'string' && G.BY[x[0]].c === 'link').map(x => x[1])].filter(Boolean), t = G.tokens(G.encode(s)).filter(x => x.g[x.g.length - 1] === G.CART).map(x => x.w.toLowerCase()); return names.length !== t.length || names.some((n, i) => G.plain(n) !== t[i]) }).length;
    const own = new Map(), mixed = []; for (const f of all) { const s = f.make(y), g = G.ownSign(s); if (!s.name) continue; const d = G.decode(G.encode(s)); if (d.sign !== g || !g) mixed.push(s.name); }
    for (const f of [...all, ...happened]) for (const g of G.encode(f.make(y))) if (g >= G.H0) own.set(g, (own.get(g) || 0) + 1);
    const free = G.REAL.length - Object.keys(G.DRAWN).length; ok(!mixed.length, `${U.name}: everything with a name carries its own hieroglyph, and it reads back`); ok(own.size > free * .98, `${U.name}: ${own.size + Object.keys(G.DRAWN).length} of ${G.REAL.length} real hieroglyphs are in use now`);
    ok(!toks, `${U.name}: every name is picked out of its string`);
    ok(!wrong, `${U.name}: all ${all.length + happened.length} sentences read back exactly (${glyphs} glyphs, ${(glyphs / (all.length + happened.length)).toFixed(1)} each)`);
    ok(!words, `${U.name}: every sentence, whole or cut short, can be put in words`);
    console.log(`     ${happened.length - (X.used || []).length} of ${told.length} chronicle lines have a sentence`);
  }
  console.log(`     words waiting to be needed: ${G.W.filter(w => w.g < G.H0 && !used.has(w.g)).map(w => w.w).join(', ')}`);
  for (const k in first) for (const i of [0, Math.floor(first[k].length / 2)]) console.log(`     ${k}: ${first[k][i]}`);
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
