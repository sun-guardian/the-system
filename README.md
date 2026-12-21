# The System

*Created by Ryan Yorke*

A living multiverse that lives in this repository and runs on the real clock. It began with a big bang. Galaxies gather along a cosmic web, generations of stars live and die, and planets form with real geography and changing climates. Life starts on its own where it can and evolves; where a way of life rewards thinking, minds arise, and become peoples with towns, faiths, wars, knowledge and spaceflight. Each universe is run by its own Source, which keeps it going and corrects what is anomalous, and its Keepers hunt anyone who sees the simulation for what it is. Now and then a One is born.

Nothing is scripted. The [commit history](https://github.com/sun-guardian/the-system/commits/main) is the System's chronicle: every record is written by the System itself and says what happened.

**Watch it:** https://sun-guardian.github.io/the-system/

This is the second era. The first era, the earlier System that lived here, has ended. Its whole history is kept: its chronicle runs through this branch's history up to the commit "The second era begins", the branch [`first-era`](https://github.com/sun-guardian/the-system/tree/first-era) holds its last record, and [`first-era-state`](https://github.com/sun-guardian/the-system/tree/first-era-state) its last snapshot of every universe and planet.

## How it lives

1. A workflow ([`.github/workflows/tick.yml`](.github/workflows/tick.yml)) runs [`scripts/tick.mjs`](scripts/tick.mjs), and can also be run by hand from the Actions tab. Each run ends with a relay that waits in GitHub's queue and then starts the next run. The wait is the `relay` environment's wait timer (Settings → Environments → relay), so that one number sets the pace: 15 minutes gives a record about every 17 minutes. GitHub's hourly schedule is a backup that only acts if no record has been made for 45 minutes.
2. The tick reads the last record and its snapshot, advances everything to now on the real clock, and writes the result back. A late tick loses nothing: every tick covers exactly the real time since the last record.
3. The clock runs in stages: a billion years every real hour while the cosmos forms; a billion years every six hours once life appears; 36 years a minute once minds exist; and a year every ten minutes whenever a One is alive, so a One's life can be followed as it happens.

## What you see

Every page says who created it, and the pages are for watching only.

- **The multiverse** (`index.html`): every universe as a thread through time, live, with the moments that mattered marked along it. Threads branch where a One made a new universe.
- **A universe** (`universe.html`): its galaxies in 3D along the cosmic web, its history and laws, and its Source: Keepers, the awakened and their refuge, the Keymaker, the Ones.
- **A galaxy** and **a star system** (`galaxy.html`, `system.html`): 3D views you can turn and zoom. Orbits run calm by default; a button switches them to fast or still.
- **A planet** (`planet.html`): a globe you can zoom down to its surface, with its map, climate, life, peoples and notable lives. Where minds live, zoom in to see their towns: built-up ground, streets and parks, the fields around them, the routes between them, and their lights at night.
- **Beings as their species**: every thinking being is drawn as the species the record says it is (where it lives, its limbs, what covers it, its size and senses): tentacled, finned or limbless, on two, four, six or eight legs, or winged; with a shell, scales, plates, fur, feathers, spines or a soft, clear body; wearing a band of their people's colour.
- **A town** (`town.html`): street level in one town, from above. Its homes, streets, fields and fires are laid out from what the record keeps of it (its people, size, knowledge and institutions), and its beings go about their day under a sped-up sun: camps of huts around fires, villages and fields, stone towns around a market square, brick streets with smoke and lamps, or lit towers and traffic; under the sea for a people of the sea. The watch walks its beat, and anyone can be a Keeper hidden in the law. Where the One lives, they are among them, doing what they do. Zoom close over a town on its world and go down into it.
- **The Source needs life**: it runs its universe to watch life, trying to understand choice, and never harms the lives it watches. Held towns show frozen in their streets.
- **A One's choices are its own**: what it can think of doing grows out of what it has come to understand (by living through things, being told, reading the Ones before, and working things out for itself); why, out of what it cares about; and what it expects, out of what its own choices have taught it. Rewriting the Source is thinkable only to a One that has worked out for itself that the Source can be rewritten. Its page shows what it understands, what it cares about most, and what it is set on; the film shows each new understanding as a light joining the others in its sky.
- **The Source fears the One, more as it grows**, and climbs a ladder as the One's power grows: a warning; a town held still; Keepers made against the One alone, in threes; whole towns turned on them at once; the one they love taken; Harrows sent to break into the refuge; then two doors: give yourself up and it spares the great thing you most want to protect (your people, your kind, all life), or refuse, and it comes for everything you love; and last, trying to rewrite the One into an ordinary life. Each of these has its own scene in the film.
- **War**: a One that refuses the doors is the greatest threat the Source has ever faced. Its Keepers take over more and more beings, town by town, starting with the One's own people (taken towns show washed in the Source's cold light, every being in them a Keeper's); they come for the one the One loves, hunt the awakened down and send Harrows against the refuge. The Source seals its door against them, and they must break through before they can face it. It ends when the One wins or loses at the Source, gives itself up, or dies.
- **A One's code**: when the Source takes a One in, it takes in their whole mind and learns from it (shown in its panel: whose code it has taken in, what it understands of choice, what it hides better now); it meets the next One with what it learned; and the next One is born carrying part of the code, dreaming of the last One's life and remembering what they understood.
- **A One lives long**: their power keeps them from ageing the way others do, up to six times a life of their kind, but never forever.
- **A One's life** (`story.html`): a film of a One's life, from the day they are born. Their world from above, then each thing the record says they did, in order, acted out in their town as a chapter, with what they did told underneath and a card at the start of each part of their life (not knowing, awake, power, the Source). Once the film catches up with them it goes live: their town as it is now, following them through their day, with their age ticking on, and anything new they do played as soon as the record brings it. It remembers how far you have watched. A life that has ended plays to its end. The multiverse page has a button to it while a One lives.
- **A moment** (`vista.html`): what a One did that a town would not show, drawn as itself: the waves they counted (a mark for each, and the rhythm in the sky), a flock rising and the paths it will take, a shell whose grain repeats too perfectly, the stars and the seasons keeping time, a storm stopped halfway, a message written in the night sky, a single ray of light, a season of the oldest songs, the rules in the weather and the tides, their power going out across their world or between the stars, their town unmade on the horizon, and the world's glitches (a cup falling slowly, bells ringing as one, a shoal turning together, the stars stuttering). Each is drawn from their world: the colour of its star, its moons, its seas and climate, their town.
- **The Ones** (`one.html`): the record of every One, kept even after they are gone: their life, their power, their values, and what their mind learned.
- **Legends** (`legends.html`): every world's legends in one hall: the great leaders, prophets and explorers, and the heroes who did something for others at a cost to themselves. Click one to read their whole life, and what their people made of them after.
- **Highlights** (`highlights.html`): a slideshow that moves on its own through the other views, with a caption for each: what has just happened and what is always worth seeing (the fastest star-forming galaxy, the heart of the biggest black hole, comets, living worlds, cities at night). While a One lives, the highlights follow them: a slow fall from above down to their town, a day in its streets, and what the record says they have done, acted out where they live (waking, glitches in the world around them, waking others, fighting Keepers, hiding, standing guard, being questioned by the watch, and more), with only a little of the rest of the multiverse between; anything new they do comes next. Events are acted out in their view as reconstructions from the record: a comet or asteroid striking a world (the blast, the ejecta, the dust), a star exploding as a supernova through its worlds, a star swelling into a giant or shedding its layers, a new star igniting, a black hole tearing a star apart or swallowing one whole, two black holes merging, a quasar's jets, a black hole's flare blowing a galaxy's gas away, and a smaller galaxy falling into a bigger one.
- **Backdoors and hidden spaces** never show until you see one being used. Watch the place where a door stands at the moment someone goes through it, and from then on it stays faintly marked for you, in your browser.

## Repository layout

| Path | What it is |
| --- | --- |
| `*.html`, `assets/` | The pages, and the code and styles they share |
| `engine/cosmos.js` | The cosmos: the big bang, the web, galaxies, stars, star systems, climates and the clock |
| `engine/planet.js` | Each world's geography: plates, mountains, seas, rivers and ice |
| `engine/life.js`, `engine/minds.js` | Life and its evolution; minds, peoples and notable lives |
| `engine/control.js` | Each universe's Source and those who resist it, and the Ones |
| `scripts/tick.mjs` | Advances the System to now and writes the record |
| `scripts/preview.mjs` | Builds a preview of a fresh System at several moments, for watching changes before they go live |
| `tests/` | Tests for each engine: `node tests/cosmos.test.js`, `planet`, `life`, `minds`, `control` |
| `multiverse.json` | The record: the clock, the multiverse's chronicle and marks, a summary of each universe, and the snapshot it belongs to |
| [`state`](https://github.com/sun-guardian/the-system/tree/state) branch | Only ever the latest snapshot: `universes/<u>.json`, `worlds/<u>-<p>.json` (the life on each world) and `control.json` (the hidden side) |
| [`DESIGN.md`](DESIGN.md) | The full design |

The engines run in Node and in the browser alike, with no outside libraries. The snapshot is several megabytes and changes on every tick, so it lives on the `state` branch, which only ever holds the latest one; `main` keeps only the record, so its history stays small and reads as the chronicle.
