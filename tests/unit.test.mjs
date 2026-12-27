import test from 'node:test';
import assert from 'node:assert/strict';
import { oddLimitRatios, octaveReduce, chordRatio, nearestJust, ratioName } from '../js/xen.js';
import { buildSet, activeIds, itemFromId, parseScl, mosModes, mosPatterns, describe, PRESETS } from '../js/sets.js';
import { createProgress, exportAll, importAll } from '../js/progress.js';
import { createTracker, withoutTone } from '../js/tracker.js';
import * as L from '../js/lesson.js';
import { judgeNote, melodyNotes, chordNotes, intervalNotes } from '../js/rounds.js';
import { offTarget } from '../js/tuner.js';

const near = (a, b, e = 0.001) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };

test('odd limits have the known number of intervals', () => {
  for (const [limit, count] of [[3, 2], [5, 6], [7, 12], [9, 18], [11, 28], [13, 40], [15, 48]]) assert.equal(oddLimitRatios(limit).length, count);
  assert.deepEqual(octaveReduce(3, 1), [3, 2]); assert.deepEqual(octaveReduce(1, 7), [8, 7]);
  assert.equal(ratioName(11, 7), 'undecimal minor sixth');
});
test('sizes in cents match the reference values', () => {
  for (const [id, c] of [['3/2', 701.955], ['5/4', 386.3137], ['7/4', 968.8259], ['11/8', 551.3179], ['13/8', 840.5277]]) near(itemFromId(id).cents, c);
  near(itemFromId('11\\19').cents, 694.7368); near(itemFromId('6\\13<3/1>').cents, 6 * 1901.955 / 13);
});
test('a pitch has one record however the set names it', () => {
  const at = (spec, c) => buildSet(spec).items.find(i => Math.abs(i.cents - c) < 0.01).id;
  assert.equal(at({ kind: 'edo', n: 24 }, 700), '7\\12'); assert.equal(at({ kind: 'edo', n: 12 }, 700), '7\\12');
  assert.equal(at({ kind: 'mos', L: 5, s: 2, hard: '2:1', mode: 1 }, 700), '7\\12');
  for (const spec of [{ kind: 'edo', n: 31 }, { kind: 'edo', n: 13, of: 3 }, { kind: 'just', limit: 15 }, { kind: 'harm', upto: 31 }, ...PRESETS.map(p => ({ kind: 'scale', id: p.id }))])
    for (const i of buildSet(spec).items) near(itemFromId(i.id).cents, i.cents, 1e-6);
});
test('equal divisions: every step once, ending on the period', () => {
  for (let n = 2; n <= 99; n++) { const s = buildSet({ kind: 'edo', n }); assert.equal(s.items.length, n); assert.equal(s.items.at(-1).id, '2/1'); near(s.items[0].cents, 1200 / n); }
  assert.equal(itemFromId('1\\31').name, '', 'a step too small to be any core interval has no name');
  assert.match(describe(buildSet({ kind: 'edo', n: 31 }).items[17]), /^696\.77¢ · ≈ 3\/2 \(−5\.18¢\) · perfect fifth$/);
});
test('MOS: every pattern of 5 to 9 notes, in every mode, closes on the octave', () => {
  for (let size = 5; size <= 9; size++) for (const [L, s] of mosPatterns(size)) mosModes(L, s).forEach((m, mode) => {
    const set = buildSet({ kind: 'mos', L, s, hard: '3:2', mode }); assert.equal(set.items.length, size); near(set.items.at(-1).cents, 1200); assert.equal([...m.word].filter(c => c === 'L').length, L);
  });
  assert.deepEqual(buildSet({ kind: 'mos', L: 5, s: 2, hard: '2:1', mode: 1 }).items.map(i => Math.round(i.cents)), [200, 400, 500, 700, 900, 1100, 1200]);
});
test('odd limits leave the octave out until asked; prime caps and exclusions hold', () => {
  const s = buildSet({ kind: 'just', limit: 7 }); assert.equal(activeIds(s).length, 12); assert.ok(!activeIds(s).includes('2/1'));
  assert.ok(activeIds(buildSet({ kind: 'just', limit: 7, on: ['2/1'] })).includes('2/1'));
  assert.ok(!activeIds(buildSet({ kind: 'just', limit: 7, off: ['3/2'] })).includes('3/2'));
  assert.ok(buildSet({ kind: 'just', limit: 15, prime: 5 }).items.every(i => i.prime <= 5));
  assert.deepEqual(activeIds(s).slice(0, 2), ['3/2', '4/3']);
});
test('Scala files: ratios, cents, whole numbers, comments, and clear refusals', () => {
  assert.deepEqual(parseScl('! a.scl\n!\nMy scale\n 4\n!\n 9/8 whole tone\n 701.955\n 1/1\n 2\n').notes, ['9/8', 701.955, '2/1']);
  assert.deepEqual(parseScl('x\r\n3\r\n100.\r\n6/4\r\n2/1\r\n').notes, [100, '3/2', '2/1']);
  assert.throws(() => parseScl('hello'), /note count/); assert.throws(() => parseScl('x\n3\n9/8\n2/1'), /lists 2/); assert.throws(() => parseScl('x\n2\nabc\n2/1'), /Note 1/);
  const set = buildSet({ kind: 'scale', id: 'f' }, { scales: [{ id: 'f', name: 'F', notes: [100, '3/2', '2/1'] }] }); assert.equal(set.items.length, 3); assert.equal(set.just, false);
  assert.equal(buildSet({ kind: 'scale', id: 'gone' }).title, '7-odd-limit');
});
test('chords read as whole numbers', () => {
  assert.equal(chordRatio([{ n: 5, d: 4 }, { n: 3, d: 2 }]), '4:5:6'); assert.equal(chordRatio([{ n: 6, d: 5 }, { n: 3, d: 2 }]), '10:12:15');
  assert.equal(chordRatio([{ n: 5, d: 4 }, { n: 3, d: 2 }, { n: 7, d: 4 }]), '4:5:6:7'); assert.equal(chordRatio([{ n: 16, d: 15 }, { n: 14, d: 13 }]), null);
  assert.equal(nearestJust(1586).key, '5/2');
});
test('progress: known, growing apart, and coming back after a miss', () => {
  let t = Date.UTC(2026, 11, 27, 15); const DAY = 864e5, p = createProgress({ storage: store(), now: () => t });
  assert.equal(p.known('3/2'), false); p.named('3/2', true); p.named('3/2', true); assert.equal(p.known('3/2'), false); p.named('3/2', true); assert.equal(p.known('3/2'), true);
  assert.deepEqual(p.due(), []); t += DAY + 1; assert.deepEqual(p.due(), ['3/2']); p.named('3/2', true); assert.deepEqual(p.due(), []);
  t += 2 * DAY; assert.deepEqual(p.due(), []); t += DAY + 1; assert.deepEqual(p.due(), ['3/2']);
  p.named('3/2', false); assert.deepEqual(p.due(), ['3/2'], 'a miss stays due'); p.named('3/2', true); assert.deepEqual(p.due(), []);
  p.cover(['5/4', '3/2']); assert.ok(p.covered().includes('5/4')); p.sung('5/4', -6); p.sung('5/4', 2); near(p.data.items['5/4'].sing.err / 2, 4);
  assert.equal(p.mixUp('5/4|9/7'), 1); assert.equal(p.mixUp('5/4|9/7'), 2); p.clearPair('5/4|9/7'); assert.deepEqual(p.pairs(), []);
});
test('days in a row survive an evening without practice today', () => {
  let t = new Date(2026, 11, 25, 20).getTime(); const p = createProgress({ storage: store(), now: () => t });
  p.named('3/2', true); t += 864e5; p.named('3/2', true); assert.equal(p.streak(), 2); t += 864e5; assert.equal(p.streak(), 2); assert.equal(p.today(), 0); t += 864e5; assert.equal(p.streak(), 0);
});
test('a progress file goes out and comes back, and a bad one changes nothing', () => {
  const a = store({ 'olet-path-v1': '{"done":7}', 'nv:ear:set': '{"kind":"edo","n":19}', theme: 'dark' }), text = exportAll(a), b = store({ 'olet-path-v1': '{"done":1}', 'nv:ear:ask': '"chord"', other: 'x' });
  assert.throws(() => importAll('{"a":1}', b)); assert.throws(() => importAll(text.replace('{\\"done\\":7}', '{oops'), b)); assert.equal(b.getItem('olet-path-v1'), '{"done":1}');
  assert.equal(importAll(text, b), 2); assert.equal(b.getItem('olet-path-v1'), '{"done":7}'); assert.equal(b.getItem('nv:ear:ask'), null); assert.equal(b.getItem('other'), 'x'); assert.equal(b.getItem('theme'), null);
});
test('the tracker follows a sung note to within two cents, and ignores silence', () => {
  const sr = 48000, voice = (f, at, amp = 0.1) => Float32Array.from({ length: 4096 }, (_, i) => { const t = at + i / sr; let s = 0; for (let k = 1; k <= 8; k++) s += Math.sin(2 * Math.PI * f * k * t) / k; return amp * s; });
  for (const [root, c] of [[98, 386.31], [130.81, 701.955], [196, 968.83], [261.63, 1088.27], [130.81, -498.04]]) {
    const t = createTracker(); let got = null; for (let n = 0; n < 40; n++) got = t.step(voice(root * 2 ** (c / 1200), n / 60), sr, 2, n * 16.7, root).c; near(got, c, 2);
  }
  const t = createTracker(); for (let n = 0; n < 10; n++) assert.equal(t.step(new Float32Array(4096), sr, 2, n * 16.7, 130.81).c, null);
});

test('a voice is followed over a drone as loud as itself, and the drone alone is silence', () => {
  const SR = 48000, N = 4096, root = 130.81, hear = (ratio, voice) => {
    const x = new Float32Array(SR), out = []; for (let i = 0; i < SR; i++) for (let k = 1; k <= 8; k++) x[i] += .05 * (Math.sin(2 * Math.PI * root * k * i / SR + k) + voice * Math.sin(2 * Math.PI * root * ratio * k * i / SR + 2 * k)) / k;
    const T = createTracker(), own = new Float32Array(N); for (let at = 9000; at < SR; at += 800) out.push(T.step(withoutTone(x.subarray(at - 8192, at), N, SR / root * 1.0001, own), SR, 2, at / 48, root).c); return out.slice(6);
  };
  for (const [n, d] of [[16, 15], [7, 6], [6, 5], [3, 2], [7, 4], [15, 8]]) for (const c of hear(n / d, 1)) near(c, 1200 * Math.log2(n / d), 3);
  assert.ok(hear(1.5, 0).every(c => c === null));
});

/* ---- lessons ---- */
const ratios = L.STAGES.map((st, s) => ({ st, s })).filter(x => x.st.type === 'r');
test('the path: 48 ratios, each after its limit opens, and 7 full limits', () => {
  assert.equal(ratios.length, 48); assert.equal(L.STAGES.length, 55);
  assert.deepEqual(L.STAGES.slice(0, 8).map(st => st.key), ['3/2', '4/3', 'L3', '5/3', '5/4', '6/5', '8/5', 'L5']);
});
test('every ratio has chords that hold it, made of ratios already met', () => {
  const open = [];
  for (const { st, s } of ratios) {
    const known = L.knownAt(s), list = L.chordsWith(st.key, known); assert.ok(list.length, st.key);
    for (const c of list) {
      assert.ok(c.notes.every(k => known.includes(k)), `${c.whole} at ${st.key}`); assert.ok(L.placeOf(st.key, c.notes), `${st.key} is not in ${c.whole}`);
      if (!known.includes(L.between(...c.notes))) open.push(st.key);
    }
  }
  assert.deepEqual([...new Set(open)].sort(), ['11/6', '13/7', '3/2', '5/3', '7/4'], 'only these meet a gap a little early');
  assert.equal(L.chordsWith('6/5', L.knownAt(5))[0].whole, '4:5:6'); assert.deepEqual(L.placeOf('6/5', ['5/4', '3/2']), [1, 2]);
});
test('every phrase holds its ratio between two notes in a row, and no note repeats itself', () => {
  for (const { st, s } of ratios) for (const size of [2, 3]) for (const way of ['root', 'gap']) for (let i = 0; i < 25; i++) {
    const known = L.knownAt(s), seq = L.phraseWith(st.key, known, size, way); assert.equal(seq.length, size);
    assert.ok(seq.every(k => known.includes(k))); assert.ok(seq.every((k, j) => k !== seq[j - 1]), `${st.key}: ${seq}`);
    if (way === 'gap') assert.ok(L.placeOf(st.key, seq, true) || seq.includes(st.key), `${st.key}: ${seq}`); else assert.ok(seq.includes(st.key));
  }
});
test('answer tiles: always the notes asked for, never more than eight, in order', () => {
  for (const { st, s } of ratios) { const known = L.knownAt(s), c = L.chordsWith(st.key, known)[0].notes, t = L.tilesAround(c, known); assert.ok(c.every(k => t.includes(k))); assert.ok(t.length <= 8); assert.deepEqual(t, [...t].sort((a, b) => L.centsOf(a) - L.centsOf(b))); }
  assert.deepEqual(L.tilesAround(['3/2', '2/1'], [...L.knownAt(0), ...L.decoys(L.STAGES[0])]), ['4/3', '3/2', '2/1'], 'the first stage has something to pick the fifth out from');
});
test('chords are named in small numbers, with ratios for the notes that would double them', () => {
  for (const [notes, name] of [['5/4 3/2', '4:5:6'], ['6/5 3/2', '10:12:15'], ['7/6 3/2 7/4', '6:7:9:7/4'], ['5/4 3/2 15/8', '4:5:6:15/8'], ['5/4 3/2 7/4', '4:5:6:7']]) assert.equal(L.chordName(notes.split(' ')), name);
  for (const L_ of L.LIMITS) for (let i = 0; i < 30; i++) for (const c of L.limitRounds(L_)) { assert.ok(c.every(k => L.info(k).ol <= L_), `${c} in the ${L_}-odd-limit`); assert.ok(!/undefined|null/.test(L.chordName(c))); }
  assert.equal(L.limitStack(7).whole, '4:5:6:7'); near(L.limitStack(7).cents[2], 968.8259);
});
test('older progress moves over: mastered stages stay, with hearing and naming done', () => {
  const P = L.readPath({ done: 8, cur: 8, sp: { 8: { ph: 2, n: 0, v: 0, run: { '7/4': 3 } } } });
  assert.equal(P.done, 8); assert.deepEqual(P.sides['6/5'], ['hear', 'name']); assert.deepEqual(P.sides.L5, ['name']); assert.deepEqual(P.sides['7/4'], ['hear']); assert.deepEqual(P.sp[8].name, { step: 1, run: { '7/4': 3 } });
  assert.equal(L.partNow(P, 8), 'tune'); assert.deepEqual(L.readPath({ done: 3, cur: 3, sp: { 3: { ph: 1, v: 1, run: {} } } }).sides['5/3'], ['hear', 'name'], 'the second pass counts as named');
  assert.deepEqual(L.readPath({ done: 55, cur: 5 }, { unlocked: true }).sides, {}, 'an unlocked path claims nothing');
  assert.deepEqual(L.readPath(JSON.parse(JSON.stringify(P))), P, 'and it reads its own file back'); for (const junk of [null, 5, {}, { done: 'x' }, { done: 999, cur: -4, sp: 7, v: 2, sides: 3 }]) assert.ok(L.readPath(junk).done <= 55);
});
test('singing can be skipped without closing its side', () => {
  const P = L.readPath(null); P.sides['3/2'] = ['hear', 'tune']; assert.equal(L.partNow(P, 0), 'sing'); P.sp[0] = { n: {}, skip: ['sing'] }; assert.equal(L.partNow(P, 0), 'name'); delete P.sp[0]; assert.equal(L.partNow(P, 0, ['sing']), 'name');
  P.sides['3/2'] = ['hear', 'tune', 'name', 'melody', 'chord']; assert.equal(L.partNow(P, 0, ['sing']), null); assert.equal(L.partNow(P, 0), 'sing');
});
test('reviews go to open sides first, then to the part seen longest ago', () => {
  assert.equal(L.reviewPart(['hear', 'name', 'tune', 'melody', 'chord'], { sing: 9 }), 'sing'); assert.equal(L.reviewPart(['hear', 'tune', 'sing', 'name', 'melody', 'chord'], { tune: 5, sing: 4, name: 9, melody: 2, chord: 3 }), 'melody');
  assert.equal(L.reviewPart(['hear', 'name'], {}, ['name']), 'name');
  let t = 1e12; const p = createProgress({ storage: store(), now: () => t }); p.cover(Array.from({ length: 20 }, (_, i) => `${i + 3}/2`)); t += 1.5 * 864e5; assert.equal(p.due().length, 8, 'a long path comes back a few at a time');
  p.reviewed('3/2', true, 'tune'); assert.ok(!p.due().includes('3/2')); assert.equal(p.data.items['3/2'].seen.tune, t); p.reviewed('4/2', false, 'sing'); assert.ok(p.due().includes('4/2'));
  const box = p.data.items['5/2'].box; p.named('5/2', true); p.reviewed('5/2', true, 'name'); assert.equal(p.data.items['5/2'].box, box + 1, 'naming in a review moves it once');
});
test('rounds: notes sound at their exact size, and taps are judged in order or in any order', () => {
  near(melodyNotes(200, [L.centsOf('5/4'), L.centsOf('3/2')])[2].hz, 300, 1e-9); near(chordNotes(200, [L.centsOf('7/4')], { slow: true }).at(-1).hz, 350, 1e-9); assert.deepEqual(intervalNotes(200, 1200, 'down').map(n => Math.round(n.hz)), [400, 200]);
  const c = L.centsOf, mel = { ids: ['3/2', '5/4'], found: [] }, ch = { ids: ['5/4', '3/2'], found: ['5/4'], chord: true };
  assert.deepEqual(judgeNote(mel, '5/4', c), { right: false, real: '3/2' }); assert.deepEqual(judgeNote(ch, '3/2', c), { right: true, real: '3/2' }); assert.equal(judgeNote(ch, '5/4', c), null); assert.deepEqual(judgeNote(ch, '8/5', c), { right: false, real: '3/2' });
  for (let i = 0; i < 200; i++) { const o = offTarget(315.64, 6); assert.ok(Math.abs(o.c - 315.64) >= 12 && o.lo < 315.64 && o.hi > 315.64 && o.c > o.lo && o.c < o.hi); }
});
