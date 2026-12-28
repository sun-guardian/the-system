/* Shared helpers for The System's pages: the record, the live clock, words and numbers.
   Created by Ryan Yorke. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const param = k => new URLSearchParams(location.search).get(k);
// ?show=1: the page as a scene in the highlights, with only the view itself (no header, panels or buttons)
const show = param('show') === '1'; if (show) document.documentElement.classList.add('show');

// ---------- numbers and time in words
function fmt(n) { n = Math.round(n); return n.toLocaleString('en-US') }
function big(n) {
  const a = Math.abs(n);
  if (a >= 1e12) return (n / 1e12).toFixed(a >= 1e13 ? 0 : 1).replace(/\.0$/, '') + ' trillion';
  if (a >= 1e9) return (n / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + ' billion';
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' million';
  return fmt(n);
}
// a span of in-world years, in words
function years(y) {
  y = Math.max(0, Math.round(y)); const f = (v, d) => String(+v.toFixed(d));
  if (y >= 1e9) return f(y / 1e9, y >= 1e10 ? 1 : 2) + ' billion years';
  if (y >= 1e6) return f(y / 1e6, y >= 1e8 ? 0 : 1) + ' million years';
  return fmt(y) + (y === 1 ? ' year' : ' years');
}
// a year as a date in the world: "4.21 billion years after the big bang"
const when = y => y < 1 ? 'the big bang' : years(y) + ' in';
// real time, in words
function real(ms) {
  const m = Math.abs(ms) / 60000;
  if (m < 1) return 'under a minute'; if (m < 90) return `${Math.round(m)} minute${Math.round(m) === 1 ? '' : 's'}`;
  const h = m / 60; if (h < 36) return `${Math.round(h * 10) / 10} hours`.replace('.0 ', ' ');
  return `${Math.round(h / 24 * 10) / 10} days`.replace('.0 ', ' ');
}
const mass = m => m >= 1e6 ? `${big(m)} Suns` : m >= 2 ? `${fmt(m)} Suns` : m.toFixed(2).replace(/0$/, '') + ' Suns';

// ---------- the record
// The live System keeps its record (multiverse.json) on the main branch, beside the pages, and everything
// else in a snapshot on the state branch: GitHub serves that raw, and each record names the exact snapshot
// it belongs to. Run from a copy of the repository, the snapshot is read from a state/ folder.
// A preview carries several snapshots instead (data/index.json): the page shows the one named by ?at=, and
// treats it as if it had just been saved.
const onPages = /\.github\.io$/.test(location.hostname);
const owner = onPages ? location.hostname.split('.')[0] : '', repo = onPages ? location.pathname.split('/')[1] || `${owner}.github.io` : '';
let base = 'data/', previewList = null, label = '';
const stateOf = meta => onPages && meta && meta.stateSha ? `https://raw.githubusercontent.com/${owner}/${repo}/${meta.stateSha}/` : 'state/';
// The highlights page keeps what it has fetched (window.__v2cache) and its scenes, framed inside it, read from
// there: a snapshot never changes, so each one is downloaded once rather than once a scene
const cacheHost = (() => { try { if (window.__v2cache) return window; if (window.parent !== window && window.parent.__v2cache) return window.parent } catch (e) {} return null })();
async function fetchText(url, fresh, win) { const r = await (win || window).fetch(fresh ? url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now() : url, { cache: 'no-store' }); if (!r.ok) throw new Error(url + ' ' + r.status); return r.text() }
// a page that hosts scenes (the highlights, a film) fetches for them entirely by itself, start to finish, so a fetch
// still finishes when the scene that asked for it is gone (a scene's own code stops running when it is unloaded)
window.__v2fetch = url => fetch(url, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text() });
async function getJSON(url, fresh) {
  if (fresh || !cacheHost) return JSON.parse(await fetchText(url, fresh));
  const C = cacheHost.__v2cache;
  if (!C.has(url)) { const pr = cacheHost.__v2fetch ? cacheHost.__v2fetch(url) : fetchText(url, false, cacheHost); // fetched by the page that keeps it, so it finishes even if this scene is gone
    C.set(url, pr); pr.catch(() => C.delete(url)); while (C.size > 8) C.delete(C.keys().next().value) }
  return JSON.parse(await C.get(url));
}
async function loadMeta() {
  if (!onPages) { try { previewList = await getJSON('data/index.json') } catch (e) { previewList = null } }
  if (previewList && previewList.snapshots && previewList.snapshots.length) {
    const at = param('at'), snap = previewList.snapshots.find(s => s.at === at) || previewList.snapshots[previewList.default || previewList.snapshots.length - 1];
    label = snap.at; base = `data/${snap.at}/`;
    const meta = await getJSON(base + 'multiverse.json');
    if (meta.preview) shift(meta);
    return meta;
  }
  previewList = null;
  const meta = await getJSON('multiverse.json', true);
  base = stateOf(meta);
  return meta;
}
// the live record again, when a page stays open: the newest record and the snapshot it names
async function refresh() {
  if (previewList) return null;
  try { const meta = await getJSON('multiverse.json', true); base = stateOf(meta); return meta } catch (e) { return null }
}
// a preview snapshot behaves as if it had just been saved: every real time moves forward together
let offset = 0;
function shift(meta) {
  const k = 'shift:' + label; let saved = Date.now();
  try { saved = +sessionStorage.getItem(k) || saved; sessionStorage.setItem(k, saved) } catch (e) {}
  const off = offset = saved - meta.savedAt;
  meta.savedAt += off; meta.launched += off; for (const m of meta.marks || []) m.real += off;
}
// the hidden side of the multiverse: each universe's Source, its Keepers, the awakened, doors, and every One's
// record (moments when a door will be used are planned a little ahead, in real time)
async function loadControl() {
  let c; try { c = await getJSON(base + 'control.json') } catch (e) { return null }
  if (offset) for (const X of Object.values(c.u || {})) { for (const it of X.plan || []) it.real += offset; for (const it of X.used || []) it.real += offset }
  return c;
}
const loadUniverse = id => getJSON(base + `universes/${id}.json`);
// life on a world, in a few words (or '' if none lives there)
const LIFE_WORDS = ['', 'simple cells', 'cells living on light', 'simple life', 'complex cells', 'creatures in its seas', 'life on land', 'minds'];
const alive = p => !!(p && p.life && p.life.s > 0 && !p.gone);
const lifeWord = p => alive(p) ? p.life.civ && p.life.civ.left ? 'life, and empty streets' : LIFE_WORDS[p.life.s] || 'life' : '';
// a world's own record of its life: a file for each world in the live record, or one file for all of them
// in a preview snapshot
let bundle = null;
async function loadWorld(u, p) {
  if (!previewList) return getJSON(base + `worlds/${u}-${p}.json`);
  if (!bundle) bundle = await getJSON(base + 'worlds.json');
  const w = bundle[u + '/' + p]; if (!w) throw new Error('no record of life on ' + p); return w;
}
// links between pages keep the preview snapshot
const link = (page, q) => { const p = new URLSearchParams(q || {}); if (label && previewList) p.set('at', label); const s = p.toString(); return page + (s ? '?' + s : '') };

// ---------- the clock: the year now, carried forward from the record on the real clock
function yearNow(meta, at) {
  const st = (meta.stages || [])[meta.stage || 0]; const rate = st ? st.rate : 1e9 / 3600;
  return meta.year + Math.max(0, ((at || Date.now()) - meta.savedAt) / 1000) * rate;
}
// the clock's stages up to the record: [year, stage] from the big bang on (the first life and the first minds
// slow it for good; after that it moves between the pace of minds and the slower pace of a One's life)
function clockMarks(meta) {
  const m = [[0, 0]];
  if (meta.firstLife) m.push([meta.firstLife.year, 1]);
  if (meta.firstMinds) m.push([meta.firstMinds.year, 2]);
  for (const sh of meta.shifts || []) m.push(sh);
  return m;
}
// the real moment (ms) a year was reached, and the year at a real moment
function realAt(meta, years) {
  const marks = clockMarks(meta), st = meta.stages; let s = 0;
  for (let i = 0; i < marks.length && marks[i][0] < years; i++) { const end = i + 1 < marks.length ? Math.min(years, marks[i + 1][0]) : years; s += (end - marks[i][0]) / st[marks[i][1]].rate }
  return meta.launched + s * 1000;
}
function yearAt(meta, ms) {
  const marks = clockMarks(meta), st = meta.stages; let left = Math.max(0, ms - meta.launched) / 1000;
  for (let i = 0; i < marks.length; i++) {
    const rate = st[marks[i][1]].rate, span = i + 1 < marks.length ? marks[i + 1][0] - marks[i][0] : Infinity;
    if (left * rate <= span) return marks[i][0] + left * rate;
    left -= span / rate;
  }
  return meta.year;
}
const stageOf = meta => (meta.stages || [])[meta.stage || 0] || { label: '' };
// how fast time runs at a stage of the clock, in words
const paceWords = st => st.rate >= 1 ? `${years(st.rate * 3600)} pass every real hour` : st.rate * 60 >= 1.5 ? `${Math.round(st.rate * 60)} years pass every real minute` : `a year passes every ${Math.round(1 / st.rate / 60)} real minutes`;

// ---------- page furniture
function crumbs(items) {
  const el = $('crumbs'); if (!el) return;
  el.innerHTML = items.map((c, i) => (i ? '<span class="sep">›</span>' : '') + (c.href ? `<a href="${c.href}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`)).join('');
}
function chronicle(el, items, opts) {
  opts = opts || {};
  el.innerHTML = (items || []).length ? `<ul class="chron">${items.map(c => `<li><span class="y">${opts.when ? esc(opts.when(c.y)) : c.y < 1 ? 'The beginning' : years(c.y)}</span><span>${esc(c.t)}</span></li>`).join('')}</ul>` : `<p>${opts.empty || 'Nothing has happened here yet.'}</p>`;
}
function tabs(map) {
  const keys = Object.keys(map);
  const set = k => { for (const j of keys) { $(map[j].tab).setAttribute('aria-selected', j === k); $(map[j].pane).hidden = j !== k } };
  for (const k of keys) $(map[k].tab).onclick = () => set(k);
  set(keys[0]); return set;
}
function sidePanel() {
  const side = $('side'), b = $('sideb'), c = $('closeb');
  if (innerWidth <= 700) side.hidden = true;
  if (b) b.onclick = () => { side.hidden = false };
  if (c) c.onclick = () => { side.hidden = true };
}
function previewBar() {
  const el = $('preview'); if (!el || !previewList || show) return;
  el.hidden = false;
  const page = location.pathname.split('/').pop() || 'index.html';
  el.innerHTML = `<span>Preview of the new System. Show the universe at:</span>` + previewList.snapshots.map(s => { const p = new URLSearchParams(location.search); p.set('at', s.at); return `<a href="${page}?${p}"${s.at === label ? ' aria-current="true"' : ''}>${esc(s.label)}</a>` }).join('');
  document.documentElement.style.setProperty('--barh', el.offsetHeight + 'px');
}
function noGL(msg) { const n = $('nogl'); if (n) { n.hidden = false; n.textContent = msg || 'This view needs WebGL, which this browser has turned off.' } }

// colour helpers
const rgb = (c, a) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a == null ? 1 : a})`;
const CLIMATE = {
  gas: ['gas giant', [.86, .72, .52]], icegiant: ['ice giant', [.55, .8, .9]], ocean: ['ocean world', [.16, .42, .86]], temperate: ['temperate world', [.3, .62, .5]],
  desert: ['desert world', [.85, .68, .42]], hot: ['steaming world', [.78, .62, .5]], ice: ['ice world', [.82, .9, .97]], barren: ['barren rock', [.55, .53, .5]], molten: ['molten world', [1, .42, .16]], scorched: ['scorched world', [.6, .3, .2]],
};

window.V2 = { $, esc, param, fmt, big, years, when, real, mass, loadMeta, loadUniverse, loadWorld, loadControl, refresh, clockMarks, realAt, yearAt, paceWords, alive, lifeWord, link, yearNow, stageOf, crumbs, chronicle, tabs, sidePanel, previewBar, noGL, rgb, CLIMATE, show, get label() { return label }, get preview() { return !!previewList } };
})();
