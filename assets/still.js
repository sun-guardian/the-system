/* The System: still frames of a scene, for the book.
   Created by Ryan Yorke.

   A scene (town.html, vista.html) loaded with ?still=1 runs on a clock that the page around it turns by hand,
   instead of the real one: time passes only when the book asks, as fast as the scene can be stepped, and the
   scene is drawn only at the moments the book wants a panel of. Without ?still=1 this does nothing. */
(function () {
  if (!/[?&]still=1(&|$)/.test(location.search)) return;
  let vt = 1000;
  const waiting = [];
  performance.now = () => vt;
  window.requestAnimationFrame = cb => { waiting.push(cb); return waiting.length };
  window.cancelAnimationFrame = () => {};
  const run = draw => { const list = waiting.splice(0); window.__skipDraw = !draw; for (const f of list) f(vt); window.__skipDraw = false };
  window.__still = {
    on: true,
    get t() { return vt },
    // let ms pass, a frame at a time, drawing nothing
    pass(ms, step) { const end = vt + Math.max(0, ms); step = step || 1000 / 30; while (vt < end - 1e-6) { vt = Math.min(end, vt + step); run(false) } },
    // draw the scene as it is now
    draw() { run(true) },
    frames: () => waiting.length
  };
})();
