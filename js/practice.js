// Open practice: name what you hear, in any set of intervals.
import { $, toast } from './ui.js';
import { S, playbacks, pickPlayback, PLAYBACK, remember } from './settings.js';
import { TONES, toneOf } from './sound.js';
import { activeIds, under } from './sets.js';
import { chordRatio, signed } from './xen.js';
import { createRing, drawTiles } from './ring.js';

const ASKS = { interval: 'Interval', melody: 'Melody', chord: 'Chord', compare: 'Compare' };
const pick = a => a[Math.floor(Math.random() * a.length)];
function weighted(list, w) { const sum = list.reduce((a, x) => a + w(x), 0); let x = Math.random() * sum; for (const i of list) { x -= w(i); if (x < 0) return i; } return list[list.length - 1]; }
const shuffled = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function startPractice({ sound, progress, scope, active }) {
  const ring = createRing($('p-ring'), { onPick: id => tap(id) });
  let ask = ASKS[remember.get('ask', '')] ? remember.get('ask') : 'interval';
  let size = { melody: 2, chord: 2, ...remember.get('size', {}) }, form = { melody: 0, chord: 0 };
  let set, pool = [], R = null, last = [], streak = 0, fresh = null, drone = null, timer = 0, session = { n: 0, ok: 0 }, begun = false, entered = false;
  const item = id => set.byId.get(id), centsOf = id => item(id)?.cents ?? 0;
  const special = () => ['review', 'pair'].includes(set.spec.name) ? set.spec.name : null;   // these two run by their own rules

  /** What can be asked now. A new set starts with three and brings in the next once these are solid. */
  function inPlay() {
    const on = activeIds(set);
    if (set.spec.kind === 'list' || S.pAll) return on;
    const was = progress.grow[set.id] ?? 3; let n = Math.min(on.length, Math.max(3, was));
    while (n < on.length && on.slice(0, n).every(progress.known)) n++;
    if (n !== was) { progress.grow[set.id] = n; progress.save(); }
    return on.slice(0, n);
  }
  const targets = () => special() === 'review' ? pool.filter(id => progress.due().includes(id)) : pool;

  function chooseTarget() {
    const t = targets(), ban = last.length >= 2 && last.at(-1) === last.at(-2) ? last.at(-1) : null;
    const from = t.filter(id => id !== ban && (t.length < 4 || id !== last.at(-1)));
    const id = weighted(from.length ? from : t, special() === 'pair' ? () => 1 : progress.need);
    last = [...last.slice(-3), id];
    return id;
  }
  /** The tiles for a round: everything in play, or the target among its neighbours, its mix-ups and a few others. */
  function chooseTiles(need) {
    const cap = Math.max(need.length + 2, S.nch === 'auto' ? 8 : S.nch === 'all' ? Infinity : +S.nch);
    if (pool.length <= cap) return pool;
    const out = new Set(need), others = pool.filter(id => !out.has(id)), t = need[0];
    const mixed = id => progress.pairCount(progress.pairKey(t, id, centsOf));
    others.filter(mixed).sort((a, b) => mixed(b) - mixed(a)).slice(0, 2).forEach(id => out.add(id));
    [...others].sort((a, b) => Math.abs(centsOf(a) - centsOf(t)) - Math.abs(centsOf(b) - centsOf(t))).slice(0, Math.ceil((cap - 1) / 2)).forEach(id => out.size < cap && out.add(id));
    shuffled(others).forEach(id => out.size < cap && out.add(id));
    return [...out];
  }

  /* ---- sound ---- */
  let lastRoot = 0;
  const DRONE_HZ = 196;
  function newRoot() {
    if (drone) return DRONE_HZ;
    if (S.pSameRoot) return 220;
    let r, k = 0; do r = 130 * 2 ** (Math.random() * 1.2); while (lastRoot && Math.abs(1200 * Math.log2(r / lastRoot)) < 150 && ++k < 20);
    return lastRoot = r;
  }
  const up = (root, c) => root * 2 ** (c / 1200);
  function intervalNotes(c, root, mode, t = 0) {
    const hi = up(root, c);
    if (drone) return [{ hz: hi, at: t, dur: 1.7 }];   // the root is already sounding
    if (mode === 'mel') return [{ hz: root, at: t, dur: .85 }, { hz: hi, at: t + .9, dur: .95 }];
    if (mode === 'down') return [{ hz: hi, at: t, dur: .85 }, { hz: root, at: t + .9, dur: .95 }];
    return [{ hz: root, at: t, dur: 1.8 }, { hz: hi, at: t, dur: 1.8 }];
  }
  function send(notes) {
    const len = sound.play(notes, { tone: R?.tone ?? toneOf(S.timbre) });
    const b = $('p-play'); b.classList.add('playing'); clearTimeout(send.t); send.t = setTimeout(() => b.classList.remove('playing'), len * 1000);
    return len;
  }
  function soundRound() {
    const { root, mode, ids } = R;
    if (R.ask === 'interval') return send(intervalNotes(centsOf(ids[0]), root, mode));
    if (R.ask === 'melody') return send([...(drone ? [] : [{ hz: root, at: 0, dur: .75 }]), ...ids.map((id, i) => ({ hz: up(root, centsOf(id)), at: (i + (drone ? 0 : 1)) * .7, dur: i === ids.length - 1 ? 1.1 : .75 }))]);
    if (R.ask === 'chord') { const g = Math.min(1, 1.9 / (ids.length + 1)); return send([...(drone ? [] : [{ hz: root, at: 0, dur: 2.6, gain: g }]), ...ids.map(id => ({ hz: up(root, centsOf(id)), at: 0, dur: 2.6, gain: g }))]); }
    return send([...intervalNotes(R.sizes[0], root, mode), ...intervalNotes(R.sizes[1], root, mode, 2.3)]);
  }
  const hear = id => send(intervalNotes(centsOf(id), R?.root ?? (hear.root ??= newRoot()), R?.mode ?? pickPlayback()));

  /* ---- a round ---- */
  function next() {
    clearTimeout(timer); $('p-suggest').hidden = true;
    pool = inPlay(); begun = true;
    if (special() === 'review' && !targets().length) return finishReview();
    if (fresh) return introduce();
    const base = { ask, root: newRoot(), mode: pickPlayback(), tone: S.vTone ? pick(Object.keys(TONES)) : toneOf(S.timbre), misses: 0, done: false };
    if (ask === 'compare') {
      const a = progress.acuity.d ?? 80, c = centsOf(chooseTarget()), wide = Math.random() < .5 ? 0 : 1, sizes = wide ? [c, c + a] : [c + a, c];
      R = { ...base, ids: [], gap: a, sizes, answer: wide };
      drawTiles($('p-choices'), ['First', 'Second'].map((label, i) => ({ id: String(i), label, sub: 'is wider', prime: 0 })), { wide: true });
    } else {
      const n = ask === 'interval' ? 1 : Math.min(size[ask], ask === 'chord' ? pool.length : 6);
      const ids = ask === 'interval' ? [chooseTarget()] : ask === 'melody' ? melody(n) : chord(n);
      R = { ...base, ids, found: [] };
      tiles(chooseTiles([...new Set(ids)]));
    }
    ring.show(set, ask === 'compare' ? activeIds(set) : pool); sayLive(); bar(); soundRound();
  }
  function melody(n) { const out = []; while (out.length < n) { const id = weighted(pool, i => i === out.at(-1) ? 0.05 : progress.need(i)); if (id !== out.at(-1) || pool.length < 2) out.push(id); } return out; }
  /** A chord above the root: notes at least a small step apart, leaning toward simple ones when the ratios are just. */
  function chord(n) {
    const from = pool.filter(id => !item(id).period), src = from.length > n ? from : pool; let best = null, bestScore = Infinity;
    for (let k = 0; k < 10; k++) {
      const ids = shuffled(src).slice(0, n).sort((a, b) => centsOf(a) - centsOf(b)), steps = ids.map((id, i) => centsOf(id) - (i ? centsOf(ids[i - 1]) : 0));
      const crowd = steps.filter(x => x < 90).length * 6, whole = set.just ? Math.log2(+(chordRatio(ids.map(id => item(id).just), 1e6) ?? '1e6').split(':').at(-1)) : 0;
      const score = crowd + whole - ids.reduce((a, id) => a + progress.need(id), 0) + Math.random() * 5;
      if (score < bestScore) { bestScore = score; best = ids; }
    }
    return best;
  }
  const tiles = (ids, idle) => drawTiles($('p-choices'), [...ids].sort((a, b) => centsOf(a) - centsOf(b)).map(id => ({ ...item(id), sub: under(item(id)) })), { idle });

  /** A newcomer is heard and named before it is asked. */
  function introduce() {
    const id = fresh; fresh = null; R = null; pool = inPlay();
    ring.show(set, pool); ring.mark({ [id]: 'lit' }); tiles(pool, true);
    ring.say({ top: 'New in play', big: item(id).label, line1: item(id).name || `${item(id).cents.toFixed(1)}¢`, line2: 'Heard rising, then together' });
    const root = newRoot(); hear.root = root;
    send([...intervalNotes(centsOf(id), root, 'mel'), ...intervalNotes(centsOf(id), root, 'harm', 2)]); bar();
  }

  function tap(id) {
    if (!R || R.done) { if (R?.ask === 'compare' && R.done) { send(intervalNotes(R.sizes[+id], R.root, R.mode)); return; } if (item(id)) hear(id); return; }
    if (R.ask === 'compare') return judgeCompare(+id);
    const want = R.ask === 'chord' ? R.ids.filter(x => !R.found.includes(x)) : [R.ids[R.found.length]];
    const tile = [...$('p-choices').querySelectorAll('.choice')].find(b => b.dataset.id === id);
    if (!tile) return;
    if (R.ask === 'chord' && R.found.includes(id)) return;
    const right = want.includes(id), real = right ? id : R.ask === 'chord' ? nearest(want, id) : want[0];
    progress.named(real, right);
    if (!right) {
      R.misses++; R.said = id; tile.classList.add('wrong', 'shake');
      const n = progress.mixUp(progress.pairKey(real, id, centsOf)); if (n >= 2 && special() !== 'pair') R.suggest = [real, id, n];
      if (R.ask !== 'chord') R.found.push(want[0]);   // the missed note is filled in and the melody goes on
    } else { R.found.push(id); if (R.ask !== 'melody') tile.classList.add('right'); }
    if (R.found.length < R.ids.length) { if (R.ask === 'melody') { clearTimeout(tap.t); tap.t = setTimeout(() => tile.classList.remove('wrong', 'shake'), 500); } if (S.sfx && !right) sound.chime('miss'); sayLive(); return; }
    finish();
  }
  const nearest = (ids, id) => ids.reduce((b, x) => Math.abs(centsOf(x) - centsOf(id)) < Math.abs(centsOf(b) - centsOf(id)) ? x : b);

  function finish() {
    R.done = true; const ok = !R.misses; streak = ok ? streak + 1 : 0; session.n++; if (ok) session.ok++;
    if (S.sfx) sound.chime(ok ? 'ok' : 'miss');
    const box = $('p-choices');
    box.querySelectorAll('.choice').forEach(b => { b.classList.add('done'); b.classList.toggle('right', R.ids.includes(b.dataset.id)); });
    const marks = Object.fromEntries(R.ids.map(id => [id, 'right'])); if (!ok && R.said && !R.ids.includes(R.said)) marks[R.said] = 'wrong';
    ring.mark(marks); sayResult(ok);
    if (R.ask !== 'interval') {   // longer or fuller after three clean rounds, shorter after two that weren't
      const k = R.ask; form[k] = ok ? Math.max(1, form[k] + 1) : Math.min(-1, form[k] - 1);
      if (form[k] >= 3 && size[k] < (k === 'melody' ? 6 : 4)) { size[k]++; form[k] = 0; } else if (form[k] <= -2 && size[k] > 2) { size[k]--; form[k] = 0; }
      remember.set('size', size);
    }
    const before = pool.length; pool = inPlay(); if (pool.length > before && R.ask === 'interval') fresh = pool[before];
    if (special() === 'pair' && streak >= S.duelNeed) return finishPair();
    if (R.suggest) offerPair(...R.suggest);
    bar(); if (ok && S.goOn) timer = setTimeout(() => active() && next(), R.ask === 'interval' ? 1250 : 1900);
  }
  function judgeCompare(i) {
    const ok = i === R.answer, a = progress.acuity; R.done = true; session.n++; if (ok) session.ok++; streak = ok ? streak + 1 : 0;
    a.run = ok ? (a.run ?? 0) + 1 : 0; a.d ??= 80;
    if (ok && a.run >= 2) { a.best = Math.min(a.best ?? Infinity, R.gap); a.d = Math.max(1, R.gap * .7); a.run = 0; } else if (!ok) a.d = Math.min(200, R.gap * 1.4);
    progress.save(); if (S.sfx) sound.chime(ok ? 'ok' : 'miss');
    $('p-choices').querySelectorAll('.choice').forEach((b, k) => { b.classList.add('done'); if (k === R.answer) b.classList.add('right'); else if (!ok) b.classList.add('wrong'); });
    ring.gap(...[...R.sizes].sort((x, y) => x - y));
    ring.say({ top: verdict(ok), big: `${R.gap.toFixed(R.gap < 10 ? 1 : 0)}¢`, line1: `The ${R.answer ? 'second' : 'first'} was wider`, line2: a.best ? `Finest so far ${a.best.toFixed(1)}¢` : 'Two in a row brings them closer', tone: ok ? 'ok' : 'no' });
    bar(); if (ok && S.goOn) timer = setTimeout(() => active() && next(), 1250);
  }

  /* ---- words ---- */
  const verdict = ok => `<i class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Correct.' : 'Not quite.'}</i>`;
  function sayLive() {
    const how = drone ? 'over the drone' : PLAYBACK[R.mode];
    if (R.ask === 'interval') return ring.say({ top: how, big: '?', line1: S.vTone ? `${TONES[R.tone].name} tone` : '' });
    if (R.ask === 'compare') return ring.say({ top: 'Two intervals', big: '?', line1: 'Which is wider?', line2: `${R.gap.toFixed(R.gap < 10 ? 1 : 0)}¢ apart` });
    const slots = R.ask === 'melody' ? R.ids.map((id, i) => i < R.found.length ? item(id).label : '?') : [...R.found].sort((a, b) => centsOf(a) - centsOf(b)).map(id => item(id).label).concat(R.ids.slice(R.found.length).map(() => '?'));
    ring.say({ top: R.ask === 'melody' ? 'Tap the notes in order' : 'Tap every note', big: slots.map(s => `<em>${s}</em>`).join(''), line1: `${R.ids.length} notes${R.ask === 'chord' ? ' and the root' : ' after the root'}` });
  }
  function sayResult(ok) {
    if (R.ask === 'interval') {
      const i = item(R.ids[0]), said = !ok && item(R.said), d = said ? said.cents - i.cents : 0;
      if (said) ring.gap(...[i.cents, said.cents].sort((a, b) => a - b));
      return ring.say({ top: verdict(ok), big: i.label, line1: i.name || `${i.cents.toFixed(1)}¢`, line2: said ? `You said ${said.label} (${signed(d, 1)})` : i.near ? `≈ ${i.near.key}, ${i.near.dev >= 0 ? '+' : '−'}${Math.abs(i.near.dev).toFixed(1)}¢` : `${i.cents.toFixed(2)}¢`, tone: ok ? 'ok' : 'no' });
    }
    const whole = R.ask === 'chord' && set.just ? chordRatio(R.ids.map(id => item(id).just), 120) : null;
    ring.say({ top: verdict(ok), big: R.ids.map(id => `<em>${item(id).label}</em>`).join(''), line1: whole ?? (ok ? '' : `${R.misses} ${R.misses === 1 ? 'miss' : 'misses'}`), line2: 'Tap a tile to hear it again', tone: ok ? 'ok' : 'no' });
  }
  function bar() {
    const live = R && !R.done, on = activeIds(set).length, sp = special();
    $('p-playLabel').textContent = live ? 'Replay' : begun ? 'Next' : 'Play'; $('p-play').classList.toggle('next', !!R?.done && !R.misses);
    $('p-left').textContent = R?.done && R.said ? 'Hear both' : 'Root';
    $('p-count').innerHTML = sp === 'pair' ? `<b>${Math.min(streak, S.duelNeed)}</b> of ${S.duelNeed} in a row` : sp === 'review' ? `<b>${targets().length}</b> left to review`
      : ask === 'compare' ? `<b>${(progress.acuity.d ?? 80).toFixed(0)}¢</b> apart` : ask !== 'interval' ? `<b>${size[ask]}</b> notes at a time` : `<b>${pool.length}</b> of ${on} in play`;
    $('p-fill').style.width = `${(sp === 'pair' ? streak / S.duelNeed : ask === 'interval' ? pool.filter(progress.known).length / on : ask === 'compare' ? 1 - Math.log2(progress.acuity.d ?? 80) / Math.log2(200) : (size[ask] - 1) / 5) * 100}%`;
    $('p-score').textContent = session.n ? `${session.ok} / ${session.n}` : '';
  }

  /* ---- pairs and reviews ---- */
  function offerPair(a, b, n) {
    $('p-suggestText').innerHTML = `<span class="m">${item(a).label}</span> and <span class="m">${item(b).label}</span> mixed up ${n === 2 ? 'twice' : `${n} times`}.`;
    $('p-suggest').hidden = false; $('p-suggestGo').onclick = () => scope.pair([a, b]);
  }
  function finishPair() {
    const [a, b] = set.items; progress.clearPair(progress.pairKey(a.id, b.id, centsOf)); if (S.sfx) setTimeout(() => sound.chime('level'), 380);
    toast(`${a.label} and ${b.label}`, `${S.duelNeed} right in a row. The pair is off your list.`); streak = 0; bar();
    timer = setTimeout(() => scope.back(), 1600);
  }
  function finishReview() {
    R = null; ring.show(set, []); ring.say({ top: 'Review', big: 'Done', line1: 'Nothing else is due', line2: 'Each one comes back later, further apart' });
    $('p-choices').innerHTML = ''; if (S.sfx) sound.chime('level'); $('p-playLabel').textContent = 'Back to practice'; $('p-count').textContent = 'Nothing left to review'; begun = 'over';
  }

  /* ---- the room ---- */
  function load() {
    clearTimeout(timer); set = scope.set; R = null; fresh = null; last = []; streak = 0; begun = false; session = { n: 0, ok: 0 }; hear.root = null; $('p-suggest').hidden = true;
    if (special()) { ask = 'interval'; markAsk(); }
    pool = inPlay(); ring.show(set, pool); idle();
  }
  function idle() {
    if (ask === 'compare') $('p-choices').innerHTML = ''; else tiles(chooseTiles([pool[0]]), true);
    const say = { interval: ['Name what you hear', 'Tap a tile to hear it first'], melody: ['Name each note', 'It starts on the root'], chord: ['Name every note', 'The root is always there'], compare: ['Which is wider?', 'The gap closes as you get them right'] }[ask];
    ring.say({ top: ASKS[ask], big: '', line1: say[0], line2: say[1] }); bar();
  }
  function setDrone(on) {
    if (on && !drone) drone = sound.hold(DRONE_HZ, { tone: toneOf(S.timbre), gain: .55, group: 'drone' }); else if (!on && drone) { drone.release(); drone = null; }
    $('p-drone').setAttribute('aria-pressed', String(!!drone));
  }
  const markAsk = () => $('p-ask').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.v === ask)); b.disabled = !!special() && b.dataset.v !== 'interval'; });
  const go = () => { if (begun === 'over') return scope.back(); if (R && !R.done) return soundRound(); next(); };

  $('p-ask').innerHTML = Object.entries(ASKS).map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
  $('p-ask').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; clearTimeout(timer); sound.stopNotes(); ask = b.dataset.v; remember.set('ask', ask); R = null; begun = false; streak = 0; markAsk(); pool = inPlay(); ring.show(set, pool); idle(); });
  $('p-choices').addEventListener('click', e => { const b = e.target.closest('.choice'); if (b) tap(b.dataset.id); });
  $('p-play').addEventListener('click', go);
  $('p-left').addEventListener('click', () => {
    if (R?.done && R.said) { const c = R.ids.length === 1 ? R.ids[0] : nearest(R.ids, R.said); clearTimeout(timer); return send([...intervalNotes(centsOf(c), R.root, 'harm'), ...intervalNotes(centsOf(R.said), R.root, 'harm', 2.1)]); }
    send([{ hz: R?.root ?? (hear.root ??= newRoot()), at: 0, dur: 1.4 }]);
  });
  $('p-drone').addEventListener('click', () => { clearTimeout(timer); sound.stopNotes(); setDrone(!drone); hear.root = null; if (R && !R.done) { R.root = newRoot(); sayLive(); } });
  $('p-suggestNo').addEventListener('click', () => { $('p-suggest').hidden = true; });
  document.addEventListener('keydown', e => {
    if (!active() || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); go(); }
    else if (e.key === 'r' || e.key === 'R') $('p-left').click();
    else if (+e.key >= 1 && +e.key <= 9) $('p-choices').querySelectorAll('.choice')[+e.key - 1]?.click();
  });
  addEventListener('resize', () => { clearTimeout(startPractice.t); startPractice.t = setTimeout(() => { if (active() && !R && ask !== 'compare') idle(); }, 120); });
  set = scope.set; markAsk(); scope.onChange(() => { if (active()) load(); });

  return { enter() { if (set !== scope.set || !entered) { entered = true; load(); } else if (!R) { pool = inPlay(); ring.play(pool); idle(); } }, leave() { clearTimeout(timer); setDrone(false); sound.stop(); }, options() { if (!R) idle(); }, test: { get round() { return R; }, get pool() { return pool; } } };
}
