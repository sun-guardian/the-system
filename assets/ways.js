/* The System: how a world's peoples live, what they know and use, and how far they have gone.
   Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.

   Panels of a world's page, read from the record (engine/culture.js and engine/science.js keep it): what its peoples
   make and play and long for; what they have understood and what they still ask; what their world has left, and who
   sells what to whom; and a map of the stars they have settled, with the ships still on their way. */
(function () {
'use strict';
const { esc, fmt, big } = V2, Cu = window.Culture, cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const bar = (label, v, words, c) => `<div class="way"><span>${label}</span><i><b style="width:${Math.max(1.5, v * 100).toFixed(1)}%;background:${c}"></b></i><small>${words}</small></div>`;
const plenty = (v, a) => v > .85 ? a[0] : v > .55 ? a[1] : v > .25 ? a[2] : v > .02 ? a[3] : a[4];
function css() { if (document.getElementById('waysCss')) return; const s = document.createElement('style'); s.id = 'waysCss'; s.textContent = `.way{display:grid;grid-template-columns:104px 1fr;gap:2px 10px;align-items:center;font-size:14px;margin:8px 0}.way i{height:8px;border-radius:5px;background:rgba(163,188,182,.16);overflow:hidden;display:block}.way i b{display:block;height:100%;border-radius:5px}.way small{grid-column:2;color:var(--dim);font-size:12.5px}.want{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.want span{border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:13px;color:var(--dim)}.want b{color:var(--ink);font-weight:600}.star-map{width:100%;height:auto;display:block;touch-action:manipulation}.star-map text{fill:var(--dim);font-size:11px;paint-order:stroke;stroke:#05100f;stroke-width:3px;stroke-linejoin:round;pointer-events:none}.star-map .hit{cursor:pointer}.star-map .on{stroke:var(--gold)!important;stroke-width:2}#starnow{min-height:66px;border:1px solid var(--line);border-radius:10px;padding:8px 11px;margin:8px 0;font-size:13.5px;color:var(--dim)}#starnow b{color:var(--ink)}.lost{opacity:.6}`; document.head.appendChild(s) }

function culture(el, o) {
  css(); const { civ, p, swatch, yearOf, now } = o, live = civ.peoples.filter(P => !P.gone && P.cul).sort((a, b) => b.pop - a.pop);
  const n = k => { const m = {}; for (const P of live) { const v = k(P); m[v] = (m[v] || 0) + 1 } return Object.entries(m).sort((a, b) => b[1] - a[1]) };
  const many = (c, one, more) => `${c} ${c === 1 ? one : more}`;
  const work = w => `<li${w.lost ? ' class="lost"' : ''}><span class="y">${yearOf(w.y)}</span><span><b>${esc(w.t)}</b>, ${esc(Cu.artOf(w.a).of)} ${esc(w.w)}, by ${esc(w.by)} of the ${esc(w.pname)}${w.mv ? `, one of ${esc(w.mv)}` : ''}.${w.how ? ` ${esc(w.how)}.` : ''}${(w.after || []).slice(-2).map(a => ` In ${yearOf(a.y)} it ${esc(a.t)}.`).join('')}</span></li>`;
  const best = civ.works.slice().sort((a, b) => b.g + (b.after || []).length * .4 - a.g - (a.after || []).length * .4).slice(0, 12), fresh = civ.works.filter(w => !best.includes(w)).sort((a, b) => b.y - a.y).slice(0, 6);
  const wonders = civ.wonders.slice().sort((a, b) => b.y - a.y), K = civ.cup, champs = K ? Object.values(K.won).sort((a, b) => b.n - a.n).slice(0, 3) : [];
  const way = P => { const W = Cu.ways(P); return `<details><summary>${swatch(P)}<b>${esc(P.name)}</b> <span class="r">${esc(W.drive.n)}</span></summary>
    <p>${esc(W.build)} ${esc(W.take)}.</p>`.replace('..</p>', '.</p>') + `
    <dl class="facts">${W.arts.length ? `<dt>Arts</dt><dd>${W.arts.map(a => `${esc(cap(a.n))}, ${esc(a.d)}${a.from ? ` (learned from the ${esc(a.from)})` : ''}`).join('.<br>')}.</dd>` : ''}${W.move ? `<dt>Artists now</dt><dd>${esc(cap(W.move.n))}, who say: ${esc(W.move.i)}.</dd>` : ''}<dt>They play</dt><dd>${esc(W.play.n)}: ${esc(W.play.d)}.</dd><dt>They keep</dt><dd>${esc(cap(W.fest.n))}: ${esc(W.fest.d)}.</dd><dt>They long for</dt><dd>${esc(cap(W.drive.n))}: ${esc(W.drive.why)}.</dd></dl></details>` };
  el.innerHTML = `<p>What the peoples of ${esc(p.name)} make, play and keep, and what they want.</p>
    <h3>What they long for</h3><div class="want">${n(P => P.cul.drive.k).map(([k, c]) => `<span><b>${esc(cap(Cu.drive[k].n))}</b> ${many(c, 'people', 'peoples')}</span>`).join('')}</div>
    ${best.length ? `<h3>The works they remember</h3><ul class="chron">${best.map(work).join('')}</ul>` : ''}
    ${fresh.length ? `<h3>New, and not yet decided</h3><ul class="chron">${fresh.map(work).join('')}</ul>` : ''}
    ${wonders.length ? `<h3>Longer than a life</h3><ul class="chron">${wonders.map(w => `<li${w.left ? ' class="lost"' : ''}><span class="y">${yearOf(w.y)}</span><span><b>${esc(cap(w.n))}</b>, by the ${esc(w.pname)}: ${esc(w.d)}. ${w.done ? `Finished after ${fmt(w.done - w.y)} years.` : w.left ? `Left unfinished after ${fmt(w.left - w.y)} years.` : `Still being built, ${fmt(Math.max(0, now - w.y))} years on.`}</span></li>`).join('')}</ul>` : ''}
    ${K ? `<h3>${esc(cap(K.n))}</h3><p>Every five years the peoples of ${esc(p.name)} meet to play ${esc(K.play.n)}: ${esc(Cu.GAMES[K.play.i].d)}. They have met ${K.held === 1 ? 'once' : `${fmt(K.held)} times`}${K.missed ? `, but not for ${fmt(K.missed * 5)} years: too many of them are at war` : ''}.${K.lname ? ` The ${esc(K.lname)} won the last one${K.run > 1 ? `, their ${K.run === 2 ? 'second' : K.run === 3 ? 'third' : `${K.run}th`} in a row` : ''}.` : ''}${champs.length > 1 ? ` The most wins: ${champs.map(c => `the ${esc(c.name)} (${fmt(c.n)})`).join(', ')}.` : ''}</p>` : ''}
    <h3>How each of them lives</h3><div class="lives">${live.map(way).join('')}</div>
    ${civ.relics && civ.relics.length ? `<p class="note">Under the ground lie a few works from before the last cycle ended. Nobody on ${esc(p.name)} knows that they are there.</p>` : ''}`;
}

// what the world still has, who takes it and how, and who sells what to whom
function resources(el, o) {
  css(); const { civ, p, swatch } = o, Sc = window.Science, live = civ.peoples.filter(P => !P.gone && P.cul).sort((a, b) => b.pop - a.pop), L = civ.land, sea = live.length && live[0].sea, knows = k => live.some(P => P.know.includes(k)), takes = {}; for (const P of live) takes[P.cul.take] = (takes[P.cul.take] || 0) + 1;
  const takeLine = [['strip', 'take whatever they want', 'takes whatever it wants'], ['measure', 'take by count, and stop', 'takes by count, and stops'], ['tend', 'put back more than they take', 'puts back more than it takes']].filter(([k]) => takes[k]).map(([k, w, w1]) => takes[k] === 1 ? `one ${w1}` : `${takes[k] === live.length ? 'all of them' : fmt(takes[k])} ${w}`).join('; ');
  const deals = civ.deals || [], pn = id => { const P = civ.peoples.find(x => x.id === id); return P ? `the ${esc(P.name)}` : 'someone' }, metal = ['hardly touched', 'dug, with plenty left', 'getting harder to find', 'nearly gone', 'gone long ago: everything new is made out of something old'];
  const item = P => { if (!P.cul.has) return ''; const buys = deals.find(d => d.b === P.id), sells = deals.filter(d => d.a === P.id); return `<li>${swatch(P)}<b>${esc(P.name)}</b> ${P.cul.has.length ? `have ${esc(P.cul.has.map(k => Sc.rword(P, k)).join(' and '))}` : ''}${P.cul.lacks ? `, and no ${esc(Sc.rword(P, P.cul.lacks))}${buys ? `, which they buy from ${pn(buys.a)}` : ', and nobody sells them any'}` : ''}.${sells.length ? ` They sell to ${sells.map(d => pn(d.b)).join(', ')}.` : ''}</li>` };
  el.innerHTML = `<p>What ${esc(p.name)} had to give, what is left of it, and who has it.</p>
    <h3>What is left</h3>
    ${bar(sea ? 'Living sea' : 'Living land', L.live, plenty(L.live, ['as full as it ever was', 'worked hard, and holding', 'worn thin', 'nearly silent', 'empty']), '#7fe0d0')}
    ${knows('metal') || L.ruins ? bar('Rich ore', L.ore, plenty(L.ore, metal), '#ffc46e') : ''}
    ${L.rare != null && knows('power') ? bar('Bright metals', L.rare, plenty(L.rare, metal), '#b9a7ff') : ''}
    ${knows('engines') ? bar('Buried fuel', L.fuel, plenty(L.fuel, ['hardly touched', 'burned a while, and then left alone', 'a good part of it burned', 'nearly gone', 'gone']), '#ff8a6b') : ''}
    <p>Of its ${live.length === 1 ? 'one people' : `${live.length} peoples`}: ${esc(takeLine)}.${L.live < .85 ? ` A worn ${sea ? 'sea' : 'land'} feeds fewer of them.` : ''}</p>
    ${civ.outposts.some(q => q.world) ? `<p>They also bring metal home from ${civ.outposts.filter(q => q.world).map(q => esc(q.name)).join(', ')}, on the other worlds around their star.</p>` : ''}
    <h3>Who has what</h3><ul class="species">${live.map(item).join('')}</ul>
    <p class="note">Living things come back if they are let. Ore and buried fuel do not. When two peoples go to war, whatever they sold each other stops.</p>`;
}
// what they have understood, what they are still asking, and how things are done
function science(el, o) {
  css(); const { civ, p, swatch, yearOf } = o, Sc = window.Science, live = civ.peoples.filter(P => !P.gone && P.cul).sort((a, b) => b.pop - a.pop), F = Sc.FN, known = civ.finds.filter(f => f.y != null).sort((a, b) => b.y - a.y), old = civ.finds.filter(f => f.y == null), ask = Sc.open(civ), lead = live.slice().sort((a, b) => b.know.length - a.know.length || b.pop - a.pop)[0];
  const groups = {}; for (const P of live) { const t = JSON.stringify(Sc.how(P, civ)); (groups[t] = groups[t] || []).push(P) } const hows = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).slice(0, 4), no = live.filter(P => Sc.refusal(P));
  el.innerHTML = `<p>What the peoples of ${esc(p.name)} have understood about the world they are in, and what they do with it.</p>
    ${ask.length ? `<h3>Questions nobody has answered yet</h3><div class="want">${ask.map(f => `<span><b>${esc(f.q)}</b></span>`).join('')}</div>` : ''}
    ${known.length ? `<h3>Answers</h3><ul class="chron">${known.map(f => `<li><span class="y">${yearOf(f.y)}</span><span><b>${esc(f.by)}</b> of the ${esc(f.pname)} showed ${esc(F[f.k].t)}. Until then: ${esc(F[f.k].was)}.${F[f.k].so ? ` ${esc(F[f.k].so)}.` : ''}</span></li>`).join('')}</ul>` : ''}
    ${old.length ? `<h3>Known for so long that nobody remembers who found it</h3><ul class="species">${old.map(f => `<li>${esc(cap(F[f.k].t.replace(/^that /, '')))}.</li>`).join('')}</ul>` : ''}
    ${civ.lost && civ.lost.length ? `<h3>Known once</h3><p>${civ.lost.filter(k => !Sc.has(civ, k)).map(k => `They once showed ${esc(F[k].t)}. It is taught now as an old mistake.`).join(' ')}</p>` : ''}
    <h3>How things are done</h3>${hows.map(([t, Ps], i) => `${hows.length > 1 ? `<p>${Ps.slice(0, 4).map(P => `${swatch(P)}${esc(P.name)}`).join(' ')}${Ps.length > 4 ? ` and ${Ps.length - 4} more` : ''}</p>` : ''}<dl class="facts">${JSON.parse(t).map(([a, w]) => `<dt>${esc(a)}</dt><dd>${esc(cap(w))}.</dd>`).join('')}</dl>`).join('')}
    ${no.length ? `<h3>What some of them will not do</h3><ul class="species">${no.map(P => { const r = Sc.refusal(P); return `<li>${swatch(P)}The <b>${esc(P.name)}</b> will not ${esc(r.n)}: ${esc(r.why)}.</li>` }).join('')}</ul>` : ''}
    ${civ.inv.length ? `<h3>Small inventions</h3><ul class="chron">${civ.inv.map(v => `<li><span class="y">${yearOf(v.y)}</span><span>${esc(cap(v.n))}, by <b>${esc(v.by)}</b> of the ${esc(v.pname)}. ${esc(v.fate)}.</span></li>`).join('')}</ul>` : ''}`;
}

// the other worlds that think: what is known of them here, letter by letter, and (for whoever is reading) the rest
function others(o) {
  const { civ, p, U, yearOf } = o, ct = (civ.ct || []).slice().sort((a, b) => a.ly - b.ly), rest = [];
  for (const G of U.galaxies) for (const S of G.systems) for (const q of S.planets) if (q.life && q.life.civ && q.id !== p.id && !q.gone) { const r = ct.find(c => c.w === q.id), url = V2.link('planet.html', { u: U.id, g: G.id, s: S.id, p: q.id }); if (r) r._url = url; else rest.push(`<a href="${url}">${esc(q.name)}</a>`) }
  const how = r => r.met ? 'They have met.' : r.watch ? 'They have been seen, and do not know it.' : r.hush ? `Silent for ${fmt(o.now - r.hush)} years.` : r.n ? `${r.n === 1 ? 'One letter has' : `${r.n} letters have`} come from there.` : r.mum ? 'Heard, and not answered.' : r.how === 'settlers' ? 'Empty.' : 'Heard, and answered. Nothing has come back yet.';
  return `${ct.length ? `<h3>Somebody else</h3>${ct.map(r => `<details><summary><b>${esc(r.name)}</b>, around ${esc(r.star)} <span class="r">${fmt(r.ly)} light-years</span></summary><p>The ${esc(r.who)}: ${esc(r.looks)}. ${how(r)}</p><ul class="chron">${r.log.map(l => `<li><span class="y">${yearOf(l.y)}</span><span>${esc(l.t)}</span></li>`).join('')}</ul></details>`).join('')}` : ''}${rest.length ? `<h3>Nobody here knows this</h3><p>${ct.length ? 'There are others still' : `${esc(p.name)} is not the only world that thinks`}: ${rest.join(', ')}.</p>` : ''}`;
}

function stars(el, o) {
  css(); const { civ, p, S, yearOf, now, hue } = o, here = civ.stars.filter(s => !s.end), gone = civ.stars.filter(s => s.end), pOf = id => civ.peoples.find(x => x.id === id);
  const far1 = s => s.ly > 1000, near = here.concat(gone).filter(s => !far1(s)), all = near.map(s => s.at).concat(civ.ships.filter(v => Math.hypot(...v.at) < 1000).map(v => v.at)), R = Math.max(8, ...all.map(a => Math.hypot(a[0], a[1]))) * 1.12, W = 340, c = W / 2, k = (c - 8) / R, X = a => (c + a[0] * k).toFixed(1), Y = a => (c + a[1] * k).toFixed(1);
  const nice = [5, 10, 20, 50, 100, 200].filter(r => r < R).slice(-2), byId = Object.fromEntries(civ.stars.map(s => [s.id, s])), from = s => s.from != null && byId[s.from] && !far1(byId[s.from]) ? byId[s.from].at : [0, 0];
  const colour = s => s.end ? 'none' : s.by != null && pOf(s.by) ? hue(pOf(s.by)) : '#a3bcb6', size = s => s.end ? 3 : 2.6 + Math.max(0, Math.log10(Math.max(1, s.pop)) - 3) * .72;
  const T = civ.first, distant = here.find(far1) || (T && { star: T.star, at: T.pos, ly: T.ly }), svg = [];
  for (const r of nice) svg.push(`<circle cx="${c}" cy="${c}" r="${(r * k).toFixed(1)}" fill="none" stroke="rgba(163,188,182,.2)" stroke-dasharray="2 4"/><text x="${c}" y="${(c - r * k - 3).toFixed(1)}" text-anchor="middle">${r} light-years</text>`);
  for (const s of near) svg.push(`<line x1="${X(from(s))}" y1="${Y(from(s))}" x2="${X(s.at)}" y2="${Y(s.at)}" stroke="rgba(163,188,182,.28)"/>`);
  if (distant) { const d = Math.hypot(distant.at[0], distant.at[1]) || 1, u = [distant.at[0] / d, distant.at[1] / d], a = [c + u[0] * (c - 34), c + u[1] * (c - 34)], b = [c + u[0] * (c - 8), c + u[1] * (c - 8)]; svg.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#ffc46e" stroke-width="1.5"/><circle cx="${b[0]}" cy="${b[1]}" r="3" fill="#ffc46e"/><text x="${u[0] < 0 ? 6 : W - 6}" y="${Math.max(14, Math.min(W - 8, b[1] + (u[1] < 0 ? -9 : 16)))}" text-anchor="${u[0] < 0 ? 'start' : 'end'}" style="fill:#ffc46e">${esc(distant.star)}, far off the map</text>`) }
  for (const v of civ.ships) { const f = from(v), t = Math.max(0, Math.min(1, (now - v.y) / (v.eta - v.y))), a = [f[0] + (v.at[0] - f[0]) * t, f[1] + (v.at[1] - f[1]) * t]; if (Math.hypot(...v.at) > 1000) continue; svg.push(`<line x1="${X(f)}" y1="${Y(f)}" x2="${X(v.at)}" y2="${Y(v.at)}" stroke="#ffc46e" stroke-dasharray="3 4" opacity=".7"/><circle class="hit" data-v="${v.id}" cx="${X(a)}" cy="${Y(a)}" r="3" fill="#fff"/>`) }
  svg.push(`<circle cx="${c}" cy="${c}" r="6" fill="#ffc46e"/><text x="${c}" y="${c + 19}" text-anchor="middle" style="fill:var(--ink)">${esc(p.name)}</text>`);
  for (const s of near) svg.push(`<circle class="hit" data-s="${s.id}" cx="${X(s.at)}" cy="${Y(s.at)}" r="${size(s).toFixed(1)}" fill="${colour(s)}" stroke="${s.end ? '#6f8a84' : s.quiet ? '#6f8a84' : 'transparent'}" ${s.quiet ? 'fill-opacity=".35"' : ''}/>`);
  const word = s => s.own ? `the ${esc(s.own.n)}, a people of their own` : s.by == null ? 'settlers of a people now gone' : `settlers of the ${esc(s.pname)}`;
  const about = s => `<b>${s.old ? `Around ${esc(s.star)}` : `${esc(s.set)}, around ${esc(s.star)}`}</b>, ${fmt(s.ly) === '0' ? s.ly : s.ly < 100 ? s.ly : fmt(s.ly)} light-years away. ${s.end ? `It is gone: ${esc(s.end.how)} (${yearOf(s.end.y)}).` : `About ${big(s.pop)} live there, ${word(s)}, in ${esc(s.pn || Cu.placeWord(s.place))}.${s.quiet ? ` It has not answered for ${fmt(now - s.quiet)} years.` : ''}`}${s.why ? ` They came aboard <i>${esc(s.ship)}</i>. Their reason: ${esc(s.why)}.` : s.old ? ' Nobody ever wrote down why they went.' : ''}`;
  const aboutShip = v => `<b><i>${esc(v.n)}</i></b>, with ${fmt(v.aboard)} aboard${v.who ? `, led by ${esc(v.who)}` : ''}, on the way to ${esc(v.star)}. It left in ${yearOf(v.y)} and should arrive in ${yearOf(v.eta)}. Their reason: ${esc(v.why)}.`;
  const reach = Math.max(0, ...near.filter(s => !s.end).map(s => s.ly)), pop = here.reduce((a, s) => a + s.pop, 0), own = here.filter(s => s.own).length, list = here.slice().sort((a, b) => a.ly - b.ly);
  el.innerHTML = `<p>${civ.sent ? `${civ.sent === 1 ? 'One ship has' : `${fmt(civ.sent)} ships have`} left ${esc(p.name)} and the places it settled${T ? ' since they began to go again' : ''}. ` : `Nobody has left ${esc(p.name)} for another star${T ? ` since the first ship, ${fmt(now - T.y)} years ago` : ''}. `}${here.length ? `${here.length === 1 ? 'One star is' : `${fmt(here.length)} stars are`} home to someone now, ${big(pop)} beings in all${own ? `; ${own === 1 ? 'one has a people' : `${fmt(own)} have peoples`} of its own`.replace('peoples of its own', 'peoples of their own') : ''}.` : ''}${reach ? ` The furthest of the new ones is ${reach} light-years away.` : ''}</p>
    <div class="svgbox"><svg class="star-map" viewBox="0 0 ${W} ${W}" role="img" aria-label="A map of the stars settled from ${esc(p.name)}">${svg.join('')}</svg></div>
    <div id="starnow">${near.length || civ.ships.length ? 'Tap a star, or a ship on its way, to see who is there and why they went.' : 'The map is empty, for now.'}</div>
    ${T ? `<h3>The first ship</h3><p>${yearOf(T.y)}: a ship of the ${esc(T.pname)} left for ${esc(T.star)}, ${fmt(T.ly)} light-years away. Nobody wrote down why. ${T.heard ? `In ${yearOf(T.heard)}, a message came. ${esc(T.said)}` : 'Nothing has been heard from it yet, and it is far enough that this means nothing.'}</p>` : ''}
    ${civ.ships.length ? `<h3>On their way</h3><ul class="species">${civ.ships.map(v => `<li>${aboutShip(v)}</li>`).join('')}</ul>` : ''}
    ${list.length ? `<h3>Where they live now</h3><ul class="species">${list.map(s => `<li>${about(s)}</li>`).join('')}</ul>` : ''}
    ${gone.length || (civ.lostShips || []).length ? `<h3>Lost</h3><ul class="species">${gone.map(s => `<li>${about(s)}</li>`).join('')}${(civ.lostShips || []).map(v => `<li><b><i>${esc(v.n)}</i></b> never reached ${esc(v.star)}, as far as anyone knows.</li>`).join('')}</ul>` : ''}
    ${others(o)}
    <p class="note">Ships cross at a small part of the speed of light. ${window.Science && Science.has(civ, 'sleep') ? 'Those who board one now can sleep until it arrives; before that, only their children did.' : 'Those who leave never arrive: their children do.'} News travels no faster than light. The map is seen from above.</p>`;
  el.querySelector('svg').addEventListener('click', e => { const t = e.target.closest('.hit'); if (!t) return; el.querySelectorAll('.on').forEach(x => x.classList.remove('on')); t.classList.add('on'); const s = byId[t.dataset.s], v = civ.ships.find(x => String(x.id) === t.dataset.v); el.querySelector('#starnow').innerHTML = s ? about(s) : v ? aboutShip(v) : '' });
}
window.Ways = { culture, science, resources, stars };
})();
