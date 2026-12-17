# The System, reimagined (work in progress)

*Authored by Ryan Yorke*

This folder is the next version of The System, built on the `reimagine` branch. Nothing here touches the living multiverse on `main`. The full design is in [`DESIGN.md`](../DESIGN.md).

**Stage 1, the cosmos**, is here:

- `engine/cosmos.js`: the big bang and the cosmic web, galaxies that form, live, collide and merge, generations of stars, black holes, star systems with planets, moons, rings, belts and comets, and matter recycling between stars, galaxies and the space between them. The clock runs fastest while the cosmos forms.
- `index.html`: the multiverse as threads through time.
- `universe.html`, `galaxy.html`, `system.html`: 3D views of a universe, a galaxy and a star system.
- `assets/gl.js`: a small WebGL kit, with no outside libraries.

To test the engine: `node v2/tests/cosmos.test.js`.
To build a preview with snapshots at several ages: `node v2/scripts/preview.mjs v2/data`, then serve the `v2` folder.
