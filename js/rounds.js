// What a round sounds like and how an answer is judged, for Practice and for lessons.
const up = (root, c) => root * 2 ** (c / 1200);

/** One interval: together, rising ('mel') or falling ('down'). Over a drone only the upper note is played. */
export function intervalNotes(root, c, mode, { at = 0, drone = false } = {}) {
  const hi = up(root, c);
  if (drone) return [{ hz: hi, at, dur: 1.7 }];
  if (mode === 'mel') return [{ hz: root, at, dur: .85 }, { hz: hi, at: at + .9, dur: .95 }];
  if (mode === 'down') return [{ hz: hi, at, dur: .85 }, { hz: root, at: at + .9, dur: .95 }];
  return [{ hz: root, at, dur: 1.8 }, { hz: hi, at, dur: 1.8 }];
}
/** The root, then each note in turn. */
export function melodyNotes(root, cents, { slow = false, drone = false } = {}) {
  const gap = slow ? 1.2 : .7, all = drone ? cents : [0, ...cents];
  return all.map((c, i) => ({ hz: up(root, c), at: i * gap, dur: i === all.length - 1 ? gap + .4 : gap + .05 }));
}
/** All at once; slowly means one by one from the root up, then all at once. */
export function chordNotes(root, cents, { slow = false, drone = false } = {}) {
  const gain = Math.min(1, 1.9 / (cents.length + 1)), all = drone ? cents : [0, ...cents], at = slow ? all.length * .75 + .1 : 0;
  return [...(slow ? all.map((c, i) => ({ hz: up(root, c), at: i * .75, dur: .8 })) : []), ...all.map(c => ({ hz: up(root, c), at, dur: 2.6, gain }))];
}

export const nearest = (ids, id, centsOf) => ids.reduce((b, x) => Math.abs(centsOf(x) - centsOf(id)) < Math.abs(centsOf(b) - centsOf(id)) ? x : b);
/**
 * One tap in a round of several notes. R is { ids, found, chord }. Melodies go in order, chords in any order.
 * Returns null for a note already given, else { right, real }: real is the note the tap is held against.
 */
export function judgeNote(R, id, centsOf) {
  if (R.chord && R.found.includes(id)) return null;
  const want = R.chord ? R.ids.filter(x => !R.found.includes(x)) : [R.ids[R.found.length]], right = want.includes(id);
  return { right, real: right ? id : R.chord ? nearest(want, id, centsOf) : want[0] };
}
