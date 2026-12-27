// Name: which ratio is it? The path decides what is asked and what counts; this plays rounds and marks answers.
import { $ } from '../ui.js';
import { info, centsOf } from '../lesson.js';
import { intervalNotes } from '../rounds.js';
import { drawTiles } from '../ring.js';

export const tileOf = k => ({ id: k, label: k, sub: `${centsOf(k).toFixed(1)}¢`, prime: info(k).prime });
export const mark = (box, right, wrong) => box.querySelectorAll('.choice').forEach(b => { b.classList.add('done'); if (right.includes(b.dataset.id)) b.classList.add('right'); else if (b.dataset.id === wrong) b.classList.add('wrong', 'shake'); });

/** job: { tiles(target), pick(last, inARow), root(), answered(key, ok, said) → { over }, step() } */
export function namePart({ sound, ui, variant, S }) {
  const box = $('choices'); let job, R = null, row = 0;
  const play = (k, mode = R.mode) => { const d = sound.play(intervalNotes(R.root, centsOf(k), mode), { tone: R.tone }); ui.playing(d); return d; };
  const idle = () => { R = null; drawTiles(box, job.tiles(null).map(tileOf), { idle: true }); bar(); };
  const bar = gold => ui.bar({ left: 'Root', main: !R ? 'Play' : R.done ? 'Next' : 'Replay', icon: true, gold, right: 'Hear both', rightOff: !R?.said });
  function next() {
    const key = job.pick(R?.key, row); row = R?.key === key ? row + 1 : 1;
    R = { key, root: job.root('name'), ...variant(), done: false, said: null }; ui.desc(job.says()); job.step();
    drawTiles(box, job.tiles(key).map(tileOf)); play(key); bar();
  }
  return {
    blocks: ['choices'], says: () => job.says(),
    open(j) { job = j; row = 0; idle(); job.step(); },
    main() { if (R && !R.done) play(R.key); else next(); },
    left() { sound.play([{ hz: R?.root ?? 220, at: 0, dur: 1.6 }], { tone: variant().tone }); },
    right() { if (R?.said) sound.play([...intervalNotes(R.root, centsOf(R.key), 'harm'), ...intervalNotes(R.root, centsOf(R.said), 'harm', { at: 2.1 })], { tone: R.tone }); },
    tap(k) {
      if (!R) { R = { key: k, root: 220, ...variant(), done: true, said: null }; play(k); R = null; return; }   // before the first round, tiles can be heard
      if (R.done) return play(k);
      const ok = k === R.key; R.done = true; R.said = ok ? null : k; mark(box, [R.key], ok ? null : k);
      if (S.sfx) sound.chime(ok ? 'ok' : 'miss'); job.answered(R.key, ok, k); bar(ok);
    },
    /** The big hexagon while a hidden ratio is being asked: play the question again. */
    hex() { if (R && !R.done) play(R.key); },
    get live() { return !!R && !R.done; },
    options() { if (!R) idle(); }, resize() { if (!R) idle(); },
    close() { R = null; },
    test: { get round() { return R; } },
  };
}
