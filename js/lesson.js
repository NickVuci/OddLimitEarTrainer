// The lesson plan: the stages of the path, the parts of a lesson, and the phrases and chords each ratio is met in. Pure.
import { oddLimitRatios, ratio, ratioName, gcd, chordRatio } from './xen.js';

export const LIMITS = [3, 5, 7, 9, 11, 13, 15];
export const ALL = [...oddLimitRatios(15), ratio(2, 1)].map(i => ({ ...i, name: ratioName(i.n, i.d) }));
const RATIO = new Map(ALL.map(i => [i.key, i]));
/** A ratio's facts by its name. Ratios from outside the path (a 17/16 met in Practice) are worked out when asked for. */
export function info(k) { let r = RATIO.get(k); if (!r) { const [n, d] = k.split('/').map(Number); r = { ...ratio(n, d), name: ratioName(n, d) }; RATIO.set(k, r); } return r; }
export const centsOf = k => info(k).cents;

/** Each limit's new ratios, simplest first, then the whole limit. */
export const STAGES = LIMITS.flatMap(L => {
  const own = ALL.filter(i => i.ol === L).sort((a, b) => a.n * a.d - b.n * b.d || a.cents - b.cents);
  return [...own.map((iv, j) => ({ type: 'r', L, key: iv.key, j, of: own.length })), { type: 'l', L, key: `L${L}` }];
});
export const limitPool = L => ALL.filter(i => i.ol <= L && i.ol > 1).map(i => i.key);
/** Ratios whose stages come before stage s. */
export const covered = s => STAGES.slice(0, s).filter(x => x.type === 'r').map(x => x.key);
const bySize = (a, b) => centsOf(a) - centsOf(b);
export const nearestTo = (x, keys) => [...keys].sort((a, b) => Math.abs(centsOf(a) - centsOf(x)) - Math.abs(centsOf(b) - centsOf(x)));
/** What a ratio is told apart from in its own lesson, nearest first: everything before it, and the octave. */
export const rivals = s => nearestTo(STAGES[s].key, ['2/1', ...covered(s)]);

/* ---- parts: one for each side of a ratio's hexagon, clockwise from the top ---- */
export const PARTS = { hear: 'Hear', tune: 'Tune', sing: 'Sing', name: 'Name', melody: 'Melody', chord: 'Chord' };
export const partsOf = st => st.type === 'r' ? Object.keys(PARTS) : ['tune', 'sing', 'name', 'melody', 'chord'];
/** Clean rounds a part takes. Naming keeps its own count, per interval. */
export function need(st, part) {
  if (part === 'chord') return st.type === 'l' ? 5 : Math.min(4, 2 * chordsWith(st.key, knownAt(STAGES.indexOf(st))).length);
  return { hear: 2, tune: st.type === 'l' ? 4 : 3, sing: st.type === 'l' ? 4 : 5, melody: 4 }[part];
}
/** Everything that can be used at stage s: its own ratio, all before it, and the octave. */
export const knownAt = s => STAGES[s].type === 'l' ? [...limitPool(STAGES[s].L), '2/1'].sort(bySize) : [STAGES[s].key, '2/1', ...covered(s)].sort(bySize);

/** On the first stage there is nothing to pick the fifth out from, so the fourth stands in as a wrong answer. */
export const decoys = st => st.type === 'r' && st.key === '3/2' ? ['4/3'] : [];

/* ---- naming: against the nearest, the two nearest, then a mixed review with the root moving ---- */
export const NAME_STEPS = [{ need: 5 }, { need: 5, row: true }, { need: 2, row: true, moves: true }];
export const REVIEW_N = 7, REVIEW_NEAR = 4;
export const nameSteps = s => rivals(s).length < 2 ? [0, 2] : [0, 1, 2];   // the second step needs a second rival
/** The rivals of a mixed review: the nearest, then the ones missed most, then a random few. */
export function drawReview(x, others, missed = () => 0, rng = Math.random) {
  const r = nearestTo(x, others); if (r.length <= REVIEW_N) return r;
  const rest = r.slice(REVIEW_NEAR).map(k => ({ k, m: missed(k), x: rng() })).sort((a, b) => b.m - a.m || a.x - b.x).map(o => o.k);
  return [...r.slice(0, REVIEW_NEAR), ...rest.slice(0, REVIEW_N - REVIEW_NEAR)];
}

/* ---- the ratio inside music ---- */
/** The ratio from one note up to a higher one. */
export function between(a, b) { const A = info(a), B = info(b), n = B.n * A.d, d = B.d * A.n, g = gcd(n, d); return `${n / g}/${d / g}`; }
export const wholeChord = (keys, max = 999) => chordRatio(keys.map(k => info(k)), max);
const top = c => +c.whole.split(':').at(-1);

/**
 * Three-note chords on the root that hold the ratio x between two of their notes, simplest first.
 * Every interval inside is a known one; where no such chord exists yet, one gap may be new.
 */
export function chordsWith(x, known, most = 5) {
  const K = new Set(known), full = [], open = [], notes = [...known].sort(bySize);
  notes.forEach((a, i) => notes.slice(i + 1).forEach(b => {
    const g = between(a, b), whole = wholeChord([a, b]); if (![a, b, g].includes(x) || !whole) return;
    (K.has(g) ? full : open).push({ notes: [a, b], whole });
  }));
  return (full.length ? full : open.filter(c => c.notes.includes(x))).sort((p, q) => top(p) - top(q)).slice(0, most);
}

/** Where x sits among the root and `keys`: the positions of the two notes it spans, 0 being the root. inOrder looks only at neighbours in time. */
export function placeOf(x, keys, inOrder = false) {
  const all = ['1/1', ...keys], c = k => k === '1/1' ? 0 : centsOf(k), size = (a, b) => { const [lo, hi] = c(a) < c(b) ? [a, b] : [b, a]; return lo === '1/1' ? hi : between(lo, hi); }, hits = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if ((!inOrder || j === i + 1) && all[i] !== all[j] && size(all[i], all[j]) === x) hits.push([i, j]);
  return hits.find(([i]) => i > 0) ?? hits[0] ?? null;   // between two upper notes is the more telling place
}
const READABLE = 45;
/**
 * A chord by its numbers, kept easy to read: whole numbers where they are small, and a note that would double them written as its
 * ratio above the root, in its place: 4:5:6, 10:12:15, 4:5:7:15/8. Notes come in order of size.
 */
export function chordName(keys) {
  const whole = list => list.length ? wholeChord(list, 1e9) : '1', high = w => +w.split(':').at(-1), all = whole(keys);
  let best = keys;
  while (best.length > 1 && (high(whole(best)) > READABLE || (best === keys && keys.length > 2))) {
    // the highest note goes first, as in 6:7:9:7/4, so long as that makes the rest at least twice as simple
    const fewer = best.map((_, i) => best.filter((_, j) => j !== i)).reverse(), pick = fewer.find(c => high(whole(c)) <= high(all) / 2);
    if (pick) best = pick; else if (high(whole(best)) > READABLE) best = fewer.reduce((a, c) => high(whole(c)) < high(whole(a)) ? c : a); else break;
  }
  const nums = whole(best).split(':'); return [nums[0], ...keys.map(k => best.includes(k) ? nums[1 + best.indexOf(k)] : k)].join(':');
}

const pickOf = (list, rng) => list[Math.floor(rng() * list.length)];
/**
 * A phrase after the root: `size` notes in which x is heard. `way` asks for x from the root ('root') or between two upper notes ('gap').
 * No note repeats itself, and leaps inside are known intervals where the choice allows.
 */
export function phraseWith(x, known, size, way = 'root', rng = Math.random) {
  const K = new Set(known), notes = known.filter(k => k !== '1/1'), leap = (a, b) => bySize(a, b) < 0 ? between(a, b) : between(b, a);
  const next = from => { const c = notes.filter(k => k !== from); const kn = c.filter(k => K.has(leap(from, k))); return pickOf(kn.length ? kn : c, rng); };
  const gaps = notes.flatMap(a => notes.filter(b => bySize(a, b) < 0 && between(a, b) === x).map(b => [a, b]));
  let seq;
  if (way === 'gap' && gaps.length) {
    // simple pairs come up more: 5/4 to 3/2 before 14/11 to 20/13
    gaps.sort((p, q) => info(p[0]).n * info(p[1]).n - info(q[0]).n * info(q[1]).n);
    const g = pickOf(gaps.slice(0, 4), rng); seq = rng() < .5 ? [...g] : [g[1], g[0]];
  } else seq = [x];
  while (seq.length < size) { if (seq.length > 1 && rng() < .4) { const f = next(seq[0]); seq.unshift(f); } else seq.push(next(seq.at(-1))); }
  return seq;
}

/** A whole limit's chords, by their notes above the root: over (4:5:6:7) and under (its mirror). */
export function limitChord(L, under = false) {
  return ALL.filter(i => i.key !== '2/1' && (under ? isPow2(i.n) && i.d <= L : isPow2(i.d) && i.n <= L)).map(i => i.key);
}
function isPow2(n) { return (n & (n - 1)) === 0; }
/** Four rounds for a full-limit stage: over, under, over, under, each with up to three notes above the root and the newest number first. */
export function limitRounds(L, rng = Math.random) {
  if (L === 3) return [['3/2', '2/1'], ['4/3', '2/1'], ['3/2', '2/1'], ['4/3', '2/1']];
  if (L === 5) return [['5/4', '3/2'], ['6/5', '3/2'], ['6/5', '8/5'], ['5/4', '5/3']];
  return [0, 1, 0, 1].map(u => {
    const all = limitChord(L, !!u), own = all.find(k => info(k).ol === L), rest = all.filter(k => k !== own), out = [own];
    while (out.length < 3) out.push(...rest.splice(Math.floor(rng() * rest.length), 1));
    return out.sort(bySize);
  });
}
/** The whole chord, stacked as its numbers: 4:5:6:7:9:11, as sizes above the lowest note. */
export function limitStack(L) { const n = L === 3 ? [2, 3, 4] : [4, 5, 6, 7, 9, 11, 13, 15].filter(x => x < 7 || x <= L).filter(x => L > 5 || x <= 6); return { whole: n.join(':'), cents: n.slice(1).map(x => 1200 * Math.log2(x / n[0])) }; }

/** Answer tiles: the notes needed, what they're mixed up with, their neighbours, then others, up to `cap`. In order of size. */
export function tilesAround(needed, known, { cap = 8, mixed = () => 0, rng = Math.random } = {}) {
  const pool = known.filter(k => k !== '1/1'); if (pool.length <= cap) return [...pool].sort(bySize);
  const out = new Set(needed), add = list => list.forEach(k => { if (out.size < cap) out.add(k); });
  needed.forEach(t => add(pool.filter(k => !out.has(k) && mixed(t, k)).sort((a, b) => mixed(t, b) - mixed(t, a)).slice(0, 1)));
  needed.forEach(t => add(nearestTo(t, pool.filter(k => !out.has(k))).slice(0, 1)));
  add(pool.map(k => [rng(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  return [...out].sort(bySize);
}

/* ---- where someone is on the path ---- */
/**
 * { v: 2, done, cur, sides: { '6/5': ['hear', 'tune'] }, sp: { [stage]: work in hand } }
 * Work in hand: { part, n: { tune: 2 }, name: { step, run, set }, skip: ['sing'], tol }.
 * Before lessons had six parts a stage was only listening and naming, so those are the sides a mastered stage has.
 */
export function readPath(o, { unlocked = false } = {}) {
  const P = { v: 2, done: 0, cur: 0, sides: {}, sp: {} };
  if (!o || typeof o !== 'object' || typeof o.done !== 'number') return P;
  P.done = Math.max(0, Math.min(STAGES.length, o.done | 0)); P.cur = Math.max(0, Math.min(P.done, STAGES.length - 1, o.cur | 0));
  if (o.v === 2) {
    STAGES.forEach(st => { const s = o.sides?.[st.key]; if (Array.isArray(s)) P.sides[st.key] = partsOf(st).filter(p => s.includes(p)); });
    Object.entries(o.sp ?? {}).forEach(([s, d]) => { if (STAGES[s] && d && typeof d === 'object') P.sp[s] = { ...d, n: d.n && typeof d.n === 'object' ? d.n : {} }; });
    return P;
  }
  if (o.hiDone > P.done) P.done = Math.min(STAGES.length, o.hiDone | 0);
  if (unlocked) return P;   // a path opened from Options says nothing about what was learned
  STAGES.forEach((st, s) => { if (s < P.done) P.sides[st.key] = st.type === 'r' ? ['hear', 'name'] : ['name']; });
  const d = o.sp?.[P.done], st = STAGES[P.done];
  if (d && st) {
    if (st.type === 'l') { if (d.v) P.sides[st.key] = ['name']; else if (d.run) P.sp[P.done] = { n: {}, name: { step: 0, run: d.run } }; }
    else if (d.ph > 0) {
      P.sides[st.key] = d.v || d.ph === 5 || d.ph === 4 ? ['hear', 'name'] : ['hear'];   // the second pass is gone, so reaching it was finishing
      if (!d.v && d.ph <= 3) P.sp[P.done] = { n: {}, name: { step: nameSteps(P.done).includes(d.ph - 1) ? d.ph - 1 : 2, run: d.run ?? {}, ...(Array.isArray(d.set) ? { set: d.set } : {}) } };
    }
  }
  return P;
}
export const sidesOf = (P, st) => P.sides[st.key] ?? [];
/** The part to do now: the first without a gold side, leaving out what was skipped. Null when the lesson is done. */
export function partNow(P, s, leaveOut = []) {
  const st = STAGES[s], has = sidesOf(P, st), skip = [...(P.sp[s]?.skip ?? []), ...leaveOut];
  return partsOf(st).find(p => !has.includes(p) && !skip.includes(p)) ?? null;
}

/** Which part a ratio comes back in: a side that is still open, else the one reviewed longest ago. Only the parts allowed. */
export function reviewPart(sides, seen = {}, allowed = ['tune', 'sing', 'name', 'melody', 'chord'], rng = Math.random) {
  const open = allowed.filter(p => !sides.includes(p)), from = open.length ? open : allowed;
  return from.map(p => ({ p, t: seen[p] ?? 0, x: rng() })).sort((a, b) => a.t - b.t || a.x - b.x)[0].p;
}
