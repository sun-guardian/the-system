# The System, reimagined (work in progress)

*Authored by Ryan Yorke*

This folder is the next version of The System, built on the `reimagine` branch. Nothing here touches the living multiverse on `main`. The full design is in [`DESIGN.md`](../DESIGN.md).

**Stage 1, the cosmos**, is here:

- `engine/cosmos.js`: the big bang and the cosmic web, galaxies that form, live, collide and merge, generations of stars, black holes, star systems with planets, moons, rings, belts and comets, and matter recycling between stars, galaxies and the space between them. The clock runs fastest while the cosmos forms.
- `index.html`: the multiverse as threads through time.
- `universe.html`, `galaxy.html`, `system.html`: 3D views of a universe, a galaxy and a star system.
- `assets/gl.js`: a small WebGL kit, with no outside libraries.

**Stage 2, planets**, is here:

- `engine/cosmos.js` also keeps each world's climate as time passes: the star's light (which brightens as the star ages), ice that reflects that light away, air that holds heat in, and rain and rock that slowly pull the air toward a mild climate. Worlds freeze over and thaw, have ice ages and volcanic eras, become locked facing their star, lose their air if they are small, and boil if their star grows too bright. Each world keeps its story and a short history of its warmth and ice.
- `engine/planet.js`: each world's geography, built the same way every time from the world itself: drifting plates that raise mountains, trenches and rifts where they meet, seas that fill the lowest ground until they hold the world's water, rivers and lakes, and ice wherever it is cold enough. The ice on the map matches the ice the climate counts.
- `planet.html`: a world as a globe you can turn, with day and night, seasons, clouds, moons and rings, plus a flat map and its climate history. Reached from a star system with "Visit". Zoom in and the part of the world in view is drawn again, finer: the terrain is sampled more closely and rougher ground is added at each smaller scale, with rivers, lakes, coasts and snowlines redrawn to match. It is built a slice at a time so the page keeps moving, and fades into the globe at its edges so there is no seam. Mountains are drawn twice as tall as they are (at most 0.4% of the radius), and time slows as you come close.
- `assets/planet-view.js`: turns a world's geography into the globe, the map and those close looks.
- In a star system, choosing a planet (on the screen or from the list) brings the camera to it and keeps it in view as it orbits, until you move the view yourself.

**Stage 3, life** (in progress):

- `engine/life.js`: life starts on its own where there is liquid water, the right elements and energy, and builds up in stages: simple cells, cells that live on starlight, oxygen in the air, complex cells, many-celled life, life on land, and minds. Species have body plans (size, limbs, covering, senses, what they eat, where they live) and live by region: the continents, island groups and seas of the world's own geography. They share each region's food along food chains, split (often when drifting continents part them) and die out, by competition or in impacts, freezes, boiling seas, supernova blasts and dying stars. Early life warms its world; oxygen cools it. A brain grows only where a way of life rewards thinking, and the first minds slow the clock to normal. Life plugs into the cosmos engine and steps each world after its climate.
- On the planet page: plants coloured by their star's light, a Life tab with the world's story of life, its tree of life, who eats whom, and every living kind described in plain words. Star systems, galaxies, the universe and the multiverse show where life lives.
- `engine/minds.js`: what minds do once they arise. They are followed as peoples, each with its own values (how cooperative, traditional, curious, devout, warlike and caring it is), what it knows, its towns, its faith and its leader. Knowledge comes step by step, from speech and tools through farming, writing, metal and science to engines, spaceflight and ships to the stars, faster where there are more minds to share it. Peoples grow, crowd their land, split, cross the sea, trade, make friends and enemies, fight and conquer, suffer famine and plague, found faiths, build schools, hospitals, temples and assemblies, warm their world with their engines and may turn to cleaner power, and settle other worlds. The notable few (leaders, prophets, inventors, explorers, healers, warriors and traders) have names and life stories, and minds of their own: values they were raised with, which their lives change, and a way of choosing that learns from how their choices turned out. Several thinking kinds can share a world.
- On the planet page: towns on the globe, as dots in their people's colour by day and lights at night; a Peoples tab (their story, every people, faiths, what they learned and when, wars, peoples now gone) and a Lives tab (the notable lives, each with its values, what its mind leans to, and its story). Years there are counted from when minds arose. Star systems show minds and the settlements they make on other worlds.

To test the engine: `node v2/tests/cosmos.test.js`. To test geography: `node v2/tests/planet.test.js`. To test life: `node v2/tests/life.test.js`. To test minds: `node v2/tests/minds.test.js`.
To build a preview with snapshots at several ages: `node v2/scripts/preview.mjs v2/data`, then serve the `v2` folder.
