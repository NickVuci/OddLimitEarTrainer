// The page in a real browser: every room played through, old saves, layout, and a voice sung into a fake microphone.
// PLAYWRIGHT can name the playwright module; CHROMIUM an executable.
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { libPath } from './libs.mjs';

process.env.XENCORE ||= libPath.xencore; process.env.XENSOUND ||= libPath.xensound;
const pw = await import(process.env.PLAYWRIGHT || 'playwright'), chromium = pw.chromium ?? pw.default.chromium;
const { port, close } = await serve(), URL0 = `http://127.0.0.1:${port}/?test`;

// a voice on 3/2 above C3 with vibrato, 6 cents sharp, one second on and half a second off
const SR = 48000, wav = join(mkdtempSync(join(tmpdir(), 'xenear-')), 'voice.wav');
{
  const N = SR * 12, b = Buffer.alloc(44 + N * 2); let ph = 0;
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) { const t = i / SR, on = (t % 3) < 2.4; ph += 2 * Math.PI * 130.81 * 1.5 * 2 ** ((6 + 18 * Math.sin(2 * Math.PI * 5.5 * t)) / 1200) / SR; let s = 0; for (let k = 1; k <= 10; k++) s += Math.sin(ph * k) / k; b.writeInt16LE(Math.round((on ? 5000 : 0) * s), 44 + i * 2); }
  writeFileSync(wav, b);
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] });
const problems = [];
async function open({ width = 390, height = 844, keys = {}, hash = '', theme = 'light' } = {}) {
  const c = await browser.newContext({ viewport: { width, height }, colorScheme: theme, permissions: ['microphone'] }), p = await c.newPage();
  await p.route(/fonts\.g(oogleapis|static)\.com/, r => r.abort());
  p.on('pageerror', e => problems.push(e.stack)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED/.test(m.text())) problems.push(m.text()); });
  await p.addInitScript(k => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; Object.entries(k).forEach(([a, b]) => localStorage.setItem(a, JSON.stringify(b))); }, keys);
  await p.goto(URL0 + hash); await p.waitForFunction('window.xenear'); return p;
}
/** Sound off and clocks fast, for playing thousands of rounds. Records what would have sounded. */
const mute = p => p.evaluate(() => { const s = xenear.sound; window.heard = null; s.play = n => { window.heard = n; return 0; }; s.chime = () => {}; s.hold = () => ({ retune() {}, release() {} }); const st = window.setTimeout; window.setTimeout = (f, t) => st(f, 0); });
let passed = 0;
const only = process.argv[2];
async function check(name, f) { if (only && !name.includes(only)) return; const t = Date.now(); try { await f(); passed++; console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { console.log(`FAIL ${name}\n     ${e.message}`); process.exitCode = 1; } }

await check('a place on the path saved before lessons had six parts is still there', async () => {
  const p = await open({ keys: { 'olet-path-v1': { done: 8, cur: 8, sp: { 8: { ph: 2, n: 0, v: 0, run: { '7/4': 3 } } } }, 'olet-path-conf': { '5/4|6/5': 3 }, 'olet-path-set': { timbre: 'reed', duelNeed: 8 } } });
  assert.equal(await p.textContent('#pcount'), '8 / 55'); assert.equal(await p.textContent('#parts .now'), 'Tune'); assert.equal(await p.locator('#parts .on').count(), 1);
  assert.equal(await p.locator('.node[data-s="5"] .sd.on').count(), 2); assert.equal(await p.locator('.node[data-s="5"] .sd.open').count(), 4);
  assert.equal(await p.evaluate(() => xenear.S.timbre), 'reed'); assert.equal(await p.evaluate(() => xenear.progress.covered().length), 6);
  await p.click('.node[data-s="5"]'); await p.click('#parts [data-p=chord]'); assert.equal(await p.textContent('#parts .now'), 'Chord', 'a mastered stage opens at any part'); await p.click('#parts [data-p=name]'); assert.match(await p.textContent('#sprog'), /Practice/); assert.ok(await p.locator('#choices .choice').count() <= 8);
  await p.click('#openReport'); assert.match(await p.textContent('#r-pairs'), /5\/4 · 6\/5.*3×/); await p.context().close();
});

/** Plays the path as someone right `acc` of the time. Every sound is measured against the ratio asked for. */
const walk = (p, { acc, sing, stages = 55 }) => p.evaluate(async ({ acc, sing, stages }) => {
  const yieldNow = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }), T = xenear.rooms.path.test, play = document.getElementById('play'), box = document.getElementById('choices'), t0 = Date.now();
  const cents = k => { const [a, b] = k.split('/').map(Number); return 1200 * Math.log2(a / b); }, n = {}, off = [], hit = () => Math.random() < acc, tiles = () => [...box.querySelectorAll('.choice')], tap = k => tiles().find(b => b.dataset.id === k).click(); let most = 0, idle = 0, taps = 0, k = 0;
  const lesson = []; let at = T.P.cur, count = {};
  while (T.P.done < stages && Date.now() - t0 < 200000 && idle < 4000) {
    if (++k % 60 === 0) await yieldNow();
    if (T.P.cur !== at) { lesson.push(count); count = {}; at = T.P.cur; }
    if (T.over) { play.click(); idle = 0; continue; }
    const part = T.part, add = () => { n[part] = (n[part] ?? 0) + 1; count[part] = (count[part] ?? 0) + 1; idle = 0; };
    if (part === 'hear') { play.click(); await new Promise(r => setTimeout(r, 1)); idle++; if (T.over || T.job.n) add(); continue; }
    if (part === 'sing') { if (!sing) { document.getElementById('l-right').click(); add(); continue; } T.parts.sing.test.hit(5); add(); if (!T.over) T.parts.sing.test.next(); continue; }
    if (part === 'tune') { play.click(); const t = T.parts.tune.test.T; t.c = t.it.cents + (hit() ? 1 : 25); play.click(); add(); continue; }
    play.click(); const R = T.round; if (!R || R.done) { await yieldNow(); await new Promise(r => setTimeout(r, 1)); idle++; continue; }
    const up = heard.map(x => 1200 * Math.log2(x.hz / R.root)), want = part === 'name' ? [R.key] : R.ids; if (!want.every(k => up.some(c => Math.abs(c - cents(k)) < 0.001))) off.push(`${part} ${want}: ${up}`);
    most = Math.max(most, tiles().length); add();
    if (part === 'name') { const o = tiles().map(b => b.dataset.id).filter(x => x !== R.key); tap(hit() ? R.key : o[Math.floor(Math.random() * o.length)]); taps++; }
    else { if (!hit()) { const o = tiles().map(b => b.dataset.id).find(x => !R.ids.includes(x)); if (o) { tap(o); taps++; } } for (const id of R.ids) if (!R.done) { tap(part === 'melody' ? R.ids[R.found.length] : id); taps++; } if (!R.done) off.push(`${part} did not end`); }
  }
  lesson.push(count); return { n, most, off: off.slice(0, 3), taps, done: T.P.done, sides: Object.values(T.P.sides).map(s => s.length), covered: xenear.progress.covered().length, lesson, stuck: idle >= 4000 ? `${T.part} at stage ${T.P.cur}` : '' };
}, { acc, sing, stages });
for (const [acc, sing] of [[1, true], [0.85, false]]) await check(`the whole path can be walked at ${acc * 100}% right, ${sing ? 'singing' : 'skipping singing'}`, async () => {
  const p = await open(); await mute(p); const r = await walk(p, { acc, sing });
  console.log(`     ${JSON.stringify(r.n)}, at most ${r.most} tiles; the lesson on 6/5 took ${JSON.stringify(r.lesson[5])}, on 14/11 ${JSON.stringify(r.lesson[29])}`);
  assert.equal(r.stuck, ''); assert.equal(r.done, 55); assert.ok(r.most <= 8, `${r.most} tiles`); assert.deepEqual(r.off, [], 'every note sounded at its exact size'); assert.ok(r.covered >= 48);
  assert.ok(r.sides.every(n => n >= (sing ? 5 : 4)), 'every other side is gold'); assert.equal(r.sides.filter(n => n === 6).length, sing ? 48 : 0); assert.equal(await p.locator('.node .sd.open').count(), sing ? 0 : 48);
  assert.deepEqual(await p.evaluate(() => [document.getElementById('pcount').textContent, JSON.parse(localStorage.getItem('olet-path-v1')).done]), ['55 / 55', 55]); await p.context().close();
});
await check('a lesson: parts in order, singing skipped and returned to, and left out from Options', async () => {
  const p = await open({ keys: { 'olet-path-v1': { v: 2, done: 5, cur: 5, sides: {}, sp: {} } } }); await mute(p); const now = () => p.textContent('#parts .now'), part = x => p.evaluate(x => xenear.rooms.path.test.openPart(x), x);
  assert.equal(await now(), 'Hear'); assert.equal(await p.locator('#parts button:not(:disabled)').count(), 1, 'the road ahead is closed'); await p.click('#play'); await p.waitForTimeout(30); await p.click('#play'); await p.waitForTimeout(30); assert.equal(await p.textContent('#playLabel'), 'Next: Tune'); await p.click('#play');
  const tune = (d, press) => p.evaluate(([d, press]) => { const go = document.getElementById('play'), T = () => xenear.rooms.path.test.parts.tune.test.T; go.click(); if (press) document.getElementById('l-right').click(); T().c = T().it.cents + d; go.click(); return document.getElementById('sprog').innerText; }, [d, press]);
  assert.match(await tune(5), /1 \/ 3/); assert.match(await tune(9), /1 \/ 3/, 'a miss does not count'); assert.match(await tune(0.5, true), /1 \/ 3/, 'nor does a round with the beats on'); await p.click('#l-right'); await tune(1); await tune(-1); await p.click('#play'); assert.equal(await now(), 'Sing');
  await p.click('#l-right'); assert.equal(await now(), 'Name'); assert.equal(await p.locator('#parts [data-p=sing].open').count(), 1); await p.click('#parts [data-p=sing]'); assert.equal(await now(), 'Sing', 'a skipped part can be opened again'); await p.click('#l-right'); assert.equal(await now(), 'Name');
  const r = await walk(p, { acc: 1, sing: false, stages: 6 }); assert.equal(r.done, 6); assert.deepEqual(await p.evaluate(() => xenear.rooms.path.test.P.sides['6/5']), ['hear', 'tune', 'name', 'melody', 'chord']);
  await p.click('#play'); await p.click('#openSet'); await p.click('#o-sing [data-v=false]'); await p.click('#setSheet [data-close]'); const n = await walk(p, { acc: 1, sing: true, stages: 7 }); assert.equal(n.n.sing, undefined, 'left out means it never opens'); assert.equal(n.done, 7);
  await p.reload(); await p.waitForFunction('window.xenear'); assert.equal(await p.textContent('#pcount'), '7 / 55'); await p.context().close();
});
await check('naming: the last answer never gives away the next one', async () => {
  const p = await open({ keys: { 'olet-path-v1': { v: 2, done: 5, cur: 5, sides: {}, sp: {} } } }); await mute(p);
  const runs = await p.evaluate(() => [0, 1, 2].map(step => {
    const T = xenear.rooms.path.test; T.P.sides['6/5'] = ['hear', 'tune', 'sing']; T.P.sp[5] = { n: {}, name: { step, run: step ? {} : { '6/5': 5 } } }; T.openPart('name');   // in the first step, one ratio is already done
    let last = null, row = 0, same = 0, most = 0, first = 0; for (let i = 0; i < 4000; i++) { const k = T.job.pick(last, row); row = k === last ? row + 1 : 1; same += k === last; first += k === '6/5'; most = Math.max(most, row); last = k; } return { same: same / 4000, most, first: first / 4000 };
  }));
  assert.ok(runs[0].same > .38 && runs[0].same < .48, `two tiles repeat ${runs[0].same}`); assert.ok(Math.abs(runs[0].first - .5) < .04, `and lean ${runs[0].first}`); assert.equal(runs[0].most, 3); assert.equal(runs[1].same, 0, 'three tiles on one root never repeat'); assert.ok(runs[2].most <= 3); await p.context().close();
});
await check('a review visits each due ratio, fills open sides, and asks a missed one again', async () => {
  const past = { h: '111', n: 3, ok: 3, t: 1, box: 1, due: 1 }, all = ['hear', 'tune', 'sing', 'name', 'melody', 'chord'];
  const p = await open({ keys: { 'nv:progress:ear': { v: 1, items: { '3/2': past, '4/3': past, '5/3': past, '5/4': { ...past, seen: { tune: 5, sing: 4, name: 1, melody: 3, chord: 2 } }, '17/16': past } }, 'olet-path-v1': { v: 2, done: 5, cur: 5, sides: { '3/2': all, '4/3': all.slice(0, 5), '5/3': ['hear', 'name', 'melody', 'chord', 'sing'], '5/4': all }, sp: {} } } }); await mute(p);
  assert.match(await p.textContent('#reviewBtn'), /Review 5/); await p.click('#reviewBtn');
  const r = await p.evaluate(async () => {
    const T = xenear.rooms.path.test, play = document.getElementById('play'), tap = k => [...document.querySelectorAll('#choices .choice')].find(b => b.dataset.id === k).click(), seen = []; let n = 0, missed = null, hidden = [];
    while (T.mode === 'review' && n++ < 60) {
      if (T.over) { if (T.over.label === 'Back to the path') break; T.over.go(); continue; }
      const id = T.job.x, part = T.part; if (part === 'name') hidden.push(document.querySelector('.bighex b').textContent); seen.push(`${id} ${part}`);
      if (part === 'sing') { T.parts.sing.test.hit(3); if (!T.over) T.parts.sing.test.next(); continue; }
      play.click(); if (part === 'tune') { const t = T.parts.tune.test.T; t.c = t.it.cents + (missed ? 1 : 30); missed ??= id; play.click(); continue; }
      const R = T.round; if (part === 'name') tap(R.key); else while (!R.done) tap(R.ids.find(k => part === 'melody' ? k === R.ids[R.found.length] : !R.found.includes(k)));
    }
    return { seen, missed, hidden, title: document.getElementById('l-title')?.textContent, due: xenear.progress.due(), sides: T.P.sides, n };
  });
  assert.equal(r.title, 'Done for now', JSON.stringify(r)); assert.deepEqual(r.due, []); assert.ok(r.sides['4/3'].includes('chord'), 'an open side fills'); assert.ok(r.sides['5/3'].includes('tune')); assert.ok(r.seen.includes('5/4 name')); assert.ok(r.hidden.every(x => x === '?'), 'the answer is hidden'); assert.ok(r.seen.filter(x => x.startsWith(r.missed)).length >= 2);
  await p.click('#play'); assert.equal(await p.locator('#reviewBtn').isVisible(), false); assert.equal(await p.textContent('#parts .now'), 'Hear'); await p.context().close();
});
await check('singing in a lesson: three matches, then twice from the root alone', async () => {
  const p = await open({ keys: { 'olet-path-v1': { v: 2, done: 0, cur: 0, sides: { '3/2': ['hear', 'tune'] }, sp: {} } } }); assert.equal(await p.textContent('#parts .now'), 'Sing'); await p.click('#play');
  const drone = () => p.evaluate(() => xenear.rooms.path.test.parts.sing.test.drone); await p.waitForFunction(() => xenear.rooms.path.test.parts.sing.test.drone, null, { timeout: 5000 });
  await p.waitForFunction(() => /3 \/ 5/.test(document.getElementById('sprog').innerText), null, { timeout: 40000 }); await p.waitForFunction(() => /root alone/i.test(document.getElementById('sprog').innerText), null, { timeout: 8000 }); await p.waitForTimeout(100); assert.equal(await drone(), false, 'at first means until the note stops being given');
  await p.click('#l-droneBtn'); assert.equal(await drone(), true); assert.match(await p.textContent('#l-droneBtn'), /Drone on/);
  await p.waitForFunction(() => document.getElementById('playLabel').textContent === 'Next: Name', null, { timeout: 40000 }); const s = await p.evaluate(() => xenear.progress.data.items['3/2'].sing); assert.ok(s.n >= 5); assert.ok(Math.abs(s.err / s.n - 6) < 4, `measured ${(s.err / s.n).toFixed(1)}¢, sung 6¢ sharp`);
  await p.waitForTimeout(1700); assert.equal(await p.evaluate(() => xenear.rooms.path.test.parts.sing.test.mic.on), false, 'the microphone stops when the part is done'); assert.equal(await drone(), false, 'and so does the drone'); assert.equal(await p.evaluate(() => xenear.sound.engine.getStatus().activeVoices), 0); await p.context().close();
});
await check('singing from the root alone hears a wrong note as wrong', async () => {
  const p = await open({ keys: { 'olet-path-v1': { v: 2, done: 1, cur: 1, sides: { '4/3': ['hear', 'tune'] }, sp: { 1: { n: { sing: 3 } } } } } }); await p.click('#play');
  await p.waitForFunction(() => /Not yet/.test(document.getElementById('l-sout').innerText), null, { timeout: 15000 }); assert.match(await p.textContent('#l-sout'), /2\d\d¢ high/); assert.match(await p.textContent('#sprog'), /3 \/ 5/); await p.click('#tabs [data-room=tune]'); await p.click('#tabs [data-room=path]'); assert.equal(await p.textContent('#playLabel'), 'Start mic'); await p.context().close();
});

const SETS = [{ kind: 'just', limit: 9 }, { kind: 'edo', n: 22 }, { kind: 'edo', n: 13, of: 3 }, { kind: 'mos', L: 4, s: 3, hard: '3:2', mode: 2 }, { kind: 'harm', upto: 31 }];
for (const ask of ['interval', 'melody', 'chord', 'compare']) await check(`practice: ${ask}, in five kinds of set`, async () => {
  for (const spec of SETS) {
    const p = await open({ hash: '#practice', keys: { 'nv:ear:set': spec, 'nv:ear:ask': ask } }); await mute(p);
    const r = await p.evaluate(async () => {
      const T = xenear.rooms.practice.test, box = document.getElementById('p-choices'), set = xenear.scope.set, seen = new Set(), sizes = []; let bad = [], tiles = 0; xenear.S.goOn = false; const from = T.pool.length;
      for (let n = 0; n < 260; n++) {
        document.getElementById('p-play').click(); const R = T.round; if (!R) { await new Promise(r => setTimeout(r, 0)); continue; }
        const hz = heard.map(x => x.hz), up = f => 1200 * Math.log2(f / R.root); sizes.push(R.ids.length); tiles = Math.max(tiles, box.querySelectorAll('.choice').length);
        if (R.ask !== 'compare') { const want = R.ids.map(id => set.byId.get(id).cents); if (!want.every(c => hz.some(f => Math.abs(up(f) - c) < 0.001))) bad.push(`${R.ids} sounded as ${hz.map(up)}`); R.ids.forEach(id => seen.add(id)); if (!R.ids.every(id => [...box.children].some(row => [...row.children].some(b => b.dataset.id === id)))) bad.push('the answer has no tile'); }
        const wrong = n % 9 === 8, tap = id => [...box.querySelectorAll('.choice')].find(b => b.dataset.id === id).click();
        if (R.ask === 'compare') tap(String(wrong ? 1 - R.answer : R.answer)); else { if (wrong) { const x = [...box.querySelectorAll('.choice')].map(b => b.dataset.id).find(id => !R.ids.includes(id)); if (x) tap(x); } for (const id of R.ids) if (!T.round.done) tap(R.ask === 'melody' ? R.ids[T.round.found.length] : id); }
        if (!T.round.done) bad.push('the round did not end'); if (n % 20 === 0) await new Promise(r => setTimeout(r, 0));
      }
      return { bad: bad.slice(0, 3), from, to: T.pool.length, seen: seen.size, longest: Math.max(...sizes), tiles, gap: xenear.progress.acuity.d };
    });
    assert.deepEqual(r.bad, []); assert.ok(r.tiles <= 8, `${r.tiles} tiles`);
    if (ask === 'interval') { assert.equal(r.from, 3); assert.ok(r.to >= 7, `only ${r.to} in play after 260 rounds`); }
    if (ask === 'melody') assert.ok(r.longest >= 4); if (ask === 'chord') assert.ok(r.longest >= 3); if (ask === 'compare') assert.ok(r.gap < 60);
    await p.context().close();
  }
});
await check('a duel clears its pair, in Practice and on the path', async () => {
  const p = await open({ hash: '#practice', keys: { 'olet-path-conf': { '5/4|7/4': 2, '6/5|5/4': 1 }, 'olet-path-set': { duelNeed: 8 }, 'olet-path-v1': { v: 2, done: 7, cur: 5, sides: {}, sp: {} } } }); await mute(p);
  await p.evaluate(() => { const T = xenear.rooms.practice.test; xenear.S.goOn = false; xenear.scope.pair(['5/4', '7/4']); for (let i = 0; i < 8; i++) { document.getElementById('p-play').click(); [...document.querySelectorAll('#p-choices .choice')].find(b => b.dataset.id === T.round.ids[0]).click(); } });
  assert.deepEqual(await p.evaluate(() => xenear.progress.pairs().map(x => x[0])), ['6/5|5/4']); await p.click('#tabs [data-room=path]');
  const left = await p.evaluate(() => { xenear.rooms.path.duel('5/4', '6/5'); const T = xenear.rooms.path.test; for (let i = 0; i < 8; i++) { document.getElementById('play').click(); [...document.querySelectorAll('#choices .choice')].find(b => b.dataset.id === T.round.key).click(); } const say = document.getElementById('playLabel').textContent; document.getElementById('play').click(); return [say, T.mode]; });
  assert.deepEqual(left, ['Back to the path', 'stage']); assert.deepEqual(await p.evaluate(() => xenear.progress.pairs()), []); await p.context().close();
});

await check('sing: a voice on 3/2 is matched, and its size measured', async () => {
  const p = await open({ hash: '#sing' }); await p.evaluate(() => { xenear.scope.visit({ kind: 'list', name: 'stage', title: 'Stage 3/2', ids: ['3/2', '4/3', '5/4'], focus: '3/2' }); });
  assert.equal(await p.textContent('#s-ring .rbig'), '3/2'); await p.click('#s-mic');
  await p.waitForFunction(() => (xenear.progress.data.items['3/2']?.sing?.n ?? 0) >= 2, null, { timeout: 25000 });
  const s = await p.evaluate(() => xenear.progress.data.items['3/2'].sing), err = s.err / s.n; assert.ok(Math.abs(err - 6) < 3, `measured ${err.toFixed(1)}¢, sung 6¢ sharp`);
  await p.click('#s-cue [data-v=free]'); await p.waitForFunction(() => document.querySelector('#s-ring .rbig').textContent === '3/2', null, { timeout: 8000 });
  await p.click('#tabs [data-room=tune]'); await p.click('#tabs [data-room=sing]'); assert.equal(await p.textContent('#s-micLabel'), 'Start mic', 'the microphone stops on leaving'); await p.context().close();
});

await check('tune: dragging moves the pitch, locking measures it, and the zone tightens', async () => {
  const p = await open({ hash: '#tune' });
  await p.evaluate(() => { const h = xenear.sound.hold; window.pitch = []; xenear.sound.hold = (hz, o) => { const v = h(hz, o); return { retune(x) { pitch.push(x); v.retune(x); }, release: () => v.release() }; }; });
  await p.click('#t-play'); const T = () => p.evaluate(() => { const t = xenear.rooms.tune.test.T; return { c: t.c, want: t.it.cents, root: t.root, locked: t.locked }; }), a = await T(); assert.ok(Math.abs(a.c - a.want) > 20);
  const b = await p.locator('#t-dial').boundingBox(); await p.mouse.move(b.x + 250, b.y + 30); await p.mouse.down(); await p.mouse.move(b.x + 100, b.y + 30, { steps: 12 }); await p.mouse.up();
  const c = await T(); assert.ok(c.c > a.c + 5, `moved ${c.c - a.c}¢`); assert.ok(Math.abs(await p.evaluate(() => pitch.at(-1)) - c.root * 2 ** (c.c / 1200)) < 1e-6);
  const z = await p.evaluate(() => { const go = document.getElementById('t-play'), out = []; for (let i = 0; i < 4; i++) { let t = xenear.rooms.tune.test.T; if (t.locked) { go.click(); t = xenear.rooms.tune.test.T; } const d = t.it.cents + 1.5 - t.c, one = document.querySelector(`#t-fine [data-n="${d > 0 ? 1 : -1}"]`), tenth = document.querySelector(`#t-fine [data-n="${d > 0 ? 0.1 : -0.1}"]`); for (let k = 0; k < Math.floor(Math.abs(d)); k++) one.click(); for (let k = 0; k < Math.round(Math.abs(d) % 1 * 10); k++) tenth.click(); go.click(); out.push(document.querySelector('#t-ring .rbig').textContent); } return { out, zone: xenear.progress.zone.shown.z, said: document.querySelector('#t-ring .rtop').textContent }; });
  assert.ok(z.out.every(t => /^\+1\.[456]¢$/.test(t)), z.out.join(' ')); assert.ok(z.zone < 15); assert.equal(z.said, 'Locked.'); await p.context().close();
});

await check('the sound engine runs, with the real tones', async () => {
  const p = await open({ hash: '#practice' }); await p.click('#p-play'); await p.waitForFunction(() => (xenear.sound.engine?.getStatus().activeVoices ?? 0) >= 1, null, { timeout: 8000 });
  assert.equal(await p.evaluate(() => xenear.sound.usesPlainWaves), false); await p.click('#p-drone'); await p.waitForTimeout(400); await p.click('#tabs [data-room=path]'); await p.waitForTimeout(900);
  assert.equal(await p.evaluate(() => xenear.sound.engine.getStatus().activeVoices), 0, 'leaving a room silences it'); await p.context().close();
});

await check('nothing moves, spills or gets cut off, from small phones to desktops', async () => {
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [1280, 800]]) for (const theme of ['light', 'dark']) {
    const p = await open({ width, height, theme }); await mute(p);
    const where = () => p.evaluate(() => { const m = document.querySelector('main:not([hidden])'), box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v * 2) / 2).join(','); }; return { boxes: [...m.children].filter(e => !e.hidden && !e.matches('.over')).map(box).join(' | '), spill: document.documentElement.scrollWidth - innerWidth, scroll: m.scrollHeight - m.clientHeight, cut: [...document.querySelectorAll('.ctrlbar-in:not([hidden]) .ghost, .ctrlbar-in:not([hidden]) .playbtn > span:last-child, .tabs a, .setbar b, .seg.even button')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()) }; });
    for (const [room, main] of [['practice', '#p-play'], ['tune', '#t-play'], ['sing', '#s-hear']]) {
      await p.click(`#tabs [data-room=${room}]`); const at = `${room} at ${width}×${height}`, first = await where(); assert.ok(first.spill <= 0, `${at} spills sideways`); assert.ok(first.scroll <= 1 || height < 600, `${at} scrolls by ${first.scroll}`); assert.deepEqual(first.cut, [], `${at} cuts`);
      await p.click(main); const live = await where(); assert.equal(live.boxes, first.boxes, `${at} moved on starting`);
      if (room === 'practice') await p.evaluate(() => { const R = xenear.rooms.practice.test.round; [...document.querySelectorAll('#p-choices .choice')].find(b => b.dataset.id !== R.ids[0]).click(); }); else if (room === 'tune') await p.click(main);
      const after = await where(); assert.equal(after.boxes, first.boxes, `${at} moved on answering`); assert.deepEqual(after.cut, [], `${at} cuts after answering`);
    }
    await p.context().close();
  }
});
await check('lessons: nothing moves inside a part, spills or gets cut, from small phones to laptops', async () => {
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [1200, 610], [1280, 800], [1440, 1100]]) for (const theme of ['light', 'dark']) {
    const p = await open({ width, height, theme, keys: { 'olet-path-v1': { v: 2, done: 32, cur: 29, sides: { '5/4': ['hear', 'name'] }, sp: {} } } }); await mute(p);
    const where = () => p.evaluate(() => { const m = document.querySelector('main:not([hidden])'), box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v * 2) / 2).join(','); }; const work = [...document.querySelectorAll('.lcards,.choices,.tunebox,.singbox')].filter(e => !e.hidden).map(e => e.getBoundingClientRect().bottom); const info = document.querySelector('.sinfo').getBoundingClientRect(), head = document.getElementById('shead').getBoundingClientRect(); return { tall: Math.round(info.height - head.height), boxes: [...m.firstElementChild.children].filter(e => !e.hidden).map(box).join(' | '), spill: document.documentElement.scrollWidth - innerWidth, under: Math.round(Math.max(...work) - document.querySelector('.ctrlbar').getBoundingClientRect().top), cut: [...document.querySelectorAll('.ctrlbar-in:not([hidden]) .ghost, #playLabel, .parts button, .stepl, .cxcard .label, .out span, .knobs button')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()) }; });
    for (const s of [29, 31]) for (const part of s === 29 ? ['hear', 'tune', 'sing', 'name', 'melody', 'chord'] : ['tune', 'name', 'melody', 'chord']) {
      await p.evaluate(([s, part]) => { const T = xenear.rooms.path.test; if (T.P.cur !== s) T.goTo(s); T.openPart(part); }, [s, part]); const at = `${part} of stage ${s} at ${width}×${height}`, first = await where();
      assert.ok(first.spill <= 0, `${at} spills sideways`); assert.deepEqual(first.cut, [], `${at} cuts`); assert.ok(first.tall <= 1, `${at}: the words are ${first.tall}px taller than their space`); if (height > 700 || width > 900) assert.ok(first.under <= 0, `${at} goes ${first.under}px under the buttons`);
      if (part === 'hear' || part === 'sing') continue; await p.click('#play'); const live = await where(); assert.equal(live.boxes, first.boxes, `${at} moved on starting`);
      if (part === 'tune') await p.click('#play'); else await p.evaluate(() => { const R = xenear.rooms.path.test.round, tap = k => [...document.querySelectorAll('#choices .choice')].find(b => b.dataset.id === k)?.click(); if (R.key) return tap([...document.querySelectorAll('#choices .choice')].map(b => b.dataset.id).find(k => k !== R.key)); for (const k of R.ids) if (!R.done) tap(R.chord ? k : R.ids[R.found.length]); });
      const after = await where(); assert.equal(after.boxes, first.boxes, `${at} moved on answering`); assert.deepEqual(after.cut, [], `${at} cuts after answering`);
    }
    await p.context().close();
  }
});
await check('the set sheet, a Scala file and the keyboard', async () => {
  const p = await open({ hash: '#practice', width: 1000, height: 800 });
  await p.click('main:not([hidden]) .setbar'); await p.click('[data-kind=edo]'); await p.click('[data-edo="31"]'); assert.equal(await p.evaluate(() => xenear.scope.set.title), '31-EDO');
  await p.click('[data-kind=scale]'); await p.setInputFiles('#set-file', { name: 'slendro <b>.scl', mimeType: 'text/plain', buffer: Buffer.from('! x\n<img src=x onerror=alert(1)>\n 5\n!\n 240.\n 480.\n 720.\n 960.\n 2/1\n') });
  await p.waitForFunction(() => xenear.scope.set.items.length === 5); assert.equal(await p.evaluate(() => document.querySelectorAll('img').length), 0, 'a file name or title is never markup');
  await p.setInputFiles('#set-file', { name: 'bad.scl', mimeType: 'text/plain', buffer: Buffer.from('nope') }); await p.waitForSelector('.toast >> text=didn’t load');
  await p.keyboard.press('Escape'); await p.waitForTimeout(50); assert.equal(await p.evaluate(() => document.getElementById('setSheet2').classList.contains('in')), false);
  await p.keyboard.press(' '); assert.ok(await p.evaluate(() => !!xenear.rooms.practice.test.round)); await p.keyboard.press('1'); assert.ok(await p.evaluate(() => { const R = xenear.rooms.practice.test.round; return R.done || R.misses; }));
  await p.reload(); await p.waitForFunction('window.xenear'); assert.equal(await p.evaluate(() => xenear.scope.set.items.length), 5, 'the loaded scale is remembered'); await p.context().close();
});

await browser.close(); close();
if (problems.length) { console.log('Problems on the page:\n' + [...new Set(problems)].slice(0, 8).join('\n')); process.exitCode = 1; }
console.log(`${passed} passed`);
