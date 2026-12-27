/* The System: a One's life as a sequence of scenes, shared by the film (story.html) and the book (book.html).
   Created by Ryan Yorke.

   What each thing the record says a One did looks like (acted out in their town, or a scene of its own), what it is
   called, which part of their life it belongs to; and build(O): their world, then a chapter for each thing they did
   (each once), then their end. */
(function (root) {
const V2 = root.V2;
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
const ord = n => ORD[n - 1] || `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
// what each thing a One does looks like, acted out in their town
const ACT = [
  // the rogue with something of them in it, and what it cost to end it
  [/^was found by the rogue|^counted forty of it/, 'swarm'], [/^gave themselves\. They went into the rogue|^went into the rogue|^was overwritten by the rogue/, 'power'], [/^gave up everything they could do|^went back to work as a|^reached for something across the room|^was passed in the street|^was ill for a week|^found they could no longer tell|^fell asleep in the middle|^tried to remember what the code|^noticed they were getting old|^died old, a /, 'ordinary'], [/^gave up what they felt for/, 'loss'], [/^sat across from|^was asked by .+? what they had done wrong|^heard that .+? was well|^found something .+? had once given|^went to see /, 'friend'], [/^saw a stranger in|^found out what: the rogue/, 'witness'],
  [/^was born/, 'born'], [/^woke on their own|^was found and woken|^woke again|remembered what they were, and what the Source had done/, 'wake'], [/^made the world glitch|every shadow on .* pointed/, 'glitch'], [/^was consumed/, 'power'],
  // what they come to understand and set out to do
  [/^learned from the awakened what they knew/, 'learn'], [/^set out (for|to find|to bring|to undo)/, 'leave'], [/^went back among the living|^stayed among the living/, 'among'],
  // what the Source does as it comes to fear them
  [/^was set on by the whole of/, 'swarm'], [/^felt the Source take |^found that the Source had rewritten .* into a stranger/, 'taken'],
  [/^went into the Source's hold for|living as a stranger, and gave them back|living their new life, happy in it|^tore the Keeper out of|^reached into what had been done to|^saw the Keeper come out of/, 'found'],
  [/taken over by a Keeper and sent against them/, 'taken'], [/killed by the Keepers sent for them/, 'loss'], [/^went among the taken of/, 'swarm'], [/^was there when the Keepers came for/, 'fight'], [/^stood between the Keepers and the/, 'protect'], [/^was caught by the Source at last/, 'rewritten'],
  [/^saw the Source stop holding back|three Keepers|unmade three at once|^had to tear the Keeper out of|had not come apart like the others/, 'fight'],
  [/would not be rewritten|^had their reach back/, 'power'], [/^went through the door meaning|^let the Source take them in/, 'cross'],
  [/^felt the Source begin to unmake|^felt the Source still /, 'hold'], [/^rewrote what the Source had done/, 'free'], [/back to sleep/, 'sleep'], [/had not been destroyed/, 'among'],
  [/decided together that .* should end/, 'unmaking'],
  [/^could now reach|^worked with the Source to will|^reached past the Source|^came out ahead of the Source|^changed how the Source/, 'power'],
  [/ to what the world is|tried to wake others/, 'teach'], [/^taught a child to read the code|^taught |another child the code/, 'tutor'],
  [/unmade|^fought|survived what should|wounded|^was defeated|^went after the Keepers/, 'fight'],
  [/went into hiding|^hid from|without being seen/, 'hide'], [/stood guard|kept watch over|^kept the refuge|^turned the Keepers away|^kept watch at the edge|^kept the Keepers away/, 'protect'], [/questioned by|^bargained/, 'questioned'],
  [/driven out/, 'leave'], [/came to love/, 'love'], [/^crossed to|door of the Source|given the key|^chose to return to the Source/, 'cross'],
  [/rewrote the harvests|^renewed what they had rewritten|^cooled /, 'mend'], [/^lost /, 'loss'], [/^was taken to the refuge/, 'refuge'],
  [/kindness worth protecting|same kindness again|^sat with /, 'friend'], [/learned everything|worked out alone|settled a question the elders/, 'learn'],
  [/lived for a while as an ordinary|back to being an ordinary/, 'ordinary'], [/rebuild after a hard year|rebuild once more/, 'rebuild'], [/^saw strangers|share what little they had again|^watched the |^ended a war/, 'witness'],
  [/went looking for|^found the Keymaker|^searched/, 'seek'],
];
const actOf = t => (ACT.find(([re]) => re.test(t)) || [0, 'wonder'])[1];
// what is shown as a scene of its own (vista.html): the sea, the sky, a shell up close, the town on the horizon
const VISTA = [
  [/^learned what the rogue .+? was: something of them|^was asked again what they would give/, 'insight', 'speak'],
  // the Source, afraid of them: Harrows sent against the refuge, two doors, the Source rewritten
  [/had made Harrows/, 'harrows'], [/the Harrows came through its walls, and stopped them/, 'harrows', 'stop'], [/Harrows broke into|another refuge, .* to the Harrows/, 'harrows', 'fall'],
  [/^was brought before the Source, which/, 'doors'], [/^chose to forget, and let the Source rewrite them|^refused to forget/, 'doors', 'back'],
  // the Source's offices: the Seer, the Gardener, the Designer
  [/^was taken by the awakened to the Seer|^found the Seer, /, 'insight', 'speak'], [/^met the Gardener, /, 'rise'], [/^met the Designer, |^was found, before the end, by the Designer/, 'insight', 'code'],
  // the choices the Source put to them, to watch what they would choose
  [/knew that saving them would show the Source|^saved them, every one|^stayed hidden, and watched/, 'storm'], [/^was shown two things held over the edge|^chose .+?\. .+? went still|^chose .+?, and watched the Source take/, 'doors', 'still'],
  [/^was shown, by the Source, the life they would have had|^stepped into it, and lived there a year|^turned their back on it/, 'insight', 'dream'],
  [/broken and at their mercy|^ended it\. The Source felt it go|^let it go\. It looked at them/, 'harrows', 'stop'], [/^could tell the .+? what their world truly was|^told them, in the open|^kept it, and let the/, 'songs'],
  [/^was offered a bargain by the Source|^gave up .+?, and watched everyone it held walk free|^would not give up/, 'doors', 'still'], [/^was offered a piece of the Source's own power|^took it, and remade one thing|^refused it, and the offer/, 'power'], [/^chose the door to the Source|^chose, at the door, to give themselves up|^gave themselves up to the Source/, 'doors', 'source'], [/^chose the other door/, 'doors', 'back'],
  // the code: given to the Source, or torn from them; carried by the next One, in dreams, and remembered
  [/^gave the Source their code|^had their code torn from them/, 'insight', 'code'], [/^remembered, as if from a life/, 'insight', 'remember'],
  [/^dreamed, again and again, of a town|^woke one night saying a name|^dreamed of being someone else|^dreamed of two doors/, 'insight', 'dream'], [/^knew, the first time they saw the sea at night/, 'sea'],
  [/^took neither door/, 'doors', 'neither'], [/^refused, and chose the other door/, 'doors', 'back'], [/^went to the Source at last and gave themselves up/, 'doors', 'source'],
  // the war: the Source taking more and more of what they love
  [/^saw the Source turn everything it had against/, 'overrun'], [/taken in a single night|^saw the first towns of/, 'overrun', 'first'], [/^saw the Source take whole cities/, 'overrun', 'cities'],
  [/^saw half of .* taken/, 'overrun', 'half'], [/^saw almost every living thing on .* taken/, 'overrun', 'all'], [/Harrows were cutting into the refuge/, 'harrows'], [/^came to understand that/, 'insight'], [/^set out to speak with the Source|^spoke (with|to) the Source/, 'insight', 'speak'], [/^made peace with the Source/, 'insight', 'peace'],
  [/^rewrote the Source itself|^became the Source/, 'rules', 'rewrite'],
  // what they wonder at once they know what the world is
  [/could see the rules that held it burning/, 'rules'], [/listened all night to the Source at work/, 'sea', 'hum'], [/marks left by every One before them/, 'pages', 'marks'],
  [/a star being born in another galaxy/, 'galaxy'], [/felt for the edges of their universe/, 'cosmos'],
  [/counted the waves/, 'waves'], [/tide reached the shore .* twice/, 'waves', 'glitch'], [/watched the sea at night|by the sea at night again/, 'sea'], [/^watched .* rise and felt/, 'rise'],
  [/flock rise from the water|another flock rise/, 'flock'], [/a shoal turned/, 'shoal'], [/grain of a(nother)? shell/, 'shell'],
  [/seasons and the stars keep time/, 'stars'], [/stars over .* stuttered/, 'stars', 'stutter'],
  [/stopped (a|another) storm/, 'storm'], [/rain hung still/, 'storm', 'still'], [/message in the (night )?sky/, 'message'], [/single ray of light/, 'ray'],
  [/counting every living thing/, 'count'], [/oldest songs/, 'songs'], [/came back as an echo/, 'songs', 'echo'],
  [/saw rules in the weather/, 'rules'], [/that the world ran on rules/, 'rules', 'seams'], [/a way of counting/, 'numbers'],
  [/decided together that .* should end/, 'unmaking'],
  [/tides of .* stood still/, 'waves', 'still'], [/every star over .* went out/, 'stars', 'out'], [/every voice on .* fell silent/, 'waves', 'silent'], [/rain on .* fell upward/, 'storm', 'up'],
  [/^could now reach (the System|other universes)|perceived that there was only one universe|^reached past the Source|^worked with the Source to will|^was consumed/, 'cosmos'],
  [/^could now reach their galaxy|between its stars/, 'galaxy'], [/^could now reach/, 'power'],
  [/hidden space shaped like the house|opened onto a room that was gone/, 'house'], [/a cup dropped/, 'cup'], [/two scribes .* wrote/, 'pages'], [/every bell in/, 'bells'],
];
const vistaOf = t => VISTA.find(([re]) => re.test(t));
// (a variant of a scene is the world slipping, unless it has a title of its own)
const VTITLE = { 'insight/code': 'Their code', 'insight/remember': 'Remembering', 'insight/dream': 'A life not their own', overrun: 'War', 'overrun/first': 'Taken', 'overrun/cities': 'Taken', 'overrun/half': 'Half of everything', 'overrun/all': 'Almost everything', insight: 'Understanding', 'insight/speak': 'Speaking with the Source', 'insight/peace': 'Peace', 'doors/neither': 'Neither door', 'sea/hum': 'Listening to the Source', 'pages/marks': 'The Ones before', 'harrows/stop': 'Stopping the Harrows', 'harrows/fall': 'The refuge falls', 'doors/source': 'The door to the Source', 'doors/back': 'The other door', 'rules/rewrite': 'Rewriting the Source', harrows: 'The Harrows', doors: 'Two doors', waves: 'The waves', sea: 'The sea at night', rise: 'Something watching back', flock: 'The flock', shoal: 'The world slips', shell: 'The shell', stars: 'The stars and the seasons', storm: 'The storm', message: 'A message in the sky', ray: 'A ray of light', count: 'Counting', songs: 'The oldest songs', rules: 'Rules', numbers: 'A way of counting', unmaking: 'The unmaking', cosmos: 'Beyond', galaxy: 'The stars within reach', power: 'Power', house: 'A hidden house', cup: 'The world slips', pages: 'The world slips', bells: 'The world slips' };
// the choices the Source put to them
const TRIAL_T = { save: 'To save them', scales: 'One or the many', mirror: 'The life they never had', mercy: 'At their mercy', truth: 'What the world is', friend: 'The bargain', power: 'A gift from the Source', price: 'The price', forget: 'To forget', doors: 'Two doors' };
// a glitch in a town: which kind, so it can be shown as itself
const glitchV = t => /stranger/.test(t) ? 'stranger' : /shadow/.test(t) ? 'shadows' : /street/.test(t) ? 'street' : '';
const howOf = t => /three Keepers|unmade three|stop holding back/.test(t) ? 'three' : /^was set on by the whole of/.test(t) ? (/pulled the Source out/.test(t) ? 'pull' : 'spare') : /^felt the Source take /.test(t) ? 'held' : /into a stranger/.test(t) ? 'forgot' : /happy in it/.test(t) ? 'left' : /Source's hold for|^reached into what had been done to/.test(t) ? 'hold' : /^tore the Keeper out of|^saw the Keeper come out of/.test(t) ? 'unpossess' : /taken over by a Keeper and sent against/.test(t) ? 'possessed' : /^went among the taken/.test(t) ? 'pull' : /unmade|came out ahead/.test(t) ? 'unmade' : /wounded|barely escaped|defeated/.test(t) ? 'wounded' : /survived/.test(t) ? 'survived' : '';
const TITLE = { swarm: 'Turned on them', taken: 'Taken', found: 'Brought back', rewritten: 'Rewritten', three: 'Keepers made against them', hold: 'Held still', free: 'Let go', sleep: 'Put back to sleep', among: 'Among the still', rebuild: 'Rebuilding', born: 'Born', wake: 'Waking', glitch: 'The world slips', unmaking: 'The unmaking', power: 'Power', teach: 'Waking others', tutor: 'Teaching', fight: 'Keepers', hide: 'Hiding', protect: 'Standing guard', questioned: 'Questioned', leave: 'Driven out', love: 'Love', cross: 'A door', mend: 'Mending the world', loss: 'Loss', refuge: 'The refuge', friend: 'A friend', learn: 'Learning', ordinary: 'An ordinary life', witness: 'Watching', seek: 'Searching', wonder: 'Something no one else could see' };
const WHEN = { born: 'night', loss: 'dusk', hide: 'night', love: 'dusk', unmaking: 'day', glitch: 'afternoon', wonder: 'dusk', witness: 'afternoon', friend: 'evening', refuge: 'dawn' };
const DUR = { unmaking: 25, fight: 21, power: 20, witness: 22, loss: 22, born: 18, ordinary: 15, wonder: 16, seek: 21, love: 24 };
const PARTS = ['', 'Not knowing', 'Awake', 'Power', 'The Source'];
const REPEAT_V = new Set(['waves', 'flock', 'shoal', 'shell', 'rise', 'stars', 'sea', 'songs', 'count', 'numbers', 'storm', 'ray', 'message']);
const REPEAT = new Set(['fight', 'wonder', 'mend', 'protect', 'teach', 'hide', 'witness', 'ordinary', 'swarm']);
const PART_N = ['', 'Part one', 'Part two', 'Part three', 'Part four'];
const partOf = (k, t, was) => Math.max(was, /^felt the Source|^refused, and chose|^refused to forget|^chose to forget|^saw the Source turn everything|door of the Source|^saw the Source stop holding back|^was brought before the Source|^was caught by the Source|^rewrote the Source itself|Harrows|^found the Keymaker|given the key|^bargained|^fought the exile|^found the rogue|^unmade the rogue|^learned what the rogue|^learned that the truce with the Source|^found out what: the rogue|^was found by the rogue|^saw the Source come to them|^came out ahead|^was defeated by the defences|^chose to return|^worked with the Source|^reached past the Source|decided together/.test(t) ? 4 : /^could now reach/.test(t) ? 3 : k === 'wake' ? 2 : 1);

// ---------- the film: their world, then a chapter for each thing they did (each once), then their end
function build(O, opts) {
  opts = opts || {};
  const out = [], seen = new Set(), base = { u: O.u, g: O.at.g, s: O.at.s, p: O.at.p };
  out.push({ k: 'open', key: 'open', y: O.born, age: 0, title: 'Opening', url: V2.link('planet.html', { ...base, one: O.id, zoom: 2.8, when: 'day', dive: 1, show: 1 }), dur: 19, planet: 1,
    card: { k: 'The life of', t: O.name, s: `of the ${O.pname}, on ${O.wname}` }, text: `${O.wname}, ${V2.years(O.born)} after its universe began. A world of the ${O.pname}.` });
  let part = 0, n = 0, last = {};
  // (the Source taking in their code is how the film ends, not a chapter before it)
  const CODE = /^gave the Source their code|^had their code torn from them/, code = O.end && O.deeds.find(d => CODE.test(d.t));
  for (const d of O.deeds) {
    if (seen.has(d.t) || (code && CODE.test(d.t))) continue; seen.add(d.t);
    const k = actOf(d.t), age = Math.max(0, Math.floor(d.y - O.born)), p2 = partOf(k, d.t, part), how = howOf(d.t);
    // the same kind of thing again within a few years is told once (a long life has many fights), unless a new part begins
    // (a scene of its own repeats only if it is one of the quiet ones: the waves again, another flock; the doors,
    // the war and what they come to understand are each told, however close together; the book tells everything)
    const vs0 = vistaOf(d.t), rk = vs0 ? (REPEAT_V.has(vs0[1]) && !vs0[2] ? 'v:' + vs0[1] : null) : REPEAT.has(k) ? k : null;
    if (!opts.all && p2 === part && rk && last[rk] != null && d.y - last[rk] < 6) continue;
    if (rk) last[rk] = d.y;
    const q = { one: O.id, act: k, when: WHEN[k] || ['morning', 'day', 'afternoon'][n % 3], ey: Math.round(d.y), show: 1, cine: 1 }; if (how) q.how = how;
    const vs = vistaOf(d.t);
    if (vs) { const vq = { one: O.id, scene: vs[1], ey: Math.round(d.y), show: 1 }; if (vs[2]) vq.v = vs[2]; q.url = V2.link('vista.html', vq) }
    else if (k === 'glitch') q.v = glitchV(d.t);
    else if (k === 'hold' || k === 'free' || k === 'swarm' || k === 'rewritten') { const tn = (d.t.match(/still (.+?): every being|done to (.+?), and let|whole of (.+?) at once|an ordinary life, an? .+? in (.+?), remembering|among the taken of (.+?)(?: and |, and pulled)/) || []).slice(1).find(Boolean); if (tn) q.tname = tn }
    const c = { k, key: `${Math.round(d.y)}:${d.t.slice(0, 32)}`, y: d.y, age, title: k === 'born' ? `Born in ${O.town}` : /a warning that harmed no one/.test(d.t) ? 'A warning' : d.trial || d.chose ? (TRIAL_T[(d.trial || d.chose).split(':')[0]] || 'A choice') : /the Seer, /.test(d.t) ? 'The Seer' : /^met the Gardener/.test(d.t) ? 'The Gardener' : /the Designer, /.test(d.t) ? 'The Designer' : /^set out /.test(d.t) ? 'Setting out' : vs ? (VTITLE[`${vs[1]}/${vs[2]}`] || (vs[2] && vs[1] !== 'rules' ? 'The world slips' : VTITLE[vs[1]] || TITLE[k])) : k === 'fight' && how === 'three' ? TITLE.three : TITLE[k], text: age < 1 ? `${O.name} ${d.t}.` : `In their ${ord(age + 1)} year, ${O.name} ${d.t}.`, url: q.url || V2.link('town.html', q), dur: vs ? 20 : DUR[k] || 19, vista: !!vs };
    if (p2 > part) { part = p2; c.part = part; c.card = { k: PART_N[part], t: PARTS[part], s: '' } }
    out.push(c); n++;
  }
  if (O.end) {
    const k = actOf(O.end.t) === 'wonder' ? 'loss' : actOf(O.end.t), age = Math.max(0, Math.floor(O.end.y - O.born));
    const vs = code ? [null, 'insight', 'code'] : vistaOf(O.end.t);
    out.push({ k, key: 'end', y: O.end.y, age, title: 'The end', text: `In their ${ord(age + 1)} year, ${O.name} ${O.end.t}.${code ? ` The Source took in their code: everything they had come to understand, everything they had cared for, every choice.` : ''}`, url: vs ? V2.link('vista.html', Object.assign({ one: O.id, scene: vs[1], ey: Math.round(O.end.y), show: 1 }, vs[2] ? { v: vs[2] } : {})) : V2.link('town.html', { one: O.id, act: k, when: 'dusk', ey: Math.round(O.end.y), show: 1, cine: 1 }), dur: 22, end: 1 });
  }
  return out;
}

root.Film = { ORD, ord, ACT, actOf, VISTA, vistaOf, VTITLE, glitchV, howOf, TITLE, WHEN, DUR, PARTS, REPEAT, PART_N, partOf, build,
  // where a chapter is acted out: { page: 'town' | 'vista' | 'planet', q }
  sceneOf: c => {
    const u = new URL(c.url, 'http://x/'), q = {}; for (const [k, v] of u.searchParams) q[k] = v;
    return { page: u.pathname.split('/').pop().replace('.html', ''), q };
  } };
})(typeof window !== 'undefined' ? window : globalThis);
