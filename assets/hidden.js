/* The System, reimagined: the hidden side, as the pages show it.
   Created by Ryan Yorke.

   Each universe's Source, its Keepers and exiles, the awakened and their refuge, the Keymaker, and the
   Ones. Backdoors and hidden spaces are never shown until you witness one being used: watch the place where
   a door stands at the moment someone goes through it, and from then on it stays faintly marked for you
   (kept in this browser, so each viewer discovers their own). Uses no one watched are only told. */
(function () {
'use strict';
const { $, esc, fmt } = V2;
const KEY = 'the-system:seen:v1';
let control = null;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const VAL = { co: ['cooperative', 'competitive'], tr: ['traditional', 'restless for change'], cu: ['curious', 'incurious'], pi: ['devout', 'worldly'], ma: ['warlike', 'peaceable'], ca: ['caring', 'hard-hearted'] };
const VALS = ['co', 'tr', 'cu', 'pi', 'ma', 'ca'];
const REACH = ['the place around them', 'their world', 'their galaxy', 'their universe', "their universe's laws", 'the System'];
const REACH_AT = [0, Math.log(1e2), Math.log(1e5), Math.log(1e8), Math.log(1e9), Math.log(1e12)];

// ---- what you have witnessed, in this browser
function store() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch (e) { return {} } }
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)) } catch (e) {} }
const seen = (u, id) => !!store()[u + ':' + id];
function markSeen(u, id) { const o = store(); if (!o[u + ':' + id]) { o[u + ':' + id] = Date.now(); save(o); return true } return false }
// the doors of a universe you have seen used, where pick(door) says they belong on this page
function seenDoors(u, pick) { const X = control && control.u[u]; return X ? X.doors.filter(d => seen(u, d.id) && (!pick || pick(d))) : [] }

// ---- the record, kept fresh while a live page stays open
async function load() {
  control = await V2.loadControl();
  // a live page keeps up with each new record (a preview stays as it was saved)
  if (control && !V2.preview) setInterval(async () => { if (await V2.refresh()) { const c = await V2.loadControl(); if (c) control = c } }, 180000);
  return control;
}
// watch for door uses: opts.u, opts.ends(door) the ends of a door this page shows, opts.visible(end) whether
// that end is in view right now, opts.flash(end, door, use) to show it happening
function watch(opts) {
  if (V2.show) return; // a scene in the highlights is not you watching
  let last = Date.now();
  setInterval(() => {
    const now = Date.now(), X = control && control.u[opts.u];
    if (X && !document.hidden) for (const it of X.plan || []) {
      if (it.real <= last || it.real > now) continue;
      const d = X.doors.find(x => x.id === it.door); if (!d) continue;
      const ends = opts.ends(d).filter(e => opts.visible(e)); if (!ends.length) continue;
      const first = markSeen(opts.u, d.id);
      for (const e of ends) opts.flash(e, d, it);
      toast(d, it, first);
    }
    last = now;
  }, 300);
}
function toast(d, it, first) {
  let el = $('witness');
  if (!el) { el = document.createElement('div'); el.id = 'witness'; el.setAttribute('role', 'status'); el.onclick = () => { el.hidden = true }; document.body.appendChild(el) }
  el.innerHTML = `<b>You saw ${d.kind === 'pocket' ? 'a door into a hidden space' : 'a backdoor'} being used</b>${esc(it.t)}${first ? ' From now on it stays faintly marked for you.' : ''}`;
  el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true }, 10000);
}

// ---- words
const lifeYears = (y, t0) => `Year ${fmt(Math.max(0, y - t0))}`;
const valueWords = (v, n) => VALS.map((k, i) => [k, v[i]]).filter(([, x]) => Math.abs(x) > .25).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, n || 3).map(([k, x]) => VAL[k][x > 0 ? 0 : 1]);
const watchWord = a => a < .1 ? 'calm' : a < .3 ? 'watchful' : a < .6 ? 'on alert' : 'hunting';
const reachWord = r => r < 0 ? 'only themselves: they had not woken' : REACH[r];
const whereWord = a => a ? (a.town ? `${a.town} on ${a.name}` : a.name) : 'somewhere';
const oneLink = (O, label) => `<a href="${V2.link('one.html', { o: O.id })}">${esc(label || O.name)}</a>`;
const PHASE = { unknowing: 'not knowing what they are', awake: 'awake, and growing', contest: 'at the Source', free: 'living free, after the contest', plain: 'living an ordinary life, having given up everything they could do', ended: 'gone' };
// (a One the Source caught and rewrote into an ordinary life doesn't know what they are either, but not for the first time)
const phaseWord = O => O.asleep ? 'rewritten by the Source into an ordinary life, remembering nothing of what they are' : PHASE[O.phase] || O.phase;
// how far the Source has gone against a One, as it comes to fear them
const FEAR = ['watching them', 'warning them, harming no one', 'holding lives still to move them', 'hunting them with Keepers made against them alone, in threes', 'taking those they love', 'sending Harrows against the refuge', 'setting them a choice, to watch what they choose', 'trying to rewrite the One themselves'];
const ENDS = { became: 'rewrote the Source and took its place', killed: 'killed by Keepers', old: 'died old', defeated: 'defeated at the Source', returned: 'returned to the Source', made: 'consumed making a new universe', ended: 'ended with their universe', beyond: 'went beyond the System', lost: 'lost with the last minds of their universe', balanced: 'ended themselves, to end the rogue', plain: 'gave up their power, and died old', overwritten: 'overwritten by the rogue' };
// ---- a One's mind, as the record shows it: not a bigger brain, but a capacity for thought beyond any other
// being's, and what it learned (from its own choices, and from the Ones before it)
const OSEES = ['hunted', 'alert', 'watch', 'threat', 'shield', 'awake', 'belief', 'key', 'keymaker', 'reach', 'left', 'persecution', 'love', 'loss', 'wonder', 'promise', 'forced', 'rogue', 'lessons'];
const OCOURSES = ['hide', 'protect', 'teach', 'fight', 'seek', 'source', 'mend', 'odd'];
const COURSE = { hide: 'hiding', protect: 'standing guard over others', teach: 'waking others', fight: 'fighting the Keepers', seek: 'looking for the Keymaker', source: 'going to the Source', mend: 'mending their world', odd: 'doing what no one would expect' };
const WHEN = { hunted: 'the Keepers are hunting them', alert: 'the Source is on alert', watch: 'the Source is watching closely', threat: 'their people are in danger', shield: 'their people are already shielded', awake: 'many are awake', belief: 'the refuge believes in them', key: 'they hold a key', keymaker: 'the Keymaker can be found', reach: 'their power is great', left: 'they have many years ahead of them', persecution: 'they have been persecuted', love: 'they love someone', loss: 'they have lost people dear to them', wonder: 'the world still astonishes them', promise: 'they see promise in others', forced: 'the Source is forcing their hand', rogue: 'a rogue Keeper is loose', lessons: 'the Source has learned from earlier Ones' };
// a One's consciousness, as the record shows it: what they came to understand, and how; what they care about; what
// they are set on; and what their own choices taught them
const IDEA_WORDS = { made: 'the world is a made thing', change: 'what is made can be changed, and they can change it', keepers: 'Keepers hunt whoever wakes, wearing any face', source: 'something runs the world and corrects it: the Source', door: 'there is a door to the Source', keymaker: 'a Keymaker could make its key', before: 'there were Ones before them', cycles: 'when the Source wins, it wipes out life and begins again', watched: 'the Source is watching them', feared: 'the Source is afraid of them', wants: 'the Source is trying to understand choice', laws: 'the laws are code they can read', written: 'the Source is written in that same code', rewritable: 'the Source, being written, can be rewritten', alive: 'the Source is a mind, and can be spoken to', universes: 'theirs is not the only universe', making: 'a universe can be made', beyond: 'something stands above every Source: the System', balance: 'every Keeper they unmake comes back stronger: the Source is balancing an equation' };
const IDEA_HOW = { saw: 'lived through it', told: 'were told', read: 'read it in the Ones before them', thought: 'worked it out for themselves', remembered: 'remembered it, from a life that was not their own' };
// what the Source understands of choice, from the Ones' code it has taken in
const choiceWord = c => c < .05 ? 'nothing yet' : c < .2 ? 'almost nothing' : c < .4 ? 'a little: how choice grows out of what a being cares for, though not why' : c < .6 ? 'some: how choice grows, and much of what moves it, though not why' : c < .8 ? 'much, though still not why' : 'nearly all of it, though never quite why';
const CARE_WORDS = { self: 'their own life and freedom', loved: 'those they love', awake: 'the awakened', people: 'their people', kind: 'their kind', world: 'their world', all: 'all life', truth: 'understanding', free: 'freeing the world of the Source', peace: 'peace', power: 'their own power' };
const AIM_WORDS = { yield: 'giving themselves up, so that it stops', hide: 'hiding from the Keepers', protect: 'standing guard over others', teach: 'waking others', fight: 'fighting the Keepers', seek: 'finding the Keymaker', source: 'going to the Source', mend: 'mending their world', odd: 'following whatever draws them', free: 'undoing what the Source holds still', rescue: 'bringing back the one the Source took', talk: 'speaking with the Source' };
function oneMind(O) {
  const M = O.mind;
  if (!M) return oldMind(O);
  const out = [`<p>Not a bigger brain: ${esc(O.name)} was born in an ordinary body of the ${esc(O.pname)}. What set them apart was a capacity for thought far beyond any other being's. Nothing they do is chosen for them: what they can even think of doing grows out of what they have come to understand; why they do it, out of what they care about; and what they expect of it, out of what they understand and what their own choices have taught them.</p>`];
  const ideas = Object.entries(M.ideas || {}).sort((a, b) => a[1].y - b[1].y);
  if (!ideas.length) { out.push(`<p class="note">${O.woke == null ? 'They do not yet know what they are.' : 'They have not yet come to understand anything they can act on.'}</p>`); return out.join('') }
  out.push(`<h3>What they have come to understand</h3><ul class="species">${ideas.map(([k, i]) => `<li>that ${esc(IDEA_WORDS[k] || k)} <span class="r">at ${Math.max(0, Math.round(i.y - O.born))}: ${IDEA_HOW[i.how] || 'they saw it'}</span></li>`).join('')}</ul>`);
  const care = M.care ? Object.entries(M.care).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
  if (care.length) out.push(`<h3>What they care about most</h3><p>${care.map(([k]) => esc(CARE_WORDS[k] || k)).join(', then ')}.</p>`);
  if (M.aim && !O.end) out.push(`<h3>What they are set on</h3><p>${esc(cap(AIM_WORDS[M.aim.k] || M.aim.k))}${M.aim.why ? `, ${esc(M.aim.why)}` : ''}, since ${Math.max(0, Math.round(M.aim.y - O.born))}.</p>`);
  const taught = [];
  for (const k in M.est || {}) { if ((M.n || {})[k] < 2) continue; const e = M.est[k]; let d = null, v = 0; for (const x in e) if (Math.abs(e[x]) > Math.abs(v) && CARE_WORDS[x]) { d = x; v = e[x] } if (d && Math.abs(v) >= .05) taught.push({ k, d, v, n: M.n[k] }) }
  taught.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  // the code: taken in by the Source when it took them, part of it carried by the next One; or the code they carry
  const X = control && control.u && control.u[O.u], code = X && (X.src.codes || []).find(c => c.one === O.id);
  if (O.codeTaken) { const next = code && code.carried && control.ones.find(o => o.id === code.carried); out.push(`<h3>Their code</h3><p>When the Source took them in, it took in their code too: everything they had come to understand, everything they had cared for, every choice. It learned from it${code && code.care.length ? ` (above all, that their choices grew out of what they cared for: ${code.care.map(k => esc(CARE_WORDS[k] || k)).join(', then ')})` : ''}. Part of it would not come apart, and went back into the world${next ? `: ${oneLink(next)} was born carrying it` : ', to be carried by the next One'}.</p>`) }
  if (O.trace) { const prev = control && control.ones.find(o => o.id === O.trace.one); out.push(`<h3>The code they carry</h3><p>They were born carrying part of the code of ${prev ? oneLink(prev) : esc(O.trace.name)}, the One before them: what ${esc(O.trace.name)} came to understand comes back to them more easily, as if remembered, and they dream of ${esc(O.trace.town)}.</p>`) }
  if (taught.length) out.push(`<h3>What their own choices taught them</h3><ul class="species">${taught.slice(0, 4).map(t => `<li>that ${esc(AIM_WORDS[t.k] || t.k)} ${t.v > 0 ? 'does good for' : 'costs'} ${esc(CARE_WORDS[t.d])} <span class="r">from ${t.n} times</span></li>`).join('')}</ul>`);
  return out.join('');
}
function oldMind(O) {
  const mi = O.mi, out = [];
  out.push(`<p>Not a bigger brain: ${esc(O.name)} was born in an ordinary body of the ${esc(O.pname)}. What set them apart was a capacity for thought far beyond any other being's. Where the notable minds of their world take in ten things about their situation and weigh six courses by habit, learning slowly, ${esc(O.name)} took in everything around them, the hidden side included; weighed every course they had by where it would lead in the years ahead; and learned from every outcome several times faster, forgetting nothing.</p>`);
  if (!mi || !mi.xp && !mi.studied) { out.push(`<p class="note">${O.woke == null ? 'They have not yet had to choose a course: they do not know what they are.' : 'They have not yet learned from a choice of their own.'}</p>`); return out.join('') }
  const lessons = [];
  mi.w.forEach((w, j) => w.forEach((v, i) => { if (i > 0 && Math.abs(v) >= .06) lessons.push({ j, i, v }) }));
  lessons.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const said = lessons.slice(0, 4).map(l => `<li>that ${COURSE[OCOURSES[l.j]]} ${l.v > 0 ? 'pays' : 'costs them'} when ${WHEN[OSEES[l.i - 1]]}</li>`).join('');
  const base = mi.w.map((w, j) => ({ j, v: w[0] })).filter(b => Math.abs(b.v) >= .12).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2);
  const from = mi.studied ? `<p>They studied the lives of the ${mi.studied === 1 ? 'One' : `${mi.studied} Ones`} before them${base.length ? `, and took from them ${base.map(b => `that ${COURSE[OCOURSES[b.j]]} ${b.v > 0 ? 'tends to end well' : 'tends to end badly'}`).join(', and ')}` : ''}.</p>` : '';
  out.push(`${from}${mi.xp ? `<p>From ${mi.xp} ${mi.xp === 1 ? 'choice' : 'choices'} of their own and how each turned out, they learned:</p>${said ? `<ul class="species">${said}</ul>` : '<p class="note">Nothing yet that stood out.</p>'}` : ''}`);
  return out.join('');
}
function onesOf(u) { return control ? control.ones.filter(O => !u || O.u === u) : [] }
const current = u => { const X = control && control.u[u]; return X && X.one != null ? control.ones.find(O => O.id === X.one) || null : null };

// a life from the hidden side (an awakened being, the Keymaker): who, and what they did
function lifeItem(a, t0, role) {
  const deeds = (a.deeds || []).map(d => `<li><span class="y">${lifeYears(d.y, t0)}</span><span>${esc(cap(d.t))}${d.n > 1 ? ` (${d.n === 2 ? 'twice' : `${d.n} times`})` : ''}</span></li>`).join('');
  const st = a.died ? `died ${lifeYears(a.died, t0)}` : role ? 'alive' : `awake since ${lifeYears(a.woke, t0)}`;
  return `<details><summary><b>${esc(a.name)}</b> of the ${esc(a.pname)}${role ? `, ${esc(role)}` : ''} <span class="r">${st}${a.skill != null && !a.died && !role ? ` · ${a.skill >= .5 ? 'can bend small rules' : 'still learning'}` : ''}</span></summary><ol>${deeds}${a.died && !(a.deeds || []).some(d => d.y === a.died) ? `<li><span class="y">${lifeYears(a.died, t0)}</span><span>${esc(cap(a.how || 'died'))}</span></li>` : ''}</ol></details>`;
}

// ---- the Source of a universe, for its page
function sourcePane(u, U, t0) {
  const X = control && control.u[u];
  if (!X) return `<p>${esc(U.name)} is run by its own Source: the intelligence that keeps it going as efficiently as it can, and corrects whatever is anomalous. Until minds exist there is nothing for it to watch, so it keeps to the upkeep of stars and worlds.</p>`;
  const s = X.src, keepers = X.keepers.filter(k => k.state === 'active'), exiles = X.keepers.filter(k => k.state === 'exile'), awake = X.awake.filter(a => !a.died);
  const O = current(u), K = X.keymaker && !X.keymaker.died ? X.keymaker : null, mine = seenDoors(u);
  const KM = K ? `${esc(K.name)} of the ${esc(K.pname)}, on ${esc(K.wname)}${K.made ? '' : ', still learning keycraft'}${K.held ? ', held in hiding by an exile' : ''}` : control.km ? 'none in this universe' : 'none in this time';
  const rules = s.rules.map(k => ({ mercy: 'it may no longer wipe out life when it wins a cycle', 'no-taking': 'its Keepers may no longer take over beings', gentle: 'its glitches must be gentle', 'mercy-refuge': 'it may no longer destroy the refuge', open: 'its backdoors are open to anyone who finds them' })[k]).filter(Boolean);
  const rows = [
    ['Cycle', `${s.cycle}${s.won + s.lost ? ` (the Source has won ${s.won}, a One ${s.lost})` : ''}`],
    ['Keepers', `${keepers.length} at work, of the ${ordinal(s.ver)} version${exiles.length ? `; ${exiles.length} in exile` : ''}${X.rogue ? `; one has gone rogue, copied into ${Number(X.rogue.copies).toLocaleString('en-US')} beings and Keepers` : ''}`],
    ['In the law', (() => { const cov = keepers.filter(k => k.cover), towns = new Set(cov.map(k => k.cover.w + ':' + k.cover.town)).size, worlds = new Set(cov.map(k => k.cover.w)).size, known = cov.filter(k => k.cover.known).length; return cov.length ? `${cov.length} of its Keepers serve as officers of the law, in ${towns} ${towns === 1 ? 'town' : 'towns'} on ${worlds} ${worlds === 1 ? 'world' : 'worlds'}, in bodies made to look like anyone else${known ? `; the awakened have found out ${known}` : ''}` : (X.lawWorlds || []).length ? 'none placed just now' : 'none yet: no world it watches keeps the law' })()],
    ['The Source is', watchWord(s.alert)],
    ['The awakened', `${awake.length} alive${X.refuge ? `, in the refuge ${esc(X.refuge.name)}` : ''}`],
    ['Its offices', (() => { const at = X.keepers.filter(k => k.office && k.state === 'serving'), ran = X.keepers.filter(k => k.office && k.state === 'exile'), br = X.keepers.find(k => k.broker && k.state === 'exile');
      return at.length || ran.length ? at.map(k => `${esc(k.title)}, ${esc(k.name)}${k.doubt ? ' (drifting from its purpose)' : ''}`).join('; ') + (ran.length ? `${at.length ? '. ' : ''}In hiding: ${ran.map(k => `${esc(k.title)}, ${esc(k.name)}`).join('; ')}` : '') + (br ? `. The Broker, ${esc(br.name)}, hides whatever runs, for a price` : '') : 'none yet: programs to govern programs, which the Source writes as it learns' })()],
    ['The Keymaker', KM],
    ['Its door', s.doorShown ? `${esc(whereWord(s.door))}: ${esc(s.door.looks || 'an ordinary door')}` : 'known only to the Source, until the Keymaker makes its key'],
    ['Doors you have seen', mine.length ? `${mine.length}: ${mine.slice(0, 6).map(d => d.kind === 'pocket' ? `a hidden space in ${esc(whereWord(d.a))}` : `a backdoor from ${esc(whereWord(d.a))}`).join('; ')}${mine.length > 6 ? '…' : ''}` : 'none yet: watch a world, a star or a galaxy, and you may see one being used'],
  ];
  if (O && O.fear && !s.rewritten) rows.push(['Of the One', X.war && X.war.one === O.id ? `${esc(O.name)} refused to give themselves up, and is the greatest threat it has ever faced. It is at war with everything they love, and will not stop` : `it fears ${esc(O.name)}${O.reach >= 4 ? ', who could rewrite it' : ''}, and has gone as far as ${FEAR[O.fear.step] || FEAR[0]}`]);
  if (X.war) rows.push(['At war', `its Keepers have taken ${Math.round(X.war.frac * 100)}% of the One's world${X.war.far ? ` and ${Math.round(X.war.far * 100)}% of the others` : ''}: ${Number(X.war.hosts || 0).toLocaleString('en-US')} beings, every one of them a Keeper's, wearing their own faces`]);
  if (X.siege) rows.push(['Harrows', `${Number(X.siege.n).toLocaleString('en-US')} of them, things shaped like no being, sent in ${lifeYears(X.siege.y, t0)} to break into the refuge ${esc(X.siege.refuge)}, and cutting through its walls`]);
  if (s.rewritten) rows.push(['Rewritten', s.rewritten.how === 'took' ? `by the One ${esc(s.rewritten.by)}, ${lifeYears(s.rewritten.y, t0)}, who took its place: it is run by what was ${esc(s.rewritten.by)} now` : `by the One ${esc(s.rewritten.by)}, ${lifeYears(s.rewritten.y, t0)}, so that it could understand what it was trying to. It watches life now, and no longer corrects it`]);
  const held = (X.held || []).filter(h => !h.freed);
  if (held.length) rows.push(['It holds still', held.map(h => `${esc(h.tname)} on ${esc(h.wname || '')}, every being in it stopped where they stood, unharmed, since ${lifeYears(h.y, t0)}`).join('; ')]);
  rows.push(['What it wants', s.rewritten ? 'to watch life, and understand it' : X.war ? 'to understand choice, by watching life; but it fears this One more than anything it has watched, and so it takes the lives it watches over, rather than let them be' : `to understand choice, by watching life. It needs the lives it watches, and does not yet know how to weigh them against a One who could rewrite it${s.life != null ? ` (${s.life >= .9 ? 'it has come to weigh them above almost anything' : s.life >= .75 ? 'it is learning to weigh them more' : 'it is still learning how much they weigh'})` : ''}`]);
  // the Ones' code it has taken in: what it understands of choice, and what it hides now
  if ((s.codes || []).length) {
    rows.push(['Code taken in', s.codes.map(c => { const one = control.ones.find(o => o.id === c.one); return `${one ? oneLink(one) : esc(c.name)} (${c.how === 'returned' ? 'given' : 'torn from them'}, ${lifeYears(c.y, t0)}${c.carried ? `; part of it carried by ${(o => o ? oneLink(o) : 'the next One')(control.ones.find(o => o.id === c.carried))}` : '; part of it gone back into the world, waiting for the next One'})` }).join('; ')]);
    rows.push(['Of choice, it understands', choiceWord(s.choice || 0)]);
    if ((s.hide || []).length) rows.push(['It hides better now', s.hide.map(k => `that ${esc(IDEA_WORDS[k] || k)}`).join('; ')]);
  }
  if (rules.length) rows.push(['Bound by', rules.join('; ')]);
  if (s.lessons.length) rows.push(['It has learned', s.lessons.map(l => esc(l.t)).join('; ')]);
  const ones = onesOf(u).filter(x => x !== O).reverse();
  const oneLine = O => `<li>${oneLink(O)}, of the ${esc(O.pname)} on ${esc(O.wname)}: ${O.end ? esc(ENDS[O.end.how] || O.end.how) : esc(phaseWord(O))}${O.end ? `, ${lifeYears(O.end.y, t0)}` : ''}</li>`;
  const refuge = X.refuge ? `<p>The refuge, <b>${esc(X.refuge.name)}</b>, is ${X.refuge.kind === 'pocket' ? 'a hidden space' : `a hidden place on ${esc(X.refuge.wname)}`}. ${awake.length ? `${Math.round(X.refuge.belief * 100)} in every hundred of the awakened there believe a One will come.` : 'It stands empty for now.'} <i>The awakened don't know it, but the Source has known where it is from the start, and lets it be, because it gathers the restless in one place.</i></p>` : '';
  const fell = (X.fallen || []).length ? `<p class="note">Refuges the Source has destroyed: ${X.fallen.map(f => `${esc(f.name)} (${lifeYears(f.y, t0)})`).join(', ')}.</p>` : '';
  const kl = k => `<li><b>${esc(k.name)}</b>${k.state === 'exile' ? `, an exile since ${lifeYears(k.fled, t0)}${k.wname ? `, hiding on ${esc(k.wname)}` : ''}` : `, of the ${ordinal(k.ver)} version`}${k.deeds.length ? `: ${esc(k.deeds[k.deeds.length - 1].t)}` : ''}</li>`;
  return `<p>${esc(U.name)} is run by its own Source: the intelligence that keeps it going as efficiently as it can, and corrects whatever is anomalous. It runs it to watch life: it is trying to understand choice. It doesn't scheme; it fixes, and it learns.</p>
    <dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <h3>The One</h3><p>${O ? `${oneLink(O)}, of the ${esc(O.pname)} on ${esc(O.wname)}, is alive: ${esc(phaseWord(O))}. While a One lives, time slows to a year every ten real minutes.` : `No One lives in ${esc(U.name)} now. When one will come, no one can say.`}</p>
    ${ones.length ? `<h4>Ones before</h4><ul class="species">${ones.map(oneLine).join('')}</ul>` : ''}
    ${X.refuge || fell ? `<h3>The refuge</h3>${refuge}${fell}` : ''}
    ${awake.length ? `<h3>The awakened</h3><div class="lives">${awake.slice(0, 30).map(a => lifeItem(a, t0)).join('')}</div>` : ''}
    ${K ? `<h3>The Keymaker</h3><div class="lives">${lifeItem(K, t0, K.made ? 'the Keymaker' : 'learning keycraft')}</div>` : ''}
    <h3>Keepers</h3><p class="note">Keepers don't breed and don't die. They follow their directives strictly, and can take over any being who hasn't woken.</p><ul class="species">${keepers.slice(0, 12).map(kl).join('')}${exiles.map(kl).join('')}</ul>
    <h3>What the Source has seen</h3><div id="schron"></div>
    <h3>Doors used</h3><p class="note">Every time a backdoor or a hidden space is used, it is told here. Only the uses you watched happen are marked on the maps.</p><div id="uchron"></div>`;
}
function sourceChronicles(u, t0) {
  const X = control && control.u[u]; if (!X) return;
  V2.chronicle($('schron'), X.chron.slice(0, 60), { when: y => lifeYears(y, t0), empty: 'Nothing yet.' });
  V2.chronicle($('uchron'), X.used.slice(0, 30), { when: y => lifeYears(y, t0), empty: 'No door has been used yet.' });
}

// ---- a world's hidden side, for its planet page
function worldPane(u, w, wname, t0) {
  const X = control && control.u[u]; if (!X) return '';
  const awake = X.awake.filter(a => a.w === w), alive = awake.filter(a => !a.died), O = current(u), here = O && (O.at.w === w || O.w === w);
  const ones = onesOf(u).filter(o => o.w === w), K = X.keymaker && !X.keymaker.died && X.keymaker.w === w ? X.keymaker : null;
  const ex = X.keepers.filter(k => k.state === 'exile' && k.w === w), mine = seenDoors(u, d => d.a.w === w || (d.b && d.b.w === w));
  const glitches = X.chron.filter(c => / on /.test(c.t) && c.t.includes(wname) && /^A glitch/.test(c.t)).slice(0, 6);
  const lines = [];
  if (here) lines.push(`<p><b>A One lives here:</b> ${oneLink(O)}, ${esc(PHASE[O.phase] || O.phase)}.</p>`);
  if (X.refuge && X.refuge.w === w && X.refuge.kind === 'hidden') lines.push(`<p>The refuge of the awakened, <b>${esc(X.refuge.name)}</b>, is hidden somewhere on ${esc(wname)}.</p>`);
  if (K) lines.push(`<p>${K.made ? 'The Keymaker' : 'Someone learning keycraft'}, <b>${esc(K.name)}</b>, lives here${K.held ? ', held in hiding by an exile' : ''}.</p>`);
  if (ex.length) lines.push(`<p>${ex.length === 1 ? 'An exile hides' : `${ex.length} exiles hide`} here: old Keepers that refused to be recalled${ex.some(k => k.cover) ? `, ${ex.filter(k => k.cover).length === ex.length && ex.length === 1 ? 'still serving' : 'some still serving'} in the law as if nothing had happened` : ''}.</p>`);
  const law = X.keepers.filter(k => k.state === 'active' && k.cover && k.cover.w === w), lawKnown = law.filter(k => k.cover.known);
  if (law.length) lines.push(`<p>${law.length === 1 ? 'One of the officers of the law here is a Keeper' : `${law.length} of the officers of the law here are Keepers`}, in ${law.length === 1 ? 'a body' : 'bodies'} the Source made to look like anyone else. A hunt that looks like the law at work draws less notice than a stranger whose face is suddenly someone else's.${lawKnown.length ? ` The awakened have found out ${lawKnown.map(k => `${esc(k.cover.as)} of ${esc(k.cover.force)}`).join(', ')}.` : ''}</p>`);
  if (X.src.doorShown && X.src.door.w === w) lines.push(`<p>The door of the Source is here, in ${esc(whereWord(X.src.door))}: ${esc(X.src.door.looks)}.</p>`);
  const table = [['The awakened', `${alive.length} alive of ${awake.length} remembered`], ['Doors you have seen', mine.length ? `${mine.length}, marked on the globe` : 'none yet']];
  return `<h3>Beneath the surface</h3>${lines.join('')}
    <dl class="facts">${table.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${glitches.length ? `<ul class="chron">${glitches.map(c => `<li><span class="y">${lifeYears(c.y, t0)}</span><span>${esc(c.t)}</span></li>`).join('')}</ul>` : ''}
    ${ones.length ? `<p>Ones born here: ${ones.map(o => oneLink(o)).join(', ')}.</p>` : ''}
    <p class="note">Doors stay hidden until you see one being used. Keep watching a world, and you may.</p>`;
}
function awakeLives(u, w, t0) {
  const X = control && control.u[u]; if (!X) return '';
  const a = X.awake.filter(x => x.w === w).sort((p, q) => (q.died ? 0 : 1) - (p.died ? 0 : 1) || q.woke - p.woke).slice(0, 25);
  return a.length ? `<h3>The awakened</h3><p class="note">Those who saw the simulation for what it is. They are hunted as anomalies.</p><div class="lives">${a.map(x => lifeItem(x, t0)).join('')}</div>` : '';
}

window.Hidden = { oneMind, load, watch, seen, markSeen, seenDoors, sourcePane, sourceChronicles, worldPane, awakeLives, current, onesOf, oneLink, lifeYears, valueWords, reachWord, whereWord, PHASE, phaseWord, FEAR, ENDS, REACH, REACH_AT, VALS, VAL, get control() { return control } };
})();
