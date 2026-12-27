// Melody and Chord: name the notes above the root in a phrase or a chord that holds the ratio.
import { $ } from '../ui.js';
import { centsOf, placeOf, chordName, tilesAround } from '../lesson.js';
import { intervalNotes, melodyNotes, chordNotes, judgeNote } from '../rounds.js';
import { drawTiles } from '../ring.js';
import { tileOf, mark } from './name.js';

/** kind is 'melody' or 'chord'. job.notes(round) gives the keys; job.x, where there is one, is pointed out afterwards. */
export function notesPart(kind, { sound, progress, ui, tone, variant, S }) {
  const chord = kind === 'chord', box = $('choices'); let job, R = null, slow = false, whole = false;
  const mixed = (a, b) => progress.pairCount(progress.pairKey(a, b, centsOf));
  const tiles = keys => tilesAround(keys, job.tiles, { cap: 8, mixed });
  const sounds = (keys = R.ids, s = slow) => (chord ? chordNotes : melodyNotes)(R.root, keys.map(centsOf), { slow: s });
  const send = notes => { const d = sound.play(notes, { tone: R?.tone ?? tone() }); ui.playing(d); return d; };
  const shown = () => { const f = chord ? [...R.found].sort((a, b) => centsOf(a) - centsOf(b)) : R.found; return R.ids.map((k, i) => R.done ? k : f[i] ?? null); };
  function cards() {
    const keys = R ? shown() : Array(job.size).fill(null), at = R?.done && job.x ? placeOf(job.x, R.ids, !chord) : null, all = R?.done ? ['1/1', ...R.ids] : [];
    const line = !R?.done ? '' : [chord ? `<b>${chordName(R.ids)}</b>` : '', at ? `<b>${job.x}</b> from ${all[at[0]]} to ${all[at[1]]}` : ''].filter(Boolean).join(' · ');
    ui.cards([{ label: 'Root', big: '1/1' }, ...keys.map((k, i) => ({ label: chord ? 'Note' : ['First', 'Second', 'Third', 'Fourth'][i], big: k ?? '?', off: !k, missed: R?.done && R.missed.has(k) }))], { size: keys.length + 1, brace: at, line });
  }
  function bar(gold) { ui.bar({ left: 'Root', main: !R ? 'Play' : R.done ? 'Next' : 'Replay', icon: true, gold, right: 'Slowly', rightOn: slow }); }
  function head() { ui.step(job.free ? 'Practice' : whole ? 'The whole chord' : `${job.size === 2 ? 'Two' : job.size === 3 ? 'Three' : 'Four'} notes`); }
  function next() {
    if (whole) return hearWhole();
    const ids = job.notes(); R = { ids, found: [], missed: new Set(), chord, root: job.root(kind), tone: variant().tone, done: false };
    drawTiles(box, tiles([...new Set(ids)]).map(tileOf)); cards(); head(); send(sounds()); bar();
  }
  const idle = () => { R = null; drawTiles(box, tiles(job.sample).map(tileOf), { idle: true }); cards(); head(); bar(); };
  // a limit ends on its whole chord, just to hear it
  function hearWhole() {
    const s = job.stack, root = 110; R = null; box.innerHTML = ''; ui.cards([{ label: 'All of it', big: s.whole, wide: true }], { size: 1, line: 'One by one from the lowest, then together' });
    const d = send(chordNotes(root, s.cents, { slow: true })); clearTimeout(hearWhole.t); hearWhole.t = setTimeout(() => { if (whole) { whole = false; job.round(true); bar(true); } }, Math.max(0, d - 1.4) * 1000); bar();
  }
  return {
    blocks: ['l-cards', 'choices'],
    says: () => job.x ? (chord ? `Name every note. <span class="m">${job.x}</span> is in each of these chords.` : `Name the notes in order. <span class="m">${job.x}</span> is one of the steps.`) : chord ? 'Name every note above the root.' : 'Name the notes after the root, in order.',
    open(j) { job = j; whole = !!j.stack && !j.free && j.n === j.of - 1; idle(); if (whole) { head(); box.innerHTML = ''; ui.cards([{ label: 'All of it', big: j.stack.whole, wide: true }], { size: 1, line: '' }); } },
    main() { if (R && !R.done) send(sounds()); else next(); },
    left() { sound.play([{ hz: R?.root ?? 196, at: 0, dur: 1.6 }], { tone: tone() }); },
    right() { slow = !slow; if (R) send(sounds()); bar(); },
    card(k) { if (k === 'line') { const at = R?.done && job.x && placeOf(job.x, R.ids, !chord); if (at) { const all = [0, ...R.ids.map(centsOf)], [a, b] = at.map(i => all[i]).sort((p, q) => p - q); send(intervalNotes(R.root * 2 ** (a / 1200), b - a, 'mel').concat(intervalNotes(R.root * 2 ** (a / 1200), b - a, 'harm', { at: 2 }))); } return; }
      if (R && k === 0) return this.left(); if (R?.done && R.ids[k - 1]) send(intervalNotes(R.root, centsOf(R.ids[k - 1]), 'mel')); },
    tap(k) {
      if (!R || R.done) { send(intervalNotes(R?.root ?? 196, centsOf(k), 'mel')); return; }
      const v = judgeNote(R, k, centsOf), tile = [...box.querySelectorAll('.choice')].find(b => b.dataset.id === k); if (!v) return;
      if (!(job.review && v.real === job.x)) progress.named(v.real, v.right);
      if (v.right) { R.found.push(k); if (chord) tile.classList.add('right'); }
      else { progress.mixUp(progress.pairKey(v.real, k, centsOf)); R.missed.add(v.real); tile.classList.add('wrong', 'shake'); if (!chord) { R.found.push(v.real); setTimeout(() => { if (!R?.done) tile.classList.remove('wrong', 'shake'); }, 500); } }
      if (R.found.length < R.ids.length) { if (!v.right && S.sfx) sound.chime('miss'); return cards(); }
      R.done = true; const ok = !R.missed.size; if (S.sfx) sound.chime(ok ? 'ok' : 'miss'); mark(box, R.ids, null); cards();
      job.round(ok, { id: job.x }); whole = !!job.stack && !job.free && job.n === job.of - 1; head(); bar(ok);
    },
    get live() { return !!R && !R.done; },
    resize() { if (!R && !whole) idle(); }, options() {},
    close() { clearTimeout(hearWhole.t); R = null; whole = false; },
    test: { get round() { return R; }, get whole() { return whole; } },
  };
}
