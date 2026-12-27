import test from 'node:test';
import assert from 'node:assert/strict';
import { oddLimitRatios, octaveReduce, chordRatio, nearestJust, ratioName } from '../js/xen.js';
import { buildSet, activeIds, itemFromId, parseScl, mosModes, mosPatterns, describe, PRESETS } from '../js/sets.js';
import { createProgress, exportAll, importAll } from '../js/progress.js';
import { createTracker } from '../js/tracker.js';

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
