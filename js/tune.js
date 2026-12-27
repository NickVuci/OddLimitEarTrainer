// Tune: slide the upper note until the interval locks.
import { $ } from './ui.js';
import { S, remember } from './settings.js';
import { toneOf } from './sound.js';
import { activeIds } from './sets.js';
import { nearestJust } from './xen.js';
import { createRing } from './ring.js';

const CUES = { shown: 'Ratio shown', ear: 'By ear' };
const ROOT_LO = 165, ZONES = { min: 2, max: 25, start: 15 };

export function startTune({ sound, progress, scope, active }) {
  const ring = createRing($('t-ring'), { onPick: id => { if (T?.locked) play([T.root, T.root * 2 ** (set.byId.get(id).cents / 1200)]); } });
  let cue = CUES[remember.get('tuneCue', '')] ? remember.get('tuneCue') : 'shown';
  let set, T = null, held = null, helper = remember.get('helper', false), angle = 0, raf = 0, prev = 0, wait = 0, last = null;
  const session = { n: 0, sum: 0 };
  const hz = c => T.root * 2 ** (c / 1200), tone = () => toneOf(S.timbre);
  const zone = () => progress.zone[cue] ?? (progress.zone[cue] = { z: ZONES.start, run: 0 });

  function play(pair, at = 0, more = []) { stop(); return sound.play([...pair.map(f => ({ hz: f, at, dur: 1.7 })), ...more], { tone: tone() }); }
  function start() { if (held || !T || T.locked) return; held = [sound.hold(T.root, { tone: tone() }), sound.hold(hz(T.c), { tone: tone() })]; }
  function stop() { clearTimeout(wait); held?.forEach(v => v.release()); held = null; }

  function choose() {
    const ids = activeIds(set).filter(id => set.byId.get(id).cents < 2000), from = ids.filter(id => id !== last || ids.length < 2);
    const need = id => { const t = progress.data.items[id]?.tune; return !t?.n ? 3 : 1 + Math.min(3, t.err / t.n / 4); };
    let x = Math.random() * from.reduce((a, id) => a + need(id), 0); for (const id of from) { x -= need(id); if (x < 0) return last = id; } return last = from.at(-1);
  }
  function next() {
    stop(); const it = set.byId.get(set.focus && !session.n ? set.focus : choose()), z = zone().z, off = Math.max(12, z * 1.6) + Math.random() * Math.max(35, z * 3.5), root = ROOT_LO * 2 ** (Math.random() * .6);
    // the travel is lopsided at random, so its ends say nothing about where the target is
    const lo = it.cents - off - 40 - Math.random() * 180, hi = it.cents + off + 40 + Math.random() * 180;
    T = { it, root, z, c: it.cents + (Math.random() < .5 ? -off : off), lo, hi, locked: false, helped: helper };
    ring.show(set, []); words(); bar();
    if (cue === 'ear') hearTarget(); else start();
  }
  function hearTarget() { if (!T) return; const d = play([T.root, hz(T.it.cents)]); if (!T.locked) wait = setTimeout(start, d * 1000 + 120); }
  function words() {
    if (!T) return ring.say({ top: 'Tune', big: '', line1: cue === 'ear' ? 'Hear it, then match it' : 'Slide until the wobble stops', line2: 'Locked notes fuse into one' });
    const i = T.it; if (cue === 'ear') return ring.say({ top: 'Match what you heard', big: '?', line1: '', line2: '' });
    ring.say({ top: 'Tune', big: i.label, line1: i.name || '', line2: i.just ? '' : 'Match the target' });
  }
  function move(d) {
    if (!T || T.locked) return; start(); T.c = Math.max(T.lo, Math.min(T.hi, T.c + d)); held?.[1].retune(hz(T.c)); dial();
  }

  function lock() {
    if (!T || T.locked) return; stop(); T.locked = true;
    const err = T.c - T.it.cents, a = Math.abs(err), ok = a <= T.z, Z = zone(), i = T.it, side = err > 0 ? 'sharp' : 'flat';
    if (!T.helped) { progress.tuned(i.id, err); session.n++; session.sum += a; Z.run = ok ? Math.max(0, Z.run) + 1 : Math.min(0, Z.run) - 1; if (Z.run >= 3) { Z.z = Math.max(ZONES.min, Z.z * .75); Z.run = 0; } else if (Z.run <= -2) { Z.z = Math.min(ZONES.max, Z.z * 1.35); Z.run = 0; } progress.save(); }
    if (S.sfx) sound.chime(ok ? (a <= .5 ? 'level' : 'lock') : 'miss');
    ring.show(set, activeIds(set)); ring.mark({ [i.id]: 'right' }); ring.zone(i.cents, T.z); ring.hand(T.c, ok);
    const n = nearestJust(T.c), stray = !ok && n.key !== i.label ? `You landed by ${n.key}` : a < .05 ? 'Dead on' : `${a.toFixed(1)}¢ ${side}`;
    ring.say({ top: `<i class="verdict ${ok ? 'ok' : 'no'}">${ok ? a <= .5 ? 'Exact.' : 'Locked.' : 'Outside.'}</i>`, big: `${err >= 0 ? '+' : '−'}${a.toFixed(1)}¢`, line1: `${i.label}${i.name ? `, ${i.name}` : ''}`, line2: T.helped ? 'Wheel on, so not scored' : stray, tone: ok ? 'ok' : 'no' });
    angle = 0; bar();
  }
  function bar() {
    const live = T && !T.locked, Z = zone();
    $('t-playLabel').textContent = live ? 'Lock in' : T ? 'Next' : 'Start'; $('t-play').classList.toggle('next', !!T?.locked && Math.abs(T.c - T.it.cents) <= T.z);
    $('t-left').textContent = T?.locked ? 'Compare' : 'Target'; $('t-left').disabled = !T;
    $('t-helper').setAttribute('aria-pressed', String(helper)); $('t-dial').classList.toggle('off', !live); document.querySelectorAll('#t-fine button').forEach(b => { b.disabled = !live; });
    $('t-count').innerHTML = `Zone <b>±${Z.z.toFixed(Z.z < 10 ? 1 : 0)}¢</b>`; $('t-fill').style.width = `${Math.max(0, (ZONES.max - Z.z) / (ZONES.max - ZONES.min)) * 100}%`;
    $('t-score').textContent = session.n ? `average ${(session.sum / session.n).toFixed(1)}¢` : ''; dial();
  }
  /** The ruler slides under a fixed mark. It has no numbers, so it can't be read. */
  function dial() { $('t-ruler').style.backgroundPositionX = `calc(50% + ${(-(T?.c ?? 0) * 3).toFixed(2)}px)`; $('t-dial').setAttribute('aria-valuetext', T?.locked ? `${(T.c - T.it.cents).toFixed(1)} cents from the target` : 'Upper note'); }

  // the strobe turns one mark per beat, clockwise when sharp, and stands still at the exact interval
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now;
    if (!helper || !T || T.locked) return ring.strobe(null);
    const j = T.it.just, beat = j ? j.d * hz(T.c) - j.n * T.root : hz(T.c) - hz(T.it.cents);
    angle = (angle + Math.max(-9, Math.min(9, beat)) * 30 * dt) % 360; ring.strobe(angle);
    const b = Math.abs(beat), line = b < .1 ? 'Still' : `${b > 0 && beat > 0 ? 'Sharp' : 'Flat'}, ${b < 10 ? b.toFixed(1) : Math.round(b)} ${j ? 'beats a second' : 'Hz off'}`;
    if (line !== loop.said) { loop.said = line; $('t-ring').querySelector('.rline2').textContent = line; }
  }

  /* ---- the dial: drag anywhere on it, slowly for fine work ---- */
  const dialEl = $('t-dial'); let drag = null;
  dialEl.addEventListener('pointerdown', e => { if (!T || T.locked) return; drag = { x: e.clientX, t: e.timeStamp }; dialEl.setPointerCapture(e.pointerId); start(); });
  dialEl.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, v = Math.abs(dx) / Math.max(4, e.timeStamp - drag.t); drag = { x: e.clientX, t: e.timeStamp }; move(-dx * Math.min(1, .1 + v * .5)); });
  ['pointerup', 'pointercancel'].forEach(t => dialEl.addEventListener(t, () => { drag = null; }));
  dialEl.addEventListener('wheel', e => { e.preventDefault(); move(Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? .1 : .5)); }, { passive: false });
  $('t-fine').addEventListener('click', e => { const b = e.target.closest('button'); if (b) move(+b.dataset.n); });
  document.addEventListener('keydown', e => {
    if (!active() || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); move(d * (e.shiftKey ? .1 : 1)); } else if (e.key === ' ') { e.preventDefault(); main(); } else if (/^[hr]$/i.test(e.key)) $('t-left').click();
  });

  const main = () => T && !T.locked ? lock() : next();
  $('t-play').addEventListener('click', main);
  $('t-left').addEventListener('click', () => { if (!T) return; if (!T.locked) return hearTarget(); play([T.root, hz(T.c)], 0, [T.root, hz(T.it.cents)].map(f => ({ hz: f, at: 2, dur: 1.8 }))); });
  $('t-helper').addEventListener('click', () => { helper = !helper; remember.set('helper', helper); if (T && !T.locked) { T.helped ||= helper; if (!helper) { loop.said = null; words(); } } bar(); });
  $('t-cue').innerHTML = Object.entries(CUES).map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
  const mark = () => $('t-cue').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cue)));
  $('t-cue').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cue = b.dataset.v; remember.set('tuneCue', cue); mark(); reset(); });
  function reset() { stop(); sound.stop(); T = null; ring.show(set, activeIds(set)); words(); bar(); }
  function load() { set = scope.set; last = null; session.n = session.sum = 0; reset(); }
  mark(); scope.onChange(() => { if (active()) load(); });

  return {
    enter() { if (set !== scope.set) load(); else bar(); prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    leave() { cancelAnimationFrame(raf); stop(); if (T && !T.locked) { T = null; } sound.stop(); if (set) { words(); ring.show(set, activeIds(set)); if (T) T = null; bar(); words(); } },
    options() {}, test: { get T() { return T; } },
  };
}
