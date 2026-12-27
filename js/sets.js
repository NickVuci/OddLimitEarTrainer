// What you're training: one set of intervals above a root, shared by Practice, Sing and Tune.
// A spec is a small JSON object that can be stored; buildSet turns it into the set. Pure.
import { X, frac, gcd, cents, ratio, ratioName, oddLimitRatios, nearestJust, heardAs, signed, primeLimit } from './xen.js';

/* An item: { id, label, cents, just: {n,d}|null, prime, near, name, rank, period? }
   id is what progress is stored under: a ratio (7/4), steps of an equal division in lowest terms (7\12, 5\13<3/1>), or cents.
   So 7\12 and 14\24 share a record, and so do a MOS and the equal tuning it sits in. */

const height = (n, d) => Math.log2(n * d);

function justItem(n, d, label) {
  const r = ratio(n, d);
  return { id: r.key, label: label ?? r.key, cents: r.cents, just: { n, d }, prime: r.prime, near: null, name: ratioName(n, d), rank: r.ol * 100 + height(n, d) };
}
function temperedItem(id, label, c) {
  const h = heardAs(c);
  return { id, label, cents: c, just: null, prime: h.prime, near: nearestJust(c), name: h.name, rank: h.cost };
}
export function edItem(k, n, of = 2) {
  const c = X.evaluateIntervalValueCents(X.parseExactInterval(of === 2 ? `${k}\\${n}` : `(${of}/1)^(${k}/${n})`));
  const g = gcd(k, n), suffix = of === 2 ? '' : `<${of}/1>`;
  if (k === n) return { ...justItem(of, 1, `${k}\\${n}`), id: `${of}/1` };
  return temperedItem(`${k / g}\\${n / g}${suffix}`, `${k}\\${n}`, c);
}

const done = (set, items, period) => {
  items.sort((a, b) => a.cents - b.cents);
  const seen = new Set();
  set.items = items.filter(i => i.cents > 0.5 && !seen.has(i.id) && seen.add(i.id));
  set.items.forEach(i => { if (Math.abs(i.cents - period) < 0.01) i.period = true; });
  set.period = period;
  // the order intervals are brought in: simplest first, the period last
  set.order = [...set.items].sort((a, b) => (!!a.period - !!b.period) || a.rank - b.rank || a.cents - b.cents).map(i => i.id);
  set.byId = new Map(set.items.map(i => [i.id, i]));
  set.just = set.items.every(i => i.just);
  return set;
};

export const PRESETS = [
  { id: 'ptolemy', name: "Ptolemy's intense diatonic", notes: ['9/8', '5/4', '4/3', '3/2', '5/3', '15/8', '2/1'] },
  { id: 'minor', name: 'Just natural minor', notes: ['9/8', '6/5', '4/3', '3/2', '8/5', '9/5', '2/1'] },
  { id: 'over', name: 'Harmonics 8 to 16', notes: ['9/8', '5/4', '11/8', '3/2', '13/8', '7/4', '15/8', '2/1'] },
  { id: 'under', name: 'Subharmonics 16 to 8', notes: ['16/15', '8/7', '16/13', '4/3', '16/11', '8/5', '16/9', '2/1'] },
  { id: 'penta', name: '3-limit pentatonic', notes: ['9/8', '4/3', '3/2', '16/9', '2/1'] },
];

export const MOS_SIZES = [5, 6, 7, 8, 9];
export const HARDNESS = ['4:3', '3:2', '2:1', '3:1'];
export const mosPatterns = size => Array.from({ length: size - 1 }, (_, i) => [i + 1, size - 1 - i]);
/** The modes of a MOS, brightest first, as step words (LLLsLLs). */
export const mosModes = (L, s) => X.mosBrightness(X.createMosPattern(L, s)).map(m => ({ word: m.mode.degrees.map(d => d.outgoing).join(''), mode: m.mode }));

export const edName = (n, of) => of === 2 ? `${n}-EDO` : of === 3 ? `${n}-EDT` : `${n}-ED${of}/1`;

export function buildSet(spec, ctx = {}) {
  const k = spec.kind;
  if (k === 'edo') {
    const { n, of = 2 } = spec, set = { spec, id: `ed${n}:${of}`, title: edName(n, of) };
    return done(set, Array.from({ length: n }, (_, i) => edItem(i + 1, n, of)), cents(of));
  }
  if (k === 'mos') {
    const { L, s, hard = '2:1', mode = 0 } = spec, [u, v] = hard.split(':').map(Number), modes = mosModes(L, s), m = modes[Math.min(mode, modes.length - 1)];
    // L and s are u and v steps of an equal division of the octave, so every degree is exact
    const N = L * u + s * v; let at = 0;
    const items = [...m.word].map(ch => edItem(at += ch === 'L' ? u : v, N));
    return done({ spec, id: `mos${L}L${s}s:${hard}:${m.word}`, title: `${L}L ${s}s`, note: `${m.word}, in ${N}-EDO` }, items, 1200);
  }
  if (k === 'harm') {
    const items = []; for (let h = 3; h <= spec.upto; h += 2) { let d = 1; while (d * 2 < h) d *= 2; const it = justItem(h, d); it.name = `harmonic ${h}${it.name && h <= 15 ? `, ${it.name}` : ''}`; it.rank = h; items.push(it); }
    return done({ spec, id: `harm${spec.upto}`, title: `Harmonics to ${spec.upto}` }, items, 1200);
  }
  if (k === 'scale') {
    const src = PRESETS.find(p => p.id === spec.id) ?? (ctx.scales ?? []).find(p => p.id === spec.id);
    if (!src) return buildSet({ kind: 'just', limit: 7 });
    const items = src.notes.map(noteItem), last = items[items.length - 1];
    return done({ spec, id: `scale:${src.id}`, title: src.name }, items, last.cents);
  }
  if (k === 'list') return done({ spec, id: `list:${spec.name}`, title: spec.title, focus: spec.focus ?? null }, spec.ids.map(itemFromId), 1200);
  const { limit = 7, prime = 13 } = spec, tight = oddLimitRatios(limit).some(r => r.prime > prime);
  return done({ spec, id: `just${limit}:${tight ? prime : limit}`, title: `${limit}-odd-limit`, note: tight ? `primes to ${prime}` : '' },
    [...oddLimitRatios(limit, prime).map(r => justItem(r.n, r.d)), justItem(2, 1)], 1200);
}

/** One note of a scale: a ratio as text, or a size in cents. */
function noteItem(note) {
  if (typeof note === 'number') return temperedItem(`c${note.toFixed(2)}`, `${note.toFixed(1)}¢`, note);
  const [n, d] = note.split('/').map(Number), g = gcd(n, d);
  return justItem(n / g, d / g);
}
/** The item a progress record belongs to. */
export function itemFromId(id) {
  if (id.startsWith('c')) return noteItem(+id.slice(1));
  const ed = /^(\d+)\\(\d+)(?:<(\d+)\/1>)?$/.exec(id);
  return ed ? edItem(+ed[1], +ed[2], ed[3] ? +ed[3] : 2) : noteItem(id);
}

/** Tile and card text. Equal steps read: steps, cents, nearest ratio, name. */
export const under = item => `${item.cents.toFixed(1)}¢`;
export function describe(item) {
  const bits = [`${item.cents.toFixed(2)}¢`];
  if (item.near) bits.push(`≈ ${item.near.key} (${signed(item.near.dev)})`);
  if (item.name) bits.push(item.name);
  return bits.join(' · ');
}

/** What is on: the period starts off for odd limits (the octave is not one of their intervals). */
export const isOn = (set, item) => (set.spec.off ?? []).includes(item.id) ? false : item.period && (set.spec.kind === 'just') ? (set.spec.on ?? []).includes(item.id) : true;
export const activeIds = set => { const on = set.order.filter(id => isOn(set, set.byId.get(id))); return on.length >= 2 ? on : set.order.slice(0, 2); };

/**
 * A Scala .scl file. A pitch with a full stop is cents; anything else is a ratio or a whole number.
 * Text after the pitch is ignored, as the format says. Notes at or below 1/1 are dropped.
 */
export function parseScl(text, fallback = 'Scale') {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => !l.startsWith('!'));
  const name = (lines[0] ?? '').trim() || fallback, count = parseInt((lines[1] ?? '').trim(), 10);
  if (!Number.isInteger(count) || count < 1) throw new Error('This file has no note count, so it is not a Scala scale.');
  if (count > 400) throw new Error('This scale has more than 400 notes.');
  const rows = lines.slice(2).map(l => l.trim()).filter(Boolean).slice(0, count);
  if (rows.length < count) throw new Error(`The file says ${count} notes but lists ${rows.length}.`);
  const notes = rows.map((row, i) => {
    const t = row.split(/\s+/)[0];
    if (/^-?\d*\.\d*$/.test(t) && /\d/.test(t)) return +t;
    const m = /^(\d+)(?:\/(\d+))?$/.exec(t);
    if (!m || +m[1] === 0 || m[2] === '0') throw new Error(`Note ${i + 1} ("${t}") is not a ratio or a size in cents.`);
    const n = +m[1], d = m[2] ? +m[2] : 1;
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || primeLimit(n, d) > 31 || n * d > 1e9) return cents(n, d);   // too large to read as a ratio
    const f = frac(n, d); return `${f.num}/${f.den}`;
  });
  const up = notes.filter(x => (typeof x === 'number' ? x : cents(...x.split('/').map(Number))) > 0.5);
  if (up.length < 2) throw new Error('A set needs at least two intervals above 1/1.');
  return { name: name.slice(0, 60), notes: up };
}
