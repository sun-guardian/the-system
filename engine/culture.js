/* The System, reimagined: culture.
   Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.

   What a people makes of being alive, once it is more than fed: how it builds and in what, what it takes from its
   world and whether it gives any back, its arts and who made the works people remember, its games and festivals,
   the great works that take longer than a life, and what it longs for.

   Nothing here is decoration. A world has only so much rich ore and so much living soil or sea, and how each
   people harvests it changes how many it can feed. The games can stop a war. A people that is conquered can leave
   its songs behind in the people that conquered it. And what a people longs for (room, metal, wonder, its god,
   glory, safety, to be remembered, or only to stay at home) comes out of what it has lived through, and is the
   reason it sends ships to the stars, or does not. The ships go no faster than ships can: a crossing takes
   lifetimes, and word of it comes home no faster than light. What they settle grows, fails, falls silent, becomes
   a people of its own, and sends out ships in its turn.

   It works in the same five-year steps as minds.js, from random numbers of its own. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cosmos.js'), require('./minds.js'));
  else root.Culture = factory(root.Cosmos, root.Minds);
})(typeof self !== 'undefined' ? self : this, function (C, Mi) {
'use strict';
const clamp = C.clamp, r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000, DY = Mi.DY;
const vi = k => Mi.VALS.indexOf(k), val = (P, k) => P.cult[vi(k)], cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fmt = n => Math.round(n).toLocaleString('en-US');
const alive = P => P && !P.gone;

// ---------------------------------------------------------------- how a people builds
// k, the words, what it must know, where (s: under the sea, l: on land), the colours of its walls and roofs
const MATS = [
  { k: 'kelp', n: 'woven kelp, hung from the rock', at: 's', until: 'farming', wall: [112, 128, 74], roof: [92, 116, 66] },
  { k: 'shell', n: 'shells, set in rows and cemented', at: 's', need: 'tools', wall: [226, 206, 188], roof: [206, 172, 160] },
  { k: 'coral', n: 'living coral, grown where they want a wall', at: 's', need: 'farming', wall: [222, 142, 126], roof: [236, 176, 142] },
  { k: 'silt', n: 'pressed silt, baked hard at the vents', at: 's', need: 'fire', wall: [156, 130, 110], roof: [132, 112, 102] },
  { k: 'basalt', n: 'black rock, cut from the seabed', at: 's', need: 'building', wall: [84, 90, 102], roof: [66, 74, 88] },
  { k: 'ventglass', n: 'glass, drawn from the heat of the vents', at: 's', need: 'metal', wall: [126, 176, 180], roof: [104, 156, 172] },
  { k: 'saltstone', n: 'salt crystal, grown in sheets', at: 's', need: 'science', wall: [214, 218, 230], roof: [186, 198, 222] },
  { k: 'ventmetal', n: 'metal from the vents, left to turn green', at: 's', need: 'engines', wall: [104, 148, 130], roof: [82, 126, 114] },
  { k: 'taughtreef', n: 'reef that has been taught to grow to a plan', at: 's', need: 'computing', wall: [190, 124, 162], roof: [150, 110, 168] },
  { k: 'hide', n: 'hides, over bent wood', at: 'l', until: 'farming', wall: [142, 112, 82], roof: [160, 128, 88] },
  { k: 'timber', n: 'timber, pegged and never nailed', at: 'l', need: 'tools', wall: [146, 108, 70], roof: [116, 86, 60] },
  { k: 'mud', n: 'sun-dried mud, mended every spring', at: 'l', need: 'farming', wall: [198, 164, 118], roof: [186, 150, 104] },
  { k: 'stone', n: 'stone from the nearest hill', at: 'l', need: 'building', wall: [178, 172, 158], roof: [128, 122, 116] },
  { k: 'brick', n: 'red brick', at: 'l', need: 'metal', wall: [164, 90, 68], roof: [104, 88, 88] },
  { k: 'whitestone', n: 'white stone, brought a long way', at: 'l', need: 'wheel', wall: [230, 226, 214], roof: [190, 130, 96] },
  { k: 'ironglass', n: 'iron and glass', at: 'l', need: 'engines', wall: [128, 152, 164], roof: [92, 106, 118] },
  { k: 'poured', n: 'poured stone', at: 'l', need: 'power', wall: [162, 162, 160], roof: [122, 124, 130] },
  { k: 'livingwood', n: 'living trees, trained into walls', at: 'l', need: 'computing', wall: [112, 122, 78], roof: [86, 116, 66] },
];
// the shape of it, and the value it comes from
const FORMS = [
  { k: 'rings', v: 'co', d: 1, n: 'in rings, round a court that belongs to everyone' },
  { k: 'walls', v: 'co', d: -1, n: 'each house behind a wall of its own' },
  { k: 'halls', v: 'tr', d: 1, n: 'in long halls, where four generations live together' },
  { k: 'frames', v: 'tr', d: -1, n: 'in frames that can be taken down and put up some other way' },
  { k: 'towers', v: 'cu', d: 1, n: 'tall, for the view' },
  { k: 'burrows', v: 'cu', d: -1, n: 'half buried, with only the doors showing' },
  { k: 'spires', v: 'pi', d: 1, n: 'to a point, so that every roof is a kind of prayer' },
  { k: 'boxes', v: 'pi', d: -1, n: 'square and plain, and cheap to mend' },
  { k: 'keeps', v: 'ma', d: 1, n: 'thick, with narrow doors, and a way out at the back' },
  { k: 'domes', v: 'ma', d: -1, n: 'round, with no corners to be backed into' },
  { k: 'porches', v: 'ca', d: 1, n: 'low, with a deep porch where anyone may sleep' },
  { k: 'stacks', v: 'ca', d: -1, n: 'stacked, with the rich at the top' },
];

// ---------------------------------------------------------------- what a people takes from its world
const TAKE = {
  strip: { load: 1, s: 'They take what they want from the sea and move on when it is empty', l: 'They work the land until it gives out, and then clear more' },
  measure: { load: .4, s: 'They take from the sea by count, and stop at the number', l: 'They leave a third of the land to rest every year' },
  tend: { load: .1, s: 'They farm the reefs, and put back more than they take', l: 'They feed the soil before they feed themselves' },
};

// ---------------------------------------------------------------- the arts
// at: s sea, l land, a either; c: only for a clear-bodied kind that speaks in light
const ARTS = [
  { k: 'lightsong', n: 'light-song', of: 'a light-song', at: 's', c: 1, need: 'art', d: 'sung in light, with no sound in it at all' },
  { k: 'drift', n: 'drift-dance', of: 'a drift-dance', at: 's', need: 'art', d: 'danced by forty at once, in moving water, without anyone leading' },
  { k: 'bloom', n: 'bloom-gardens', of: 'a bloom-garden', at: 's', need: 'farming', d: 'glowing things planted so that they open one after another, through a whole night' },
  { k: 'chimes', n: 'deep chimes', of: 'a piece for deep chimes', at: 's', need: 'metal', d: 'metal hung in a current, and tuned by how deep it hangs' },
  { k: 'ink', n: 'ink drawing', of: 'an ink drawing', at: 's', need: 'art', d: 'drawn in open water, and gone in a minute; people come to see it happen' },
  { k: 'knots', n: 'knotted cloths', of: 'a knotted cloth', at: 's', need: 'tools', d: 'read with the arms, in the dark, from one end to the other' },
  { k: 'epic', n: 'sung epics', of: 'an epic', at: 'l', need: 'art', d: 'nine nights long, and known by heart' },
  { k: 'masks', n: 'mask plays', of: 'a mask play', at: 'l', need: 'art', d: 'played by three people with eleven masks' },
  { k: 'walls', n: 'wall painting', of: 'a painted wall', at: 'l', need: 'art', d: 'painted over old paintings, which are still there underneath' },
  { k: 'weave', n: 'story weaving', of: 'a weaving', at: 'l', need: 'farming', d: 'a family adds a hand to it every year' },
  { k: 'drums', n: 'drumming', of: 'a piece for drums', at: 'l', need: 'tools', d: 'loud enough to be heard in the next valley, which answers' },
  { k: 'carving', n: 'carving', of: 'a carving', at: 'a', need: 'tools', d: 'made to be touched, and worn smooth by it' },
  { k: 'stage', n: 'theatre', of: 'a play', at: 'a', need: 'building', d: 'acted all round the crowd, so that no two people see the same play' },
  { k: 'poems', n: 'short poems', of: 'a poem', at: 'a', need: 'writing', d: 'never more than twenty words, and people fight about them' },
  { k: 'novels', n: 'long books', of: 'a book', at: 'a', need: 'printing', d: 'read aloud in the evenings, a chapter to a night' },
  { k: 'radio', n: 'voices on the air', of: 'a play for voices', at: 'a', need: 'power', d: 'told in the dark, to a whole city at once' },
  { k: 'moving', n: 'moving pictures', of: 'a moving picture', at: 'a', need: 'power', d: 'shown on the side of the biggest building in town' },
  { k: 'worlds', n: 'made worlds', of: 'a made world', at: 'a', need: 'computing', d: 'places that do not exist, that you can walk about in' },
  { k: 'long', n: 'slow pieces', of: 'a slow piece', at: 'a', need: 'space', d: 'they take four hundred years to play, and nobody has heard all of one' },
];
// a movement: the name, and what it holds
const MOVES = [
  ['the Bare', 'leave out everything that can be left out'], ['the Overflowers', 'too much is where it starts to be enough'], ['the Kitchen School', 'nothing is worth making about anyone important'],
  ['the Exact', 'say what was there, and do not say how you felt'], ['the Weepers', 'a work nobody cries at is a chair'], ['the Unfinished', 'stop before the end, and let the others finish it'],
  ['the Old Hands', 'do it the way it was done, better'], ['the Breakers', 'begin by smashing the best thing you own'], ['the Night Workers', 'make it for the ones who cannot sleep'],
  ['the Laughers', 'if it is true, there is a joke in it'], ['the Many Hands', 'nobody signs anything'], ['the Far Lookers', 'only the things that nobody has seen yet'],
  ['the Small', 'nothing bigger than can be held'], ['the Slow', 'one thing in a life is plenty'], ['the Thieves of Hours', 'if you looked up while it was going on, it failed'], ['the Mistakes', 'keep the part that went wrong'],
  ['the Doorways', 'only show them arriving and leaving'], ['the Grandchildren', 'ask the old ones, and change nothing'], ['the Unkind', 'do not make it easier for them'], ['the Tenders', 'make it so that it helps somebody'], ['the Echoes', 'say it twice, and let the second one be different'], ['the Witnesses', 'it has to have happened'], ['the Liars', 'it must not have happened'], ['the Borrowers', 'everything good belongs to someone else first'],
];
const ADJ = ['Unlit', 'Second', 'Borrowed', 'Patient', 'Wrong', 'Last', 'Smaller', 'Ordinary', 'Unanswered', 'Early', 'Heavy', 'Kind', 'Unpaid', 'Late', 'Left-Hand', 'Forgotten', 'Loud', 'Warm', 'Other', 'Difficult', 'Quiet', 'Broken', 'Shared', 'Unnamed'];
const NOUN = ['Door', 'Supper', 'Stair', 'Daughter', 'Tide', 'Letter', 'Guest', 'Debt', 'Lamp', 'Neighbour', 'Winter', 'Window', 'Errand', 'Promise', 'Bed', 'Witness', 'Room', 'Year', 'Bridge', 'Apology', 'Morning', 'Name', 'Game', 'Road', 'Teacher', 'Sister', 'Bowl', 'Answer', 'Shore', 'Key'];
// what a work is about: titles, and the words for it
const ABOUT = {
  plague: { t: ['Nobody Left to Count', 'The Year We Kept the Doors Shut', 'Every Second House', 'Who Fed the Animals', 'The Healer Goes Home', 'A List of the Street', 'They Said It Was Tiredness', 'Somebody Else\'s Cough'], w: 'about the plague' },
  famine: { t: ['What We Ate', 'The Thin Year', 'My Mother Says She Has Eaten', 'Half of Half', 'The Cook\'s Arithmetic', 'We Told the Children It Was a Game'], w: 'about the hungry years' },
  war: { t: ['Both Sides of the Water', 'The Names of the Other Side', 'The One I Missed on Purpose', 'Home by the Long Way', 'What the Soldier Buried', 'Whose Hill Was It', 'They Had the Same Lunch'], w: 'about the war with the ' },
  love: { t: ['The Second Cup', 'You Were Not Even Looking', 'Three Letters, One Sent', 'Your Side of the Bed', 'I Said It to the Wall First', 'We Were Going to Paint This Room'], w: 'about two people who nearly did not meet' },
  parent: { t: ['My Father Mends Something', 'She Never Liked That Chair', 'Instructions for the House', 'The Last Time I Was Carried'], w: 'about a parent getting old' },
  stars: { t: ['Nobody Has Come Back Yet', 'A Small Light, Going', 'The Ones Who Waved', 'How Far It Is, in Suppers', 'Somebody Else\'s Morning'], w: 'about the ones who left for the stars' },
  stay: { t: ['I Did Not Go', 'Someone Has to Shut the Gate', 'The View from Here', 'Enough'], w: 'about staying where you are' },
  world: { t: ['There Used to Be More of Them', 'What the Water Remembers', 'The Last Big One', 'Before the Engines'], w: 'about what their world used to be' },
  joke: { t: ['The Judge Has Lost Something', 'A Very Short History of My Neighbour', 'The Wrong Wedding', 'Everyone Is Talking About Dinner'], w: 'and very funny' },
};

// ---------------------------------------------------------------- games and festivals
const GAMES = [
  { at: 's', d: 'two sides pass a lit float through moving water; it may never be held still' },
  { at: 's', c: 1, d: 'everyone goes dark, and the last to show a light wins; games have gone on for two days' },
  { at: 's', d: 'a race down into the deep and back, holding a stone that must not touch anyone' },
  { at: 's', d: 'nine players tie themselves together, and nine more try to undo them' },
  { at: 'l', d: 'two villages, one ball, and no agreed edge to the field' },
  { at: 'l', d: 'a race over the roofs, from the oldest house to the newest' },
  { at: 'l', d: 'a stone is thrown, and everyone bets on what it will hit' },
  { at: 'l', d: 'a wrestling match where the first to laugh loses' },
  { at: 'a', need: 'numbers', d: 'played on a board with one hundred stones; you are not expected to be good at it before you are fifty' },
  { at: 'a', need: 'writing', d: 'one player tells a story, and the other must end it badly' },
  { at: 'a', d: 'a hiding game for the whole town, once a year, which the children always win' },
  { at: 'a', need: 'computing', d: 'played in a made world by forty thousand at a time, and nobody has ever seen all of the map' },
];
const FESTS = [
  { v: 'co', n: 'the Long Table', d: 'one table is laid down the middle of the town, and you may not sit with anyone you know' },
  { v: 'tr', n: 'the Day of Old Names', d: 'everyone answers to the name of someone who has died' },
  { v: 'cu', n: 'the Asking', d: 'for one day any child may ask anyone anything, and must be answered' },
  { v: 'pi', n: 'the Waiting', d: 'nobody speaks from dusk until the first light, in case they are spoken to' },
  { v: 'ma', n: 'the Mock War', d: 'the two halves of every town fight with wet cloths, and the losers cook' },
  { v: 'ca', n: 'the Open Doors', d: 'no door is shut for three nights, and whoever comes in is fed' },
  { x: 'plague', n: 'the Night of Lamps', d: 'a lamp is lit for everyone the sickness took, and left until it goes out by itself' },
  { x: 'famine', n: 'the Small Bowl', d: 'everyone eats what there was to eat in the worst year, and then everyone eats' },
  { x: 'war', n: 'the Reading', d: 'the names of the dead are read out, both sides, in no order' },
  { x: 'loss', n: 'the Empty Chair', d: 'a place is kept at every meal for the ones who had to leave' },
];

// ---------------------------------------------------------------- what they long for
const DRIVE = {
  room: { n: 'room', w: 'They want room' }, want: { n: 'metal and food', w: 'They want what their world is running out of' },
  wonder: { n: 'to know', w: 'They want to know what is out there' }, faith: { n: 'their god', w: 'They believe that they are called' },
  glory: { n: 'to be first', w: 'They want to be first' }, refuge: { n: 'somewhere safe', w: 'They want somewhere that no one can reach them' },
  memory: { n: 'not to be forgotten', w: 'They want something of them to last' }, home: { n: 'to stay', w: 'They want to stay where they are' },
};

// ---------------------------------------------------------------- what they find to live in, around another star
// max: how many it can come to hold
const PLACES = [
  { k: 'ice', w: 4, sea: 3, n: 'a warm sea under the ice of a moon', max: 6e8 },
  { k: 'dome', w: 3, sea: 1, n: 'a cold world, under domes', max: 6e7 },
  { k: 'ring', w: 2, sea: 2, n: 'a ring of turning halls, with no ground under it', max: 2e8 },
  { k: 'rock', w: 2, sea: 1, n: 'the inside of a hollow rock', max: 2e7 },
  { k: 'ship', w: 1, sea: 1, n: 'the ship itself, which they never quite left', max: 4e6 },
  { k: 'open', w: .5, sea: .5, n: 'a world where they could live in the open', max: 2.5e9 },
];
const MAX_STARS = 90;
const parts = [];   // science.js adds itself here

// ================================================================ a step
function cul(P) { return P.cul }
const knows = (P, k) => !k || P.know.includes(k);
const pick = (rng, list, w) => { const tot = list.reduce((a, x) => a + w(x), 0); if (!(tot > 0)) return null; let v = rng.next() * tot; for (const x of list) { v -= w(x); if (v <= 0) return x } return list[list.length - 1] };
const chance = (rng, perYear) => rng.next() < 1 - Math.exp(-DY * perYear);
const isClear = (ctx, P) => /clear body/.test((ctx.species(P.sp) || {}).cover || '');
const fits = (ctx, P, x) => (x.at === 'a' || !x.at || x.at === (P.sea ? 's' : 'l')) && knows(P, x.need) && (!x.until || !P.know.includes(x.until)) && (!x.c || isClear(ctx, P));
const seaWord = P => P.sea ? 'sea' : 'land';

function start(ctx, civ) {
  if (civ.land) return;
  const now = civ.t, since = k => civ.firsts[k] != null ? Math.max(0, now - civ.firsts[k]) : 0;
  // what a world with a long history behind it has left: rich ore goes soon after engines come
  const ore = Math.exp(-(since('metal') * 2e-6 + since('engines') * 5e-5));
  civ.land = { ore: r3(clamp(ore, .004, 1)), fuel: r3(clamp(Math.exp(-Math.min(400, since('engines')) * .002), .2, 1)), live: since('farming') ? .7 : 1 };
  civ.works = civ.works || []; civ.wonders = civ.wonders || []; civ.stars = civ.stars || []; civ.ships = civ.ships || []; civ.sent = civ.sent || 0;
  for (const P of civ.peoples.filter(alive)) begin(ctx, P, true);
  // a ship that left before anyone wrote down why: it is still out there, and so is what it has to say
  const o = civ.outposts.find(x => x.star), y0 = civ.firsts.starship;
  if (o && y0 && !civ.stars.length) {
    const sys = ctx.G.systems.find(s => s.id === o.star), d = sys ? sys.pos.map((x, i) => (x - ctx.S.pos[i]) * 1000) : [40, 0, 0], ly = Math.hypot(...d);
    civ.first = { star: o.name, pname: o.pname, y: y0, ly: Math.round(ly), pos: d.map(Math.round), due: Math.round(Math.max(y0 + ly / .05 + ly, now + 80 + ctx.rng.next() * 400)) };
  }
}
// a people's ways: its parent's, changed a little, if it broke from another; or its own, out of what it is
function begin(ctx, P, old) {
  const { rng } = ctx, civ = ctx.W.civ, par = P.from != null ? civ.peoples.find(x => x.id === P.from) : null, y = old ? null : civ.t;
  const c = P.cul = par && par.cul && !old ? JSON.parse(JSON.stringify(par.cul)) : { build: null, take: null, arts: [], play: null, fest: null, move: null, drive: null };
  delete c.has; delete c.lacks; delete c.no;
  if (!c.build || !old && rng.next() < .5) build(ctx, P, y);
  if (!c.take) c.take = takeOf(rng, P);
  for (let i = 0; i < 3 && c.arts.length < 3; i++) newArt(ctx, P, y);
  if (!c.play) c.play = game(ctx, P, y);
  if (!c.fest) c.fest = fest(ctx, P, y);
  drive(ctx, P, y, true);
}
function build(ctx, P, y) {
  const { rng } = ctx, ok = MATS.filter(m => fits(ctx, P, m)), was = P.cul.build;
  // newer ways of building are likelier, but nobody has to give up the old ones
  const m = pick(rng, ok, x => (was && x.k === was.m ? .2 : 1) * (x.need ? 1 + Mi.KN[x.need].i * .12 : .6) * (/kelp|hide/.test(x.k) ? 1 : 1)) || MATS[P.sea ? 0 : 9];
  const f = pick(rng, FORMS, x => (was && x.k === was.f ? .3 : 1) * Math.exp(2.6 * val(P, x.v) * x.d));
  return P.cul.build = { m: m.k, f: f.k, y };
}
const matOf = P => P && P.cul && P.cul.build ? MATS.find(m => m.k === P.cul.build.m) : null;
const formOf = P => P && P.cul && P.cul.build ? FORMS.find(m => m.k === P.cul.build.f) : null;
function takeOf(rng, P) { const s = val(P, 'ca') * .8 + val(P, 'cu') * .4 + val(P, 'co') * .4 + rng.gauss() * .45; return s < .05 ? 'strip' : s < .55 ? 'measure' : 'tend' }
function newArt(ctx, P, y) {
  const c = P.cul, ok = ARTS.filter(a => fits(ctx, P, a) && !c.arts.some(b => b.k === a.k)); if (!ok.length) return null;
  const a = pick(ctx.rng, ok, x => (x.c ? 2.5 : 1) * (x.at === 'a' ? .7 : 1.2) * (1 + Mi.KN[x.need].i * .04));
  c.arts.push({ k: a.k, y }); return a;
}
const artOf = k => ARTS.find(a => a.k === k);
function game(ctx, P, y) { const ok = GAMES.filter(g => fits(ctx, P, g)), g = ctx.rng.pick(ok); return { n: C.properName(ctx.rng), i: GAMES.indexOf(g), y } }
function fest(ctx, P, y) {
  const e = P.exp, f = pick(ctx.rng, FESTS, x => x.v ? Math.exp(2.2 * val(P, x.v)) : clamp(Math.log10(1 + (e[x.x] || 0)) * .9, 0, 2.2));
  return { i: FESTS.indexOf(f), y };
}

// ---------------------------------------------------------------- what a people longs for, out of what it has lived through
function drive(ctx, P, y, quiet) {
  const { rng } = ctx, civ = ctx.W.civ, e = P.exp, L = civ.land || { ore: 1, live: 1 }, F = civ.faiths.find(f => f.id === P.faith), was = P.cul.drive;
  const foe = civ.wars.filter(w => (w.a === P.id || w.b === P.id) && (!w.to || civ.t - w.to < 400)).sort((a, b) => (b.to || Infinity) - (a.to || Infinity))[0], Q = foe && civ.peoples.find(x => x.id === (foe.a === P.id ? foe.b : foe.a));
  const lost = foe && foe.win && foe.win !== P.id, ahead = lead(civ, P);
  const s = {
    room: clamp(P.crowd - .55, 0, .6) * .95,
    want: knows(P, 'metal') ? (1 - Math.min(L.ore, L.rare == null ? 1 : L.rare)) * .3 + (1 - L.live) * .35 + (P.cul.lacks && !(civ.deals || []).some(d => d.b === P.id) ? .06 : 0) : (1 - L.live) * .4,
    wonder: .28 + clamp(val(P, 'cu'), -.3, 1) * .55 + (civ.first && civ.first.heard && civ.t - civ.first.heard < 600 ? .15 : 0),
    faith: F ? clamp(val(P, 'pi'), 0, 1) * .85 : 0,
    glory: clamp(val(P, 'ma'), 0, 1) * .6 + (ahead ? .2 : 0),
    refuge: lost ? .65 : Q ? .25 : clamp(Math.log10(1 + e.loss) * .3, 0, .4),
    memory: clamp(Math.log10(1 + e.plague + e.famine) * .16, 0, .45) + clamp(val(P, 'tr'), 0, 1) * .15,
    home: .22 + clamp(val(P, 'tr'), 0, 1) * .45 + clamp(-val(P, 'cu'), 0, 1) * .35,
  };
  if (!F) delete s.faith;
  for (const k in s) s[k] = s[k] + rng.gauss() * .15 + (was && was.k === k ? .1 : 0);
  const k = Object.keys(s).sort((a, b) => s[b] - s[a])[0];
  const why = {
    room: () => rng.pick([`there are ${big(P.pop)} of them, and nowhere left to put a door`, 'every child is born into somebody else\'s room', 'the last empty land was filled before anyone alive was born']),
    want: () => L.live < .45 ? rng.pick([`the ${seaWord(P)} gives less every year, and everyone has seen the old counts`, `their grandparents describe what the ${seaWord(P)} used to give, and are not believed`]) : L.ore < .2 && knows(P, 'metal') ? rng.pick(['the rich ore ran out long ago, and they have been melting down the same metal ever since', 'there is metal in their spoons that has been a bridge, a bell and a gun', 'everything they build now has to be taken away from something else', 'they have counted what is left under the ground, and it is a small number']) : 'the good seams are nearly finished',
    wonder: () => rng.pick(['they have finished asking questions about their own world, and they had not finished asking', 'somebody\'s child asked what was out there, and nobody could say', 'there is a map on the wall with a blank part on it', 'they built something to look further with, and what it saw had no name', 'the old answers stopped being enough, and no one can say when']),
    faith: () => /god of hidden/.test(F.god) ? `${F.name} teaches that what is hidden is hidden for them to find` : /light of/.test(F.god) ? `${F.name} teaches that every star is the same light` : rng.pick([`${F.name} teaches that their god did not make only one world`, `the keepers of ${F.name} say that nobody has prayed out there yet`, `a keeper of ${F.name} dreamed of a door in the dark, and then so did others`, `${F.name} has always asked them to give up what they love, and what they love is home`]),
    glory: () => ahead ? `the ${ahead.name} got further than they did, and they have not forgiven it` : rng.pick(['somebody is going to be first, and they do not mean it to be anybody else', 'they have won everything there is to win at home', 'they want their name to be the one that children learn']),
    refuge: () => lost && Q ? `they lost to the ${Q.name}, and do not mean to be within reach the next time` : Q ? `the war with the ${Q.name} never seems to be over for long` : 'they have been driven out of their homes before, and they remember it',
    memory: () => e.plague > 3 ? `they have buried too many in ${fmt(e.plague)} plagues, and want something of them to be where the next one is not` : rng.pick(['so little is left of the peoples who came before them', 'they found a town under their own town, and nobody could read the sign']),
    home: () => rng.pick(['they have looked at the sky, and at their own front doors, and they like the doors', 'the graves are here', 'they say that anyone who is always leaving has never arrived']),
  }[k]();
  if (was && was.k === k && !quiet) { was.s = r2(clamp(s[k], .1, 1.2)); return false }
  P.cul.drive = { k, s: r2(clamp(s[k], .1, 1.2)), y, why };
  return !!was;
}
function lead(civ, P) { const n = id => (civ.stars || []).filter(s => s.by === id && !s.end).length, mine = n(P.id); let best = null, b = mine; for (const Q of civ.peoples) if (alive(Q) && Q !== P && n(Q.id) > b) { b = n(Q.id); best = Q } return best }
function big(n) { return n >= 1e9 ? `${+(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)} billion` : n >= 1e6 ? `${Math.round(n / 1e6)} million` : n >= 2000 ? `${fmt(Math.round(n / 1000) * 1000)}` : fmt(n) }

function tick(base) {
  const civ = base.W.civ, rng = new C.RNG(C.hashStr(`culture/${base.p.id}/${civ.t}/${civ.nid}`)), ctx = Object.assign(Object.create(base), { rng });
  start(ctx, civ);
  const live = civ.peoples.filter(alive); if (!live.length) return;
  for (const P of live) if (!P.cul) begin(ctx, P);
  for (const P of civ.peoples) if (P.gone === civ.t && P.cul && !P.cul.done) outlive(ctx, P);
  harvest(ctx, live);
  for (const P of live) {
    const c = P.cul;
    // ---- how they build: fashions change slowly, and a new way of making things changes them faster
    if (chance(rng, 1 / 1400)) { const was = c.build.m; build(ctx, P, civ.t); if (c.build.m !== was) line(ctx, P, `The ${P.name} began to build in ${matOf(P).n}.`, .5) }
    // ---- what they long for
    if (chance(rng, 1 / 260) && drive(ctx, P, civ.t)) line(ctx, P, `${DRIVE[c.drive.k].w.replace(/^They/, `The ${P.name}`)} now: ${c.drive.why}.`, .22);
    arts(ctx, P); relic(ctx, P); play(ctx, P); works(ctx, P);
  }
  cup(ctx, live);
  stars(ctx, live); fromAfar(ctx, live);
  for (const x of parts) x.tick(ctx);
  if (civ.works.length > 70) { const keep = w => w.g * 60 - (civ.t - w.y) * .012 + (w.after ? w.after.length * 60 : 0) + (w.lost ? -80 : 0); civ.works.sort((a, b) => keep(b) - keep(a)); civ.works.length = 60; civ.works.sort((a, b) => b.y - a.y) }
}
// a line in the world's own story: most of what a people does is only in its ways, not in its story
function line(ctx, P, t, often) { if (often == null || ctx.rng.next() < often) Mi.say(ctx, t, P, false) }

// ---------------------------------------------------------------- harvest
function harvest(ctx, live) {
  const { rng } = ctx, civ = ctx.W.civ, L = civ.land, fx = civ.fx || {}, tot = live.reduce((a, P) => a + P.pop, 0) || 1, now = civ.t;
  let load = 0; for (const P of live) load += TAKE[P.cul.take].load * P.pop / tot * (P.know.includes('farming') ? 1 : .15) * (fx.load || 1);
  // the living part of the world: worn down in lifetimes, and slower to come back
  const goal = 1 - .85 * load, was = L.live; L.live = r3n(L.live + (goal - L.live) * (goal < L.live ? .012 : .006));
  // rich ore and buried fuel do not come back at all
  const m = live.filter(P => P.know.includes('metal')).reduce((a, P) => a + P.pop, 0), en = live.filter(P => P.know.includes('engines')).reduce((a, P) => a + P.pop, 0), re = live.some(P => P.know.includes('computing')) ? .25 : 1, out = civ.outposts.some(o => o.world) ? .5 : 1;
  if (m) L.ore = r3n(Math.max(.002, L.ore * Math.exp(-DY * re * out * (fx.dig == null ? 1 : fx.dig) * (4e-6 * Math.sqrt(m / 1e9) + 8e-5 * Math.sqrt(en / 1e9)))));
  const burn = live.filter(P => P.know.includes('engines') && !P.clean).reduce((a, P) => a + P.pop, 0); if (burn && fx.burn == null) L.fuel = r3n(Math.max(.01, L.fuel * Math.exp(-DY * .002 * Math.sqrt(burn / 1e9))));
  const once = (k, t) => { if (!L[k]) { L[k] = now; Mi.say(ctx, t, null, true) } }, s = live[0].sea;
  if (was >= .4 && L.live < .4 && !(L.low && now - L.low < 1500)) { L.low = now; Mi.say(ctx, s ? `The seas of ${ctx.p.name} began to empty. The nets came up light, and then they came up clean.` : `The soil of ${ctx.p.name} began to give out. Fields that had fed a town for a thousand years fed half of one.`, null, true) }
  if (L.ore < .2 && L.ore > .01) once('oreLow', `The last of the rich ore on ${ctx.p.name} was dug out. From then on, everything new was made out of something old.`);
  for (const P of live) {
    const c = P.cul, k = c.take;
    // a hard look at the harvest: the caring and the curious change first, and an empty year changes nearly anyone
    if (chance(rng, (k === 'strip' ? .0008 + .012 * clamp(.5 - L.live, 0, .5) : .0005) * 1)) {
      const to = k === 'strip' ? (rng.next() < .5 + val(P, 'ca') * .3 ? 'measure' : 'strip') : L.live > .75 && rng.next() < .5 - val(P, 'ca') * .4 ? 'strip' : val(P, 'ca') + val(P, 'cu') + rng.gauss() * .5 > .3 ? 'tend' : 'measure';
      if (to !== k) {
        c.take = to; const who = rng.next() < .35 && to !== 'strip' ? Mi.notable(ctx, P, 'sage', P.sea ? `counted what was left in the sea, and would not stop reading the number out` : 'counted what was left in the soil, and would not stop reading the number out') : null;
        line(ctx, P, to === 'strip' ? `The ${P.name} stopped counting what they took. There was plenty again, and hardly anyone remembered why they had counted.` : to === 'measure' ? `${who ? `${who.name} made the ${P.name}` : `The ${P.name} began to`} count what they took from the ${seaWord(P)}, and stop at the number.` : `The ${P.name} gave back to the ${seaWord(P)}: ${P.sea ? 'they planted reefs where there had only been nets' : 'they let the forest have its old edge back'}.`, who ? 1 : .6);
      }
    }
  }
  // those who tend do not love those who strip
  if (L.live < .5 && chance(rng, .004)) { const A = live.filter(P => P.cul.take === 'tend'), B = live.filter(P => P.cul.take === 'strip'); if (A.length && B.length) { const a = rng.pick(A), b = rng.pick(B); Mi.setRel(civ, a.id, b.id, Mi.rel(civ, a.id, b.id) - .3); line(ctx, a, `The ${a.name} found the nets of the ${b.name} on their reefs again.`.replace(/nets(.*)reefs/, a.sea ? 'nets$1reefs' : 'cattle$1young trees'), .5) } }
}
const r3n = x => +x.toPrecision(9);   // (these move very little in five years: rounded harder, they would stand still)

// ---------------------------------------------------------------- the arts
function arts(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, c = P.cul, now = civ.t, hall = civ.towns.some(t => t.people === P.id && !t.gone && t.inst.art), cu = val(P, 'cu');
  if (!c.arts.length) { if (chance(rng, 1 / 300)) newArt(ctx, P, now); return }
  // an art is born, or dies with the last person who could do it
  if (chance(rng, 1 / 1500)) {
    if (c.arts.length >= 4 || c.arts.length > 2 && rng.next() < .4) { const g = c.arts.splice(Math.floor(rng.next() * c.arts.length), 1)[0]; line(ctx, P, `The last one who knew the old ${artOf(g.k).n} of the ${P.name} died, and had not found anyone to teach.`, .6) }
    else { const a = newArt(ctx, P, now); if (a) line(ctx, P, `A new art began among the ${P.name}: ${a.n}, ${a.d}.`, .8) }
  }
  // a movement, against the one before it
  if (P.know.includes('writing') && chance(rng, 1 / 420 * (1 - val(P, 'tr') * .5))) {
    const was = c.move, m = rng.pick(MOVES.filter(x => !was || x[0] !== was.n)); c.move = { n: m[0], i: m[1], y: now };
    line(ctx, P, rng.pick([`The young artists of the ${P.name} began to call themselves ${m[0]}, and to say: ${m[1]}.${was ? ` ${cap(was.n)} said that it would not last.` : ''}`,
      `Six friends among the ${P.name} fell out with everyone they had learned from. They were laughed at as ${m[0]}, and kept the name. What they held was this: ${m[1]}.`,
      `${was ? `Nobody among the ${P.name} could bear any more of ${was.n}` : `Something changed in what the ${P.name} made`}. ${cap(m[0])} came next, who believed: ${m[1]}.`,
      `A room full of the wrong sort of work was opened by some of the ${P.name} who called themselves ${m[0]}. Over the door it said: ${m[1]}.`]), .09);
  }
  // a work that is remembered
  if (chance(rng, 1 / 330 * (1 + cu * .5) * (hall ? 1.4 : .7))) work(ctx, P);
  // what becomes of works, after
  if (chance(rng, 1 / 500)) { const w = rng.pick(civ.works.filter(w => w.people === P.id && now - w.y > 60).concat([null])); if (w) later(ctx, P, w) }
}
// what the last cycle's peoples made, dug up by peoples who never knew there had been one
function relic(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, R = civ.relics; if (!R || !R.length || !P.know.includes('building') || !chance(rng, 1 / 9000)) return;
  const w = R.splice(Math.floor(rng.next() * R.length), 1)[0], a = artOf(w.a);
  if (!P.cul.arts.some(b => b.k === w.a) && P.cul.arts.length < 4 && fits(ctx, P, a)) P.cul.arts.push({ k: w.a, y: civ.t });
  P.mood = r2(clamp(P.mood + .1, -1, 1));
  Mi.say(ctx, `Digging for something else, the ${P.name} found ${a.of} that no people they knew of could have made. They could not find out who had. (It was ${w.t}, by ${w.by} of the ${w.pname}, who lived before the Source ended their cycle.)`, P, true);
}
// those who left send things home, too: it takes as long as light takes
function fromAfar(ctx, live) {
  const { rng } = ctx, civ = ctx.W.civ, S = civ.stars.filter(s => !s.end && !s.quiet && !s.news && s.pop > 1e5); if (!S.length || !chance(rng, Math.min(.004, S.length / 2600))) return;
  const s = rng.pick(S), P = live.find(Q => Q.id === s.by) || rng.pick(live), who = s.own ? `the ${s.own.n}` : `the settlers`, a = artOf(rng.pick(P.cul.arts.concat(P.cul.arts.length ? [] : [{ k: 'carving' }])).k);
  line(ctx, P, rng.pick([`Someone among ${who} around ${s.star} had written ${a.of} about ${ctx.p.name}, where nobody there has ever been. It took ${fmt(Math.max(1, s.ly))} years to arrive, and almost everything in it was wrong. The ${P.name} loved it.`,
    `${cap(who)} around ${s.star} sent ${ctx.p.name} the words of an old song and asked how the rest of it went. Nobody at home remembered that there had been one.`,
    `${cap(who)} around ${s.star} still play ${P.cul.play.n}, it turns out, and have changed all of the rules.`,
    `A letter came from ${s.set}, around ${s.star}, addressed to somebody who had been dead for ${fmt(Math.max(40, s.ly * 3))} years. The ${P.name} read it out in every town.`,
    `${cap(who)} around ${s.star} asked the ${P.name} what rain is like.`.replace('rain is like', P.sea ? 'it is like to have a sea with a top' : 'rain is like')]), .7);
}
function subject(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, e = P.exp, now = civ.t, war = civ.wars.filter(w => (w.a === P.id || w.b === P.id) && now - w.from < 500).slice(-1)[0], Q = war && civ.peoples.find(x => x.id === (war.a === P.id ? war.b : war.a));
  const L = civ.lives.filter(b => b.legend && b.died && b.people === P.id && b.how !== 'when the cycle ended'), gone = (civ.stars || []).some(s => s.by === P.id) || civ.ships.some(s => s.by === P.id), F = civ.faiths.find(f => f.id === P.faith);
  const opts = [['love', 1.3], ['parent', 1], ['joke', .6], ['plain', 2.2], e.plague ? ['plague', .8] : 0, e.famine ? ['famine', .5] : 0, Q ? ['war', 1.2] : 0, L.length ? ['legend', .9] : 0, gone ? ['stars', 1.4] : 0, P.cul.drive.k === 'home' ? ['stay', .9] : 0, civ.land.live < .6 ? ['world', .9] : 0, F ? ['god', .5] : 0].filter(Boolean);
  const k = pick(rng, opts, x => x[1])[0], used = new Set(civ.works.map(w => w.t)), of = list => rng.pick(list.filter(t => !used.has(t)).concat(list.every(t => used.has(t)) ? [plain(rng)] : []));
  if (k === 'legend') { const b = rng.pick(L); return { t: of([`${b.name} at Home`, `What ${b.name} Said to the Cook`, `${b.name}, Before Any of It`, `The Hands of ${b.name}`, `Nobody Liked ${b.name}`]), w: `about ${b.name}, who had been dead for ${fmt(now - b.died)} years`, b } }
  if (k === 'god') return { t: of([`A Complaint to ${cap(F.god.replace(/^an? /, 'the '))}`, 'I Asked Twice', 'It Is Possible They Are Busy', 'My God Has Never Met My Mother', 'The Reply', 'Somebody Built the Temple Too']), w: `about ${F.god}, and not entirely polite` };
  if (k === 'plain') return { t: of([plain(rng), plain(rng)]), w: rng.pick(['about nothing much, and people could not stop talking about it', 'about one ordinary day', 'about a street that anyone could have walked down', 'about a quarrel over a wall', 'about someone who comes back after a long time', 'about a thief who is bad at it', 'about two old friends who do not say it', 'about the smell of one particular house', 'about a promise that was a mistake', 'about a child who is told to wait, and does', 'about the last night in a home that has been sold', 'about someone who is thanked for something they did not do']) };
  const A = ABOUT[k]; return { t: of(A.t), w: k === 'war' ? A.w + Q.name : A.w };
}
const plain = rng => `The ${rng.pick(ADJ)} ${rng.pick(NOUN)}`;
function work(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, c = P.cul, a = artOf(rng.pick(c.arts).k), S = subject(ctx, P), g = Math.round(clamp(4 + rng.gauss() * 1.9 + (S.b ? .5 : 0), 1, 10));
  const b = Mi.notable(ctx, P, 'artist', `made ${S.t}, ${a.of} ${S.w}`, false, g >= 8 ? 4 : g >= 6 ? 2 : 1), how = g >= 8 ? rng.pick(['People came for days to be there', 'It was hated for a year, and then nobody could remember having hated it', 'Everyone who saw it says that it was about them', 'Two wars were put off for it', 'It was the only thing anyone did for a month', 'People who had not spoken in years spoke about it', 'It is the one they would save from a fire', 'Nobody clapped. Nobody could', 'It has been copied ever since, never quite right', 'Its maker never made anything else', 'Half of them walked out, and came back the next night']) : g >= 6 ? rng.pick(['It was in every house within ten years', 'It is still being argued about', 'Its maker said that it was not finished, and was ignored', 'Children know it before they know who made it', 'It was made for one person, who did not like it']) : null;
  civ.works.unshift({ id: civ.nid++, t: S.t, a: a.k, w: S.w, by: b.name, bid: b.id, people: P.id, pname: P.name, y: civ.t, g, how, mv: c.move && civ.t - c.move.y < 200 ? c.move.n : undefined });
  if (g >= 6) { P.mood = r2(clamp(P.mood + .1, -1, 1)); line(ctx, P, `${b.name} of the ${P.name} made ${S.t}, ${a.of} ${S.w}.${how ? ` ${how}.` : ''}`, g >= 8 ? 1 : .35) }
}
function later(ctx, P, w) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t, far = fmt(now - w.y), put = (t, often) => { w.after = (w.after || []).concat([{ y: now, t }]).slice(-4); line(ctx, P, `${w.t}, by ${w.by}, ${t}.`, often) };
  if (w.lost) { if (rng.next() < .5) { delete w.lost; w.g = Math.min(10, w.g + 1); put(rng.pick(['was found again, behind a wall that was being taken down', `was found again after all that time, in the possession of a family who had thought it was a recipe`]), .8) } return }
  const Q = civ.peoples.filter(x => alive(x) && x !== P && x.cul && Mi.rel(civ, x.id, P.id) > 0 && !(w.after || []).some(a => a.t.includes(x.name))), once = re => (w.after || []).some(a => re.test(a.t)) ? .06 : 1;
  const k = pick(rng, [['copy', Q.length ? 1.2 : 0], ['lost', .8 * once(/lost/)], ['ban', val(P, 'tr') > 0 && w.g > 4 ? .5 * once(/forbidden/) : 0], ['again', once(/again, all|made new/)], ['old', now - w.y > 800 ? once(/still being/) : 0]], x => x[1])[0];
  if (k === 'copy') { const q = rng.pick(Q); w.g = Math.min(10, w.g + .5); Mi.setRel(civ, P.id, q.id, Mi.rel(civ, P.id, q.id) + .1); if (!q.cul.arts.some(b => b.k === w.a) && q.cul.arts.length < 4 && fits(ctx, q, artOf(w.a))) q.cul.arts.push({ k: w.a, y: now, from: P.name }); put(`reached the ${q.name}, who now say that it was theirs`, .5) }
  else if (k === 'lost') { w.lost = now; put(P.atWar ? 'was lost in the war' : 'was lost; there is only the title now, and people who say that their grandparents knew it', .5) }
  else if (k === 'ban') put(rng.pick(['was forbidden, which is how most of the young came to know it by heart', 'was forbidden, and performed that same night in eleven kitchens']), .8);
  else if (k === 'again') put(rng.pick(['was done again, all wrong, and it was better', `was made new, ${far} years after it was first made`]), .3);
  else put(`was still being shown after ${far} years, and somebody still cried at it`, .4);
}
// what is left of a people that is gone: sometimes its songs, in the mouths of those who ended it
function outlive(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ; P.cul.done = 1;
  const m = /(?:conquered by|joined) the (\w+)/.exec(P.how || ''), Q = m && civ.peoples.find(x => alive(x) && x.name === m[1]);
  if (Q && Q.cul && P.cul.arts.length && rng.next() < .6) {
    const a = P.cul.arts.find(x => !Q.cul.arts.some(b => b.k === x.k) && fits(ctx, Q, artOf(x.k))); if (!a) return;
    if (Q.cul.arts.length >= 4) Q.cul.arts.shift(); Q.cul.arts.push({ k: a.k, y: civ.t, from: P.name });
    line(ctx, Q, `The ${P.name} were gone, but within a lifetime the ${Q.name} were making ${artOf(a.k).n} the way the ${P.name} had.`, .8);
  }
}

// ---------------------------------------------------------------- games, festivals and the great games between peoples
function play(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, c = P.cul;
  if (chance(rng, 1 / 2600)) { c.play = game(ctx, P, civ.t); line(ctx, P, `The ${P.name} went mad for a new game, ${c.play.n}: ${GAMES[c.play.i].d}.`, .9) }
  if (chance(rng, 1 / 2600)) { const was = c.fest.i; c.fest = fest(ctx, P, civ.t); if (c.fest.i !== was) line(ctx, P, `The ${P.name} began to keep ${FESTS[c.fest.i].n}: ${FESTS[c.fest.i].d}.`, .8) }
}
function cup(ctx, live) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t, K = civ.cup, can = live.filter(P => P.know.includes('wheel') && P.pop > 5000);
  if (!K) {
    if (can.length < 4 || !chance(rng, 1 / 500)) return;
    const H = rng.pick(can), t = civ.towns.filter(t => t.people === H.id && !t.gone).sort((a, b) => b.pop - a.pop)[0];
    civ.cup = { n: `the ${t ? t.name : H.name} Games`, by: H.name, play: H.cul.play, y: now, held: 0, won: {}, last: null, run: 0 };
    Mi.say(ctx, `The peoples of ${ctx.p.name} met for the first time only to play: ${civ.cup.n}, at ${H.cul.play.n}, the game of the ${H.name}. They agreed to do it again.`, H, true); return;
  }
  if (can.length < 3) return;
  // every five years, unless too many of them are at war
  const war = civ.wars.filter(w => !w.to);
  if (war.length >= Math.max(4, can.length / 3)) { K.missed = (K.missed || 0) + 1; if (K.missed === 1) line(ctx, null, `${cap(K.n)} were not held. Too many of the players were at war.`, .5); return }
  const back = K.missed; K.missed = 0; K.held++;
  const W = pick(rng, can, P => (1 + (val(P, 'co') + val(P, 'ma')) * .3) * (1 + rng.next()) * (P.cul.play.n === K.play.n ? 1.3 : 1) * (K.last === P.id ? 1 + Math.min(1.2, K.run * .5) : 1)), prev = K.won[W.id];
  K.run = K.last === W.id ? K.run + 1 : 1; K.last = W.id; K.lname = W.name; W.mood = r2(clamp(W.mood + .15, -1, 1));
  K.won[W.id] = { n: (prev ? prev.n : 0) + 1, y: now, name: W.name };
  for (const id of Object.keys(K.won)) if (!live.some(P => P.id === +id)) delete K.won[id];
  if (back > 8) line(ctx, W, `${cap(K.n)} were held again, for the first time in ${fmt(back * DY)} years, and the ${W.name} won.`, .6);
  else if (K.run === 5) line(ctx, W, `The ${W.name} won ${K.n} for the fifth time running, and nobody else is enjoying it.`, 1);
  else if (prev && now - prev.y > 700 || !prev && K.held > 100) { const pl = Mi.notable(ctx, W, 'player', `won ${K.n} for the ${W.name}, ${prev ? `for the first time in ${fmt(now - prev.y)} years` : 'who had never won before'}`, false, 3); line(ctx, W, `The ${W.name} won ${K.n}${prev ? ` for the first time in ${fmt(now - prev.y)} years` : `, which they had never won`}. ${pl.name} was carried home by strangers.`, 1) }
  // two who are at war can meet there; now and then that is enough
  if (war.length && rng.next() < .015) { const w = rng.pick(war), A = live.find(P => P.id === w.a), B = live.find(P => P.id === w.b); if (A && B && can.includes(A) && can.includes(B)) { Mi.endWar(ctx, w, 'peace', null); Mi.setRel(civ, A.id, B.id, .2); Mi.say(ctx, `The ${A.name} and the ${B.name} had to stop their war to play each other at ${K.n}, and afterwards nobody gave the order to start again.`, A, false) } }
}

// ---------------------------------------------------------------- great works: longer than a life
const GREAT = {
  room: P => P.sea ? ['a city hung in open water, fastened to nothing'] : ['a city built downwards, forty floors into the rock'],
  want: P => P.sea ? ['a net of pipes that lifts cold, rich water out of the deep'] : ['a river, turned round to run through dry land'],
  wonder: P => ['an eye the width of a valley, pointed at the sky', P.sea ? 'a shaft to the bottom of the deepest trench' : 'a road to the very top of the highest mountain'],
  faith: P => [P.sea ? 'a stair of lamps from the deepest town up to the air' : 'a stair of ten thousand steps with nothing at the top'],
  glory: P => ['a gate so tall that the clouds go through it'].map(t => P.sea ? 'an arch that breaks the surface, so that it can be seen from the sky' : t),
  refuge: P => ['a wall with a town inside it'].map(t => P.sea ? 'a town inside a dead volcano, with one way in' : t),
  memory: P => ['a hall with the name of everyone who has died', 'a clock that ticks once a year'],
  home: P => [P.sea ? 'a reef garden that takes a day to swim across, and is for nothing' : 'a garden that takes a day to walk across, and is for nothing'],
};
function works(ctx, P) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t, W = civ.wonders.find(w => w.people === P.id && !w.done && !w.left);
  if (W) {
    if (now >= W.due) { W.done = now; P.mood = r2(clamp(P.mood + .3, -1, 1)); line(ctx, P, `The ${P.name} finished ${W.n}: ${W.d}. It had taken ${fmt(now - W.y)} years, and nobody who began it was alive.`, 1) }
    else if (chance(rng, P.atWar ? .0016 : .0005)) { W.left = now; line(ctx, P, `The ${P.name} stopped work on ${W.n}, ${W.d}, after ${fmt(now - W.y)} years. The ${P.sea ? 'fish' : 'birds'} have it now.`, .8) }
    return;
  }
  if (!P.know.includes('building') || !chance(rng, 1 / 2400)) return;
  const have = civ.wonders.filter(w => !w.gone).map(w => w.d), d = GREAT[P.cul.drive.k](P).filter(x => !have.includes(x)); if (!d.length) return;
  const t = civ.towns.filter(t => t.people === P.id && !t.gone).sort((a, b) => b.pop - a.pop)[0], w = { id: civ.nid++, n: `the ${rng.pick(['Work', 'Labour', 'Folly', 'Patience', 'Promise'])} of ${t ? t.name : P.name}`, d: rng.pick(d), people: P.id, pname: P.name, town: t ? t.id : null, tname: t ? t.name : null, y: now, due: Math.round(now + 60 + rng.next() * 240), k: P.cul.drive.k };
  if (civ.wonders.some(x => x.n === w.n)) return;
  civ.wonders.unshift(w); if (civ.wonders.length > 24) civ.wonders.length = 24;
  line(ctx, P, `The ${P.name} began ${w.n}: ${w.d}. ${DRIVE[w.k].w}, and none of them will see it finished.`.replace('. They', `. The ${P.name}`).replace('The ' + P.name + ' want', 'They want'), .7);
}

// ---------------------------------------------------------------- the stars
const C_OLD = .05;   // how fast the first ships go, as a part of the speed of light
function stars(ctx, live) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t;
  if (civ.first && !civ.first.heard && now >= civ.first.due) firstWord(ctx, live);
  const here = civ.stars.filter(s => !s.end), flying = civ.ships.length;
  // ---- those at home who want to go, and can
  for (const P of live) {
    if (!P.know.includes('stars') || here.length + flying >= MAX_STARS) continue;
    const d = P.cul.drive; if (d.k === 'home' || P.pop < 1e6) continue;
    if (chance(rng, d.s / 13000 * (d.k === 'refuge' && P.atWar ? 2 : 1))) launch(ctx, P, null);
  }
  // ---- ships on the way
  for (const v of civ.ships.slice()) if (now >= v.eta) { civ.ships.splice(civ.ships.indexOf(v), 1); arrive(ctx, v) }
  // ---- what they have settled
  for (const s of here) {
    s.pop = Math.round(Math.min(s.max, s.pop + s.pop * .009 * DY * (1 - s.pop / s.max)));
    const age = now - s.y, P = civ.peoples.find(x => x.id === s.by);
    if (s.news && now >= s.news.y) { const n = s.news; delete s.news; s.heard = n.y; if (P && alive(P) && (n.big || rng.next() < .45)) Mi.say(ctx, n.t, P, !!n.big); if (n.first) ctx.first('settled', n.first, 'settled', true) }
    // most that fail, fail early
    if (chance(rng, age < 400 ? .00035 : s.max < 5e6 ? .00006 : .000012)) { finish(ctx, s, rng.pick(age < 400 ? ['the machines that made the air gave out, one after another', 'the second harvest failed, and there was no third', 'they divided over who should lead, and there were not enough of them to divide'] : ['their star flared, and there was no warning', 'nobody knows; there was one ordinary message, and then none', 'they packed up everything and moved on, and did not say where'])); continue }
    if (s.own == null && age > 900 && chance(rng, 1 / 3500)) {
      s.own = { n: C.properName(rng), y: now };
      line(ctx, P && alive(P) ? P : null, `The settlers around ${s.star}, ${s.ly} light-years away, sent word that they were not ${P ? `the ${P.name}` : 'anyone\'s'} any more. They call themselves the ${s.own.n}.`, .7);
      if (!civ.firsts.ownstar) { civ.firsts.ownstar = now; ctx.first('ownstar', `For the first time, a people was born among the stars: the ${s.own.n}, around ${s.star}, whose forebears had come from ${ctx.p.name}.`, 'settled', true) }
    }
    if (!s.quiet && age > 600 && chance(rng, 1 / 22000 * ((civ.fx && civ.fx.quiet) || 1))) { s.quiet = now; line(ctx, P && alive(P) ? P : null, `${s.set}, around ${s.star}, stopped answering. The last message was about the weather.`, .8) }
    else if (s.quiet && chance(rng, 1 / 2500)) { const n = now - s.quiet; delete s.quiet; line(ctx, P && alive(P) ? P : null, `${s.set}, around ${s.star}, answered again after ${fmt(n)} years, and wanted to know who was asking.`, .9) }
    if (age > 1200 && s.pop > 2e6 && here.length + civ.ships.length < MAX_STARS && chance(rng, 1 / 11000)) launch(ctx, P, s);
  }
  const dead = civ.stars.filter(s => s.end); if (dead.length > 20) { const old = new Set(dead.sort((a, b) => a.end.y - b.end.y).slice(0, dead.length - 20)); civ.stars = civ.stars.filter(s => !old.has(s)) }
}
function finish(ctx, s, how) {
  const civ = ctx.W.civ, P = civ.peoples.find(x => x.id === s.by); s.end = { y: civ.t, how }; s.pop = 0; delete s.news;
  if (s.sys) { const S = ctx.G.systems.find(x => x.id === s.sys); if (S) for (const q of S.planets) if (q.outposts) q.outposts = q.outposts.filter(o => o.name !== s.set) }
  line(ctx, P && alive(P) ? P : null, `${s.set}, around ${s.star}, came to an end: ${how}.`, .7);
}
// a star near enough to try for, that no one has gone to yet
function target(ctx, from) {
  const { rng } = ctx, civ = ctx.W.civ, o = from ? from.at : [0, 0, 0], taken = civ.stars.map(s => s.at).concat(civ.ships.map(s => s.at), [[0, 0, 0]]);
  let best = null;
  // a real star, with worlds of its own, if one is near: nobody at home knows yet what is there (see others.js)
  for (const n of civ.near || []) { const d = Math.hypot(...n.at.map((x, i) => x - o[i])); if (d < 32 && !civ.stars.some(s => s.sys === n.sys) && !civ.ships.some(s => s.sys === n.sys) && rng.next() < .3) return { s: d, d, at: n.at, star: n.star, w: n.w, sys: n.sys } }
  for (let i = 0; i < 14; i++) {
    const d = 3.6 - Math.log(1 - rng.next() * .97) * (rng.next() < .12 ? 9 : 3.4), a = rng.next() * Math.PI * 2, z = (rng.next() * 2 - 1) * .8, h = Math.sqrt(1 - z * z), at = [o[0] + Math.cos(a) * h * d, o[1] + Math.sin(a) * h * d, o[2] + z * d].map(x => +x.toFixed(1));
    if (taken.some(t => Math.hypot(t[0] - at[0], t[1] - at[1], t[2] - at[2]) < 3.3)) continue;
    // (a settlement sends its ships onward, away from home)
    const s = d - (from ? .95 * (Math.hypot(...at) - Math.hypot(...o)) : 0); if (!best || s < best.s) best = { s, d, at };
  }
  return best;
}
function launch(ctx, P, from) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t, T = target(ctx, from); if (!T) return;
  const k = from ? (rng.next() < .5 && from.k !== 'home' ? from.k : pick(rng, Object.keys(DRIVE).filter(x => x !== 'home' && x !== 'faith'), () => 1)) : P.cul.drive.k;
  const why = from ? { room: `${from.set} had filled up`, want: `${from.set} had never had enough metal`, wonder: 'the next star was the brightest one in their sky', glory: 'the ones at home had stopped being impressed', refuge: `half of ${from.set} could no longer live with the other half`, memory: 'they did not want to be the last place anyone had got to', faith: 'their god had not said to stop' }[k] : P.cul.drive.why;
  civ.sent++;
  const fx = civ.fx || {}, speed = Math.min(.28, Math.min(.12, C_OLD + civ.sent * .001) * (fx.speed || 1)) * (.85 + rng.next() * .3), star = T.star || C.properName(rng), aboard = Math.round((from ? 1500 : 4000) * (.6 + rng.next() * 1.6) / 10) * 10, ship = rng.pick(['Second Morning', 'No Need to Wait Up', 'The Good Coat', 'Everyone We Could Carry', 'Patience', 'Somebody Has To', 'My Sister\'s Idea', 'Further', 'Bring a Light', 'The Long Way', 'Not Lost', 'A Door Left Open', 'What Is It Like', 'Tell Them We Went', 'Room for One More', 'Ask Me When We Get There', 'Thank You for Supper', 'The Quiet Neighbour', 'Late but Coming', 'It Was Only a Thought']);
  const by = from ? null : Mi.notable(ctx, P, 'explorer', `left ${ctx.p.name} aboard ${ship}, for the star ${star}, ${fx.sleep ? 'to sleep the whole way' : 'knowing that only the children of the ones aboard would arrive'}`, false, 4);
  if (by) { by.fate = fx.sleep ? `was last seen at ${ctx.p.name}, asleep aboard ${ship}` : `died aboard ${ship}, on the way to ${star}`; by.span = Math.max(by.span, Math.round(now - by.born) + 12) }
  civ.ships.push({ id: civ.nid++, n: ship, star, w: T.w, sys: T.sys, at: T.at, ly: +Math.hypot(...T.at).toFixed(1), d: +T.d.toFixed(1), y: now, eta: Math.round(now + T.d / speed), by: P ? P.id : null, pname: from && from.own ? from.own.n : P ? P.name : from ? from.set : '', from: from ? from.id : null, aboard, k, why, asleep: fx.sleep, who: by ? by.name : undefined });
  if (!civ.firsts.starship) { civ.firsts.starship = now; ctx.first('starship', `For the first time, a ship set out between the stars: the ${P.name} of ${ctx.p.name} left for ${star}. Their reason: ${why}.`, 'starship', true) }
  const v = civ.ships[civ.ships.length - 1], yrs = v.eta - now;
  if (from) line(ctx, P && alive(P) ? P : null, `A ship left ${from.set}, which ships had once come to, for the star ${star}: ${why}.`, .3);
  else Mi.say(ctx, `${v.who} of the ${P.name} left ${ctx.p.name} aboard ${ship}, with ${fmt(aboard)} others, for the star ${star}, ${v.d} light-years away. It will take ${fmt(yrs)} years${v.asleep ? ', and they will sleep through them' : ''}. Their reason: ${why}.`, P, civ.sent <= 3 || rng.next() < .1);
}
function arrive(ctx, v) {
  const { rng } = ctx, civ = ctx.W.civ, now = civ.t, P = civ.peoples.find(x => x.id === v.by), home = P && alive(P) ? P : null;
  if (rng.next() < .13) {   // a ship that is not heard from: at home they only know when the word does not come
    civ.lostShips = (civ.lostShips || []).concat([{ n: v.n, star: v.star, y: now, pname: v.pname }]).slice(-12);
    line(ctx, home, `The year came when ${v.n} should have reached ${v.star}, and then the year came when word of it should have reached ${ctx.p.name}. Nothing did.`, .7); return;
  }
  const real = v.sys && ctx.G.systems.find(S => S.id === v.sys), pl = real && ground(ctx, real, P) || pick(rng, PLACES, x => x.w * (P && P.sea ? x.sea : 1) * (x.k === 'open' && civ.fx && civ.fx.open || 1)), set = C.properName(rng), first = !civ.stars.length && !civ.firsts.settled;
  const s = { id: v.id, star: v.star, w: v.w, sys: v.sys, on: pl.on, pn: pl.on ? pl.n : undefined, set, at: v.at, ly: v.ly, place: pl.k, max: Math.round(pl.max * (.5 + rng.next())), pop: v.aboard, y: now, by: v.by, pname: v.pname, from: v.from, asleep: v.asleep, k: v.k, why: v.why, ship: v.n, left: v.y };
  if (first) civ.firsts.settled = now;
  const took = fmt(now - v.y);
  s.news = { y: Math.round(now + v.ly), t: `Word came from ${v.star}, ${v.ly} light-years away. ${v.n} had arrived ${took} years after it left, and those aboard had founded ${set} in ${pl.n}.${first ? ' Nobody who heard it had ever met anybody who went.' : v.asleep ? ' They were the same people who had left.' : ''}`, big: first ? 1 : 0 };
  if (first) s.news.first = `For the first time, beings heard from people of their own who live around another star: ${set}, around ${v.star}, founded from ${ctx.p.name}.`;
  civ.stars.push(s);
  if (pl.p) pl.p.outposts = (pl.p.outposts || []).concat([{ name: set, people: v.pname, from: ctx.p.name, y: now }]).slice(-12);
}
// a real star has worlds of its own: which of them they would choose, and what they would find there
function ground(ctx, S, P) {
  const at = S.planets.filter(p => !p.gone), sea = P && P.sea, L = p => p.life && !p.life.dead && p.life.s || 0, was = k => PLACES.find(x => x.k === k);
  const best = at.filter(p => p.hab).sort((a, b) => L(b) - L(a))[0], cold = at.find(p => p.type === 'icy'), rock = at.find(p => p.type === 'rock' && p.T < 420), big = at.find(p => p.type === 'gas' || p.type === 'icegiant');
  const mk = (k, p, n, max) => ({ ...was(k), n, max: max || was(k).max, on: p.name, p });
  if (best && L(best) >= 7) return null;
  if (best && L(best) >= 5) {
    const a = ctx.lifeOn && ctx.lifeOn(best), { rng } = ctx;
    return mk('open', best, `a few towns on ${best.name}, which was full of living things before they came.${a ? ` ${rng.pick([`There is one there that they call the ${a.n}: ${a.p}. It had never seen anybody, and walked straight up to them`.replace('walked', a.sea ? 'swam' : 'walked'), `The children are not supposed to feed the ${a.n}, ${a.p}, and do`, `They share it with the ${a.n}, ${a.p}, which was there first and behaves like it`, a.smart ? `The ${a.n}, ${a.p}, watch the houses at night, and seem to be working something out` : `Every house has a wall against the ${a.n}, ${a.p}, which means no harm and is very heavy`, `The first law that they made was about the ${a.n}, ${a.p}: leave it alone`])}` : ''}`, 9e8);
  }
  if (best && L(best) > 0) return mk('open', best, `towns on ${best.name}, where nothing had ever lived but cells`);
  if (best) return mk('open', best, `towns on ${best.name}, where nothing had ever lived at all`);
  if (cold && (sea || !rock)) return mk('ice', cold, `a warm sea under the ice of ${cold.name}`); if (rock) return mk('dome', rock, `halls under domes, on ${rock.name}`); if (big) return mk('ring', big, `a ring of turning halls, in the light of ${big.name}`);
  return null;
}
// the first ship of all, sent before anyone wrote down why: what it has to say has been on its way ever since
function firstWord(ctx, live) {
  const { rng } = ctx, civ = ctx.W.civ, f = civ.first, now = civ.t; f.heard = now;
  const P = live.slice().sort((a, b) => val(b, 'cu') - val(a, 'cu'))[0], n = f.ly.toLocaleString('en-US'), ago = fmt(now - f.y), own = C.properName(rng), k = rng.pick(['alive', 'alive', 'song', 'ask']);
  const what = k === 'alive' ? `They call themselves the ${own} now. They said that they were well, that there were a great many of them, and that they had always wondered if ${ctx.p.name} was real.` : k === 'song' ? `It was a song, in words that nobody had used for ${ago} years, and at the end of it someone said: we do not know who this is for.` : `It asked one question, over and over, in the old speech of the ${f.pname}: is anyone still there?`;
  Mi.say(ctx, `A message came from ${f.star}, ${n} light-years away, where the ${f.pname} had sent a ship ${ago} years before. ${what}`, P, true);
  ctx.first('firstword', `The first ship that ever left ${ctx.p.name} was heard from, ${ago} years after it went. ${what}`, 'settled', true);
  Mi.notable(ctx, P, 'sage', `was listening when the message came from ${f.star}, and heard it before anyone else on ${ctx.p.name}`, false, 4);
  f.said = what;
  if (k !== 'song') civ.stars.push({ id: civ.nid++, star: f.star, set: f.star, at: f.pos, ly: f.ly, place: 'ship', max: 9e6, pop: k === 'alive' ? 7400000 : 12000, y: Math.round(f.y + f.ly / C_OLD), by: null, pname: f.pname, from: null, k: null, why: null, old: 1, own: k === 'alive' ? { n: own, y: null } : undefined, heard: now });
  civ.outposts = civ.outposts.filter(o => !(o.star && o.name === f.star));
  // a people that thought it was alone looks up again
  for (const Q of live) if (Q.cul.drive.k === 'home' && rng.next() < .5 || rng.next() < .2) Q.cul.drive = { k: 'wonder', s: .8, y: now, why: `someone answered from ${f.star}, after ${ago} years` };
}

// ---------------------------------------------------------------- a cycle ends: everything they made goes, but not without a trace
function restart(ctx) {
  const civ = ctx.W.civ, now = civ.t; if (!civ.land) return;
  for (const x of parts) x.restart(ctx);
  for (const P of civ.peoples) delete P.cul;
  civ.stars = []; civ.ships = []; civ.sent = 0; civ.first = null; civ.lostShips = []; civ.cup = null; civ.wonders = [];
  // the metal of the old cities is still in the ground, for whoever learns to dig
  civ.land = { rare: civ.land.rare, ore: Math.max(civ.land.ore, .6), fuel: Math.max(civ.land.fuel, .3), live: 1, ruins: now };
  civ.relics = (civ.works || []).filter(w => !w.lost).sort((a, b) => b.g - a.g).slice(0, 6).map(w => ({ t: w.t, a: w.a, by: w.by, pname: w.pname, y: w.y })).concat(civ.relics || []).slice(0, 12); civ.works = [];
}

// ================================================================ in words, for the pages
const buildWords = P => { const m = matOf(P), f = formOf(P); return m ? `in ${m.n}, ${f.n}` : '' };
function ways(P) {
  const c = P && P.cul; if (!c) return null; const g = c.play && GAMES[c.play.i], f = c.fest && FESTS[c.fest.i];
  return { build: `They build ${buildWords(P)}.`, take: `${TAKE[c.take][P.sea ? 's' : 'l']}.`, arts: c.arts.map(a => ({ n: artOf(a.k).n, d: artOf(a.k).d, from: a.from })), play: g ? { n: c.play.n, d: g.d } : null, fest: f ? { n: f.n, d: f.d } : null, move: c.move, drive: c.drive ? { k: c.drive.k, n: DRIVE[c.drive.k].n, w: DRIVE[c.drive.k].w, why: c.drive.why } : null };
}
const placeWord = k => (PLACES.find(p => p.k === k) || PLACES[0]).n;
Mi.hooks.tick = tick; Mi.hooks.restart = restart; Mi.hooks.stars = true;
return { parts, tick, restart, ways, buildWords, matOf, formOf, artOf, placeWord, drive: DRIVE, MATS, FORMS, ARTS, GAMES, FESTS, TAKE, MOVES, MAX_STARS };
});
