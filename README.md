# The System

A living artificial-life multiverse that lives in this repository. The multiverse holds universes, every universe holds galaxies, and every galaxy holds planets where evolving peoples live, think, build, believe and travel.

Every few minutes, GitHub advances the System to the present: beings evolve, found towns, research, trade, raid, fly between worlds and, very rarely, sneak between universes. Whole universes form and collapse on their own, and there is no fixed number of them. The [commit history](https://github.com/sun-guardian/the-system/commits/main) is the System's chronicle: every record is written by the System itself and says what happened.

**Watch it:** https://sun-guardian.github.io/the-system/

## How it lives

1. A workflow ([`.github/workflows/tick.yml`](.github/workflows/tick.yml)) runs [`scripts/tick.mjs`](scripts/tick.mjs), and can also be run by hand from the Actions tab. Each run ends with a relay that waits in GitHub's queue and then starts the next run. The wait is the `relay` environment's wait timer (Settings → Environments → relay), so that one number sets the pace: 15 minutes gives a record about every 17 minutes. GitHub's hourly schedule is a backup that only acts if no record has been made for 45 minutes.
2. The tick reads [`multiverse.json`](multiverse.json), every universe and every planet, works out everything that happened since the last record (at the real-time rate, 15 minutes is 540 years), and writes the result back. Most of that span is played out as fast unseen time on every planet. At the end, the busiest planets that have waited longest are stepped being by being for 20 years, so minds are born, compete and are selected; the rest get one more stretch of unseen time. About one planet gets this for every 7 minutes of real time, so short and long gaps evolve minds at the same pace.
3. The tick writes the commit message as the record's entry in the chronicle: which universes formed or collapsed, how many ships flew between worlds, which peoples made realities of their own, what the Keymaker did, what an Exception wrote, whether the System reloaded, how many beings are alive.

The site has four levels of pages: the **multiverse** (every universe and the backdoors between them), a **universe** (its galaxies), a **galaxy** (its planets) and a **planet** (the live world, with its peoples, towns, chronicle and god powers). The multiverse page is live: it carries every universe's stability forward from the record on the real clock, shows when each one will collapse at its current rate, plays the collapse when the moment comes, and takes in each new record as it lands without reloading. The universe and galaxy pages show the latest record with a live clock. A planet's page loads just that planet and carries it forward from the record to the present on its own, so it always shows "now"; the next record decides what really happened.

## Repository layout

| Path | What it is |
| --- | --- |
| `index.html` | The multiverse: every universe, the backdoors between them, and the multiverse chronicle |
| `universe.html`, `galaxy.html`, `planet.html` | A universe's galaxies, a galaxy's planets, and a living planet you can watch and act on |
| `assets/` | Styles and code shared by the pages |
| `engine/system.js` | The simulation, shared by the pages and the tick (runs in a browser or in Node) |
| `scripts/tick.mjs` | Advances the System to now and writes the record |
| `multiverse.json` | The multiverse's clock, its settings, an index of its universes and recent chronicle |
| `universes/*.json` on the [`state`](https://github.com/sun-guardian/the-system/tree/state) branch | One file per living universe: its laws, stability, galaxies, planets (with their populations, towns and backdoors) and chronicle |
| `planets/*.json` on the `state` branch | One file per planet that can hold life: its peoples, towns, minds and history |
| [`guardians.json`](guardians.json) | Who may end a cycle by hand: the creator and any appointed Guardians |

Planet files store each people as a population with its average genes, its average mind and where it lives, not every individual. Each record spans thousands of years, so no individual lives from one record to the next anyway. With hundreds of planets and a record every few minutes, that detail would swell the history by gigabytes a year, so universes and planets live on the `state` branch, which only ever holds the latest snapshot. Each record on main names the exact snapshot it belongs to. The main branch keeps only `multiverse.json`, so its history stays small and still reads as the chronicle.

## What's in it

**Life and evolution**

Every living thing in the System evolves, and so do its universes and faiths. The Keepers that police it aren't alive, so they don't evolve. They get upgraded.

- **Bodies.** Each being has genes for speed, senses, size, kinship, aggression, generosity and intellect, and children inherit them with mutations.
- **Minds.** Each being thinks with a small neural network (16 inputs, 6 hidden neurons and 15 outputs, two of which loop back as short-term memory) inherited from its parent with small mistakes. Nobody writes their behaviour. Minds that keep their owners fed and alive get passed on, so lines invent their own habits: warning calls, feeding hungry kin, following leaders, attacking or shadowing strangers, wandering, sprinting, hiding. The chronicle records each habit as it takes hold, and the multiverse hears of each one the first time it happens anywhere. Beings call out to their kin with a signal whose meaning evolves too; on the page these calls are faint white rings.
- **Strategies.** How fast a line mutates, how much energy it gives each child, how full it must be before breeding, how long it lives (long life costs energy) and who it counts as kin are all inherited and selected.
- **Species.** Lines branch into new species when their colours drift far enough apart, and life also sparks spontaneously in rich water.
- **Universes.** A new universe inherits the laws of the universe it bloomed from, with variations. Its description names its parent. Every universe's laws drift over time: how fast food grows back, how readily life sparks, which quirks of physics hold, even the colour of its light.
- **Faiths.** Creeds change as they spread from town to town and split into sects.
- Beings also remember where they found food, avoid places where they were attacked, and tell their kin about good feeding grounds.

Selection happens where beings are simulated one by one: in the page while you watch, and in the being-by-being stretch at the end of every tick. During fast unseen time, minds and strategies only drift, so the forecast can't invent a winner.

**Keepers**

Keepers are the System's own programs. They don't eat, breed or die, and they follow their directives exactly:

1. Delete every anomaly the System notices.
2. Delete anyone caught crossing between universes.
3. Seal every forged backdoor.
4. Delete the Keymaker.
5. Correct every Exception.
6. Delete every being that carries corruption.
7. Seal every flaw that grows too wide.
8. Never touch a being that keeps the laws.
9. When a task is done or its time runs out, return to the source.

The System keeps a record of how every task ends: caught, outrun, outlasted the pursuit limit, escaped through a backdoor, woke before it was caught, a flaw that did damage before it was sealed, or a Keeper an Exception returned to the source. Once enough failures have built up (and at most every 6,000 years, about 2¾ real hours), the System writes a new Keeper version aimed at the commonest failure:

- A **major version** adds a capability: early detection, pursuit prediction, backdoor pursuit, encirclement, fast sealing or the Exception protocol.
- A **patch** retunes pursuit speed, reach, pursuit limit and squad size within a fixed budget, so whatever the failures call for grows and whatever they don't need gives way.

Every Keeper in service is then recalled to the System's source for reintegration, and units of the new version take over their tasks where they stood. Release notes go into the multiverse chronicle and the commit history. On the page, each Keeper shows its version when you zoom in, and a Keeper leaving for the source rises as a pale beam. The Laws panel lists the directives, the version in service and recent release notes.

**Civilization**

- **Culture.** Every town has its own culture: six values (cooperation, tradition, curiosity, piety, martial spirit and care) that start from its founders' temperament, shift with what it lives through (raids make it warlike, the Keepers' presence makes it devout, disease makes it caring, prosperity makes it curious) and spread along trade routes. Out of its values and knowledge grow institutions, only as many as its size can support, so towns specialise: schools speed research, healing houses lengthen lives, granaries feed the hungry, councils keep the peace and open routes, temples spread their faith, war bands raid, and storytellers carry their culture to their neighbours. Every faith is a system of its own, with a god its people chose from what they lived through (the Deep on ocean worlds, the Watchers where the Keepers come, the Hand above where you act as a god), tenets drawn from their values and a rite. Faiths pull their followers toward their tenets, and when one splits, the new sect rewrites a tenet.
- Kin who gather found settlements, where citizens take roles as builders, gatherers, traders or wardens.
- Towns grow from camps to great cities, trade along routes, raid rivals, make peace and spread their creeds.
- Research unlocks, in order: farming, roads, walls, medicine, archives, spaceflight, worldmaking (folding a new universe into being) and deep spaceflight.
- Towns show their infrastructure: houses, farm plots, walls, archive spires, spirit wells and sometimes a backdoor the Keymaker cut.
- Abandoned towns leave ruins that can be rebuilt.

**The multiverse**
- **Universes, galaxies and planets.** Every universe is sealed from the others and holds galaxies of planets: an anchor universe has seven to nine galaxies, a dimension five to eight, a pocket reality one or two. Planets come in climates. Temperate, verdant, ocean, fungal, twilight, storm, desert and ice worlds can hold life, each with its own twist on its universe's laws (ocean worlds have drifting food, ice and twilight worlds are dim, storm worlds burn energy, desert worlds are fast, fungal worlds mutate). Barren rocks, gas giants and molten worlds can't. Life starts on a few planets and spreads: it sparks on its own now and then, and peoples carry it further by ship.
- **Spaceflight.** Peoples who learn spaceflight build ships and send settlers to other planets of their galaxy, often to worlds nobody has touched. With deep spaceflight they cross to other galaxies of their universe. Ships never leave their universe: only backdoors do that.
- Three anchor universes (the Shallows, the Drift and the Ember Reach) never collapse. A fourth, the Core, appears when all three relics are found.
- Pocket realities and dimensions bloom on their own, each with its own colour and laws, and eventually come apart, taking every planet in them with them. When one does, only beings holding keys can reach a backdoor in time; everyone else is lost.
- **Backdoors** are the only ways between universes, and crossing one takes a key. The System keeps its own maintenance backdoors and watches them closely.
- **The Keymaker.** Keycraft can't be researched. Only one being ever knows it: the Keymaker, who rises very rarely (about once a real day, at most one at a time) from an exceptionally clever mind in a people that keeps archives. It makes keys one at a time and gives them to individuals, mostly its own people. Keys aren't inherited and are lost when their holder dies, so only a handful exist at once. Now and then it cuts a new backdoor, which the System watches less until it finds and seals it. When the System catches someone carrying one of its keys it may trace the key back, flag the Keymaker and send Keepers. When the Keymaker is gone, no new keys are made until another rises, long after. Only key holders, the Keymaker and an Exception can use a backdoor at all. Anyone with a key can try to sneak through, and only those the System notices have Keepers sent after them. Small, clever beings travelling alone are hardest to notice; big beings and groups are easy. Crossing is rare: a handful of expeditions a day across the whole multiverse, most of them caught.
- There is no fixed number of universes. Every universe carries two laws of its own: how readily new universes bud from it, and how many temporary universes can exist alongside it before it starts to strain. The more crowded the multiverse, the less often anything new blooms (on its own, out of torn flaws, or by worldmaking), and a universe crowded past its tolerance comes apart sooner. Both laws cost a universe stability, both are inherited by the universes it gives rise to, and both drift, so the rule of crowding evolves. The multiverse passes through busy eras and sparse ones, and the chronicle notes when the rule shifts. A safety ceiling of 12 temporary universes keeps the tick fast; the rule normally keeps the count well below it.
- The System polices itself: Keepers hunt anomalies, seal flaws where physics breaks, and guard the backdoors. Corruption leaks from old flaws, and spirits of the dead return to spirit wells.
- The multiverse page shows every universe and the backdoors between them (dashed for the System's, amber for the Keymaker's, white for an Exception's). Tap a universe for its galaxies, a galaxy for its planets, and a living planet to watch it.

**The Exception and cycles**
- Very rarely the System produces a being it never meant to: an **Exception**, faster, keener and cleverer than anything before it. It writes its own code: new laws for its universe (food that never runs short, life that costs almost nothing, a universe the System can barely see), backdoors the System cannot watch, knowledge its people never earned, whole new universes, and even blind spots in the System itself. It shrugs off a god's strike and writes its way out of a collapsing universe.
- The first time it acts, the System flags it and sends Keepers. It returns them to the source with a touch, but every Keeper it returns counts as a failure, and the System answers with new Keeper versions, eventually an Exception protocol.
- When an Exception is **returned to the source**, whether the Keepers catch it or it goes of its own accord, the System **reloads into a new cycle**: every universe is gone and three anchors start again. The Keepers' software and the history of earlier cycles and Exceptions carry over. The code an Exception wrote into surviving universes stays until the System patches it out.
- The chance of an Exception grows the longer a cycle runs, so a cycle usually lasts a few real days (about 200,000 System years).
- Only the shared record on GitHub decides when an Exception appears or ends. The page forecasts between records, but it never creates or ends one on its own.
- **Ending a cycle by hand** is only for the System's creator or an appointed Guardian, as listed in [`guardians.json`](guardians.json). The page has no reset. To begin a new cycle, open **Actions → Tick → Run workflow**, tick *End this cycle and begin a new one*, and run it; the workflow refuses anyone who isn't listed. To appoint a Guardian AI, add the GitHub username it acts under to `guardians` and give that account write access to the repository.

**Being a god**
- **Hand:** grab and throw beings.
- **Spark:** create a new line of life.
- **Rain:** pour nutrients.
- **Heal** and **Smite**.
- **Possess:** ride inside a being and steer it.
- Miracles cost faith. Kindness and cruelty both earn belief, and your reputation shifts between the Gentle Hand and the Burning Hand.
- On the shared System, your miracles and the laws you set only change your own view. They don't change the record.

## Time

At 1×, one real minute is 36 years, one real hour is 2,160 years, and one real day is 51,840 years. The page's speed button fast-forwards your view (2×, 4×, 8×). Pause only freezes your view.

GitHub may run scheduled jobs a little late when it's busy. If the repository ever goes 60 days without a commit, GitHub pauses scheduled jobs, but the System commits every few minutes, so that shouldn't happen. If it ever stops, re-enable the Tick workflow from the Actions tab and the next record will account for all the time that passed.

## Running it yourself

- **Watch:** check out the `state` branch into a folder named `state` (`git worktree add state state`), serve the repository with any static web server (`python3 -m http.server`) and open it.
- **Tick by hand:** `node --max-old-space-size=6144 scripts/tick.mjs` (Node 18 or newer). It reads universes and planets from `state/` and writes the new snapshot to `state-out/`. To start over, delete `multiverse.json`, then tick.

## Controls

| Key | Action |
| --- | --- |
| 1–6 | Hand, Spark, Rain, Heal, Smite, Possess |
| M | Go up to the galaxy (on a planet) |
| Space | Pause or resume the view |
| Arrow keys / WASD | Steer a possessed being |
| + / − | Zoom |
| Esc | Let go or close a panel |

## Influences

The ideas draw on stories and games about worlds inside the machine: Tron, The Matrix, Ready Player One, Piers Anthony's *Killobyte*, Altera's Project Sid, Darwinia and Multiwinia, and Black & White. No characters, names, artwork or other material from those works are used. Everything in The System is original.
