// Two held notes, the upper one on a dial. Shared by the Tune room and the Tune part of a lesson.
const SCALE = 3;   // pixels per cent on the ruler

/** Where a round starts: off to one side of the target, with uneven travel so the ends say nothing about where it is. */
export function offTarget(cents, zone, rng = Math.random) {
  const off = Math.max(12, zone * 1.6) + rng() * Math.max(35, zone * 3.5);
  return { c: cents + (rng() < .5 ? -off : off), lo: cents - off - 40 - rng() * 180, hi: cents + off + 40 + rng() * 180 };
}

/** dial is the element to drag; fine holds the ±1¢ and ±0.1¢ buttons. T is { it: { cents, just }, root, c, lo, hi, z, locked }. */
export function createTuner({ sound, dial, fine, tone, onMove = () => {} }) {
  const ruler = dial.querySelector('.ruler'), mark = dial.querySelector('.dtarget');
  let T = null, held = null, wait = 0, drag = null;
  const hz = c => T.root * 2 ** (c / 1200), live = () => !!T && !T.locked;
  const api = {
    get T() { return T; }, hz, live,
    set(t) { api.stop(); T = t; api.draw(); },
    /** Both notes sound until stop(). */
    start() { if (held || !live()) return; held = [sound.hold(T.root, { tone: tone() }), sound.hold(hz(T.c), { tone: tone() })]; },
    stop() { clearTimeout(wait); held?.forEach(v => v.release()); held = null; },
    play(pair, more = []) { api.stop(); return sound.play([...pair.map(f => ({ hz: f, at: 0, dur: 1.7 })), ...more], { tone: tone() }); },
    /** The exact interval, then back to sliding. */
    target() { if (!T) return; const d = api.play([T.root, hz(T.it.cents)]); if (live()) wait = setTimeout(api.start, d * 1000 + 120); },
    /** Where it was left, then where it belongs. */
    compare() { api.play([T.root, hz(T.c)], [T.root, hz(T.it.cents)].map(f => ({ hz: f, at: 2, dur: 1.8 }))); },
    move(d) { if (!live()) return; api.start(); T.c = Math.max(T.lo, Math.min(T.hi, T.c + d)); held?.[1].retune(hz(T.c)); api.draw(); onMove(); },
    lock() { api.stop(); T.locked = true; api.draw(); return T.c - T.it.cents; },
    /** Beats a second against the exact ratio, positive when sharp; for a tempered target, the distance in Hz. */
    beat() { const j = T.it.just; return j ? j.d * hz(T.c) - j.n * T.root : hz(T.c) - hz(T.it.cents); },
    /** The ruler slides under a fixed mark. It has no numbers, so it can't be read; the target shows once the round is over. */
    draw() {
      ruler.style.backgroundPositionX = `calc(50% + ${(-(T?.c ?? 0) * SCALE).toFixed(2)}px)`; dial.classList.toggle('off', !live());
      if (mark) { mark.hidden = !T?.locked; if (T?.locked) { mark.style.left = `calc(50% + ${((T.it.cents - T.c) * SCALE).toFixed(1)}px)`; mark.style.setProperty('--z', `${T.z * SCALE}px`); } }
      fine.querySelectorAll('button').forEach(b => { b.disabled = !live(); });
      dial.setAttribute('aria-valuetext', T?.locked ? `${(T.c - T.it.cents).toFixed(1)} cents from the target` : 'Upper note');
    },
    /** Arrow keys: true when one was used. */
    key(e) { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) api.move(d * (e.shiftKey ? .1 : 1)); return !!d; },
  };
  // drag anywhere on it; slow drags move it less, for fine work
  dial.addEventListener('pointerdown', e => { if (!live()) return; drag = { x: e.clientX, t: e.timeStamp }; dial.setPointerCapture(e.pointerId); api.start(); });
  dial.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, v = Math.abs(dx) / Math.max(4, e.timeStamp - drag.t); drag = { x: e.clientX, t: e.timeStamp }; api.move(-dx * Math.min(1, .1 + v * .5)); });
  ['pointerup', 'pointercancel'].forEach(t => dial.addEventListener(t, () => { drag = null; }));
  dial.addEventListener('wheel', e => { e.preventDefault(); api.move(Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? .1 : .5)); }, { passive: false });
  fine.addEventListener('click', e => { const b = e.target.closest('button'); if (b) api.move(+b.dataset.n); });
  return api;
}
export const beatWords = (b, just = true) => { const a = Math.abs(b); return a < .1 ? 'Still' : `${b > 0 ? 'Sharp' : 'Flat'}, ${a < 10 ? a.toFixed(1) : Math.round(a)} ${just ? 'beats a second' : 'Hz off'}`; };
