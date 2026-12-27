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

await check('a place on the path saved before XenEar is still there', async () => {
  const p = await open({ keys: { 'olet-path-v1': { done: 8, cur: 8, sp: { 8: { ph: 2, n: 0, v: 0, run: { '7/4': 3 } } } }, 'olet-path-conf': { '5/4|6/5': 3 }, 'olet-path-set': { timbre: 'reed', duelNeed: 8 } } });
  assert.equal(await p.textContent('#pcount'), '8 / 55'); assert.match(await p.textContent('#sprog'), /Step 3.*3 \/ 15/);
  assert.equal(await p.evaluate(() => xenear.S.timbre), 'reed'); assert.equal(await p.evaluate(() => xenear.progress.covered().length), 6);
  await p.click('#openReport'); assert.match(await p.textContent('#r-pairs'), /5\/4 · 6\/5.*3×/); await p.context().close();
});

for (const acc of [1, 0.85]) await check(`the whole path can be walked at ${acc * 100}% right`, async () => {
  const p = await open(); await mute(p);
  const r = await p.evaluate(async acc => {
    const yieldNow = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }), t0 = Date.now(); let n = 0, g = 0, most = 0, off = 0;
    while (Date.now() - t0 < 100000) {
      const P = JSON.parse(localStorage.getItem('olet-path-v1') || '{"done":0,"cur":0}'); if (P.done >= 55) break;
      document.getElementById('play').click(); const R = xenear.rooms.path.test.round; if (!R || R.answered) { await yieldNow(); if (++g % 5 === 0) await new Promise(r => setTimeout(r, 1)); continue; }
      if (/step 4/i.test(document.getElementById('sprog').innerText)) most = Math.max(most, R.keys.length);
      const f = heard.map(x => x.hz).sort((a, b) => a - b), [a, b] = R.key.split('/').map(Number); if (Math.abs(1200 * Math.log2(f.at(-1) / f[0] / (a / b))) > 0.001) off++;
      let k = R.key; if (Math.random() > acc) { const o = R.keys.filter(x => x !== k); k = o[Math.floor(Math.random() * o.length)] ?? k; }
      document.querySelector(`#choices .choice[data-k="${k}"]`).click(); if (++n % 40 === 0) await yieldNow();
    }
    return { n, most, off, done: JSON.parse(localStorage.getItem('olet-path-v1')).done, covered: xenear.progress.covered().length };
  }, acc);
  console.log(`     ${r.n} answers, at most ${r.most} tiles in step 4`); assert.equal(r.done, 55); assert.equal(r.most, 8); assert.equal(r.off, 0, 'every interval sounded at its exact size'); assert.ok(r.covered >= 48); await p.context().close();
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
await check('practice: a review ends when each due ratio has been named, and a duel clears its pair', async () => {
  const past = { h: '111', n: 3, ok: 3, t: 1, box: 1, due: 1 }, p = await open({ hash: '#practice', keys: { 'nv:progress:ear': { v: 1, items: { '3/2': past, '5/4': past, '7/4': past } }, 'olet-path-conf': { '5/4|7/4': 2 }, 'olet-path-set': { duelNeed: 8 } } }); await mute(p);
  const r = await p.evaluate(async () => {
    const T = xenear.rooms.practice.test, press = () => document.getElementById('p-play').click(), tap = id => [...document.querySelectorAll('#p-choices .choice')].find(b => b.dataset.id === id).click(), out = {};
    xenear.S.goOn = false; xenear.scope.review(); let n = 0; while (xenear.progress.due().length && n < 20) { press(); const R = T.round, w = n === 0; if (w) tap(['3/2', '5/4', '7/4'].find(x => x !== R.ids[0])); if (!R.done) tap(R.ids[0]); n++; } out.rounds = n; press(); out.end = document.querySelector('#p-ring .rbig').textContent; press(); out.back = xenear.scope.set.title;
    xenear.scope.pair(['5/4', '7/4']); for (let i = 0; i < 8; i++) { press(); tap(T.round.ids[0]); } out.pairs = xenear.progress.pairs().map(x => x[0]); return out;
  });
  assert.equal(r.end, 'Done'); assert.equal(r.back, '7-odd-limit'); assert.ok(r.rounds >= 4 && r.rounds <= 5, `${r.rounds} rounds`); assert.ok(!r.pairs.includes('5/4|7/4')); await p.context().close();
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
    const where = () => p.evaluate(() => { const m = document.querySelector('main:not([hidden])'), box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v * 2) / 2).join(','); }; return { boxes: [...m.children].filter(e => !e.hidden && !e.matches('.over')).map(box).join(' | '), spill: document.documentElement.scrollWidth - innerWidth, scroll: m.scrollHeight - m.clientHeight, cut: [...document.querySelectorAll('.ctrlbar-in:not([hidden]) button, .tabs a, .setbar b, .seg.even button')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()) }; });
    for (const [room, main] of [['practice', '#p-play'], ['tune', '#t-play'], ['sing', '#s-hear']]) {
      await p.click(`#tabs [data-room=${room}]`); const at = `${room} at ${width}×${height}`, first = await where(); assert.ok(first.spill <= 0, `${at} spills sideways`); assert.ok(first.scroll <= 1 || height < 600, `${at} scrolls by ${first.scroll}`); assert.deepEqual(first.cut, [], `${at} cuts`);
      await p.click(main); const live = await where(); assert.equal(live.boxes, first.boxes, `${at} moved on starting`);
      if (room === 'practice') await p.evaluate(() => { const R = xenear.rooms.practice.test.round; [...document.querySelectorAll('#p-choices .choice')].find(b => b.dataset.id !== R.ids[0]).click(); }); else if (room === 'tune') await p.click(main);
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
