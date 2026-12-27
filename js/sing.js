// Sing: hear an interval (or only its root), then find the upper note with your voice. Any octave counts.
import { $ } from './ui.js';
import { S, saveS, remember, SING_ROOTS, SING_ZONES } from './settings.js';
import { toneOf } from './sound.js';
import { activeIds } from './sets.js';
import { createTracker, createMic, gateLevel } from './tracker.js';
import { createRing, primeVar } from './ring.js';

const CUES = { hear: 'Hear it first', root: 'From the root', free: 'Free' };
const wrap = c => ((c % 1200) + 1200) % 1200;
const diff = (a, b) => { let d = wrap(a - b); if (d >= 600) d -= 1200; return d; };
const sgn = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(0)}¢`;
const HOLD = 900;   // ms in the zone that count as a match

export function startSing({ sound, progress, scope, active }) {
  const ring = createRing($('s-ring'), { onPick: id => { if (cue !== 'free') { pinned = id; aim(id); hear(); } } });
  const tracker = createTracker({ gateBase: () => gateLevel(S.gate) });
  const mic = createMic({ onLost: () => { micBar(); note('The microphone was disconnected. Start it to sing again.'); } });
  let cue = CUES[remember.get('cue', '')] ? remember.get('cue') : 'hear';
  let set, ids = [], target = null, pinned = null, drone = null, raf = 0, prev = 0, last = null, advance = 0;
  let hold = 0, errSum = 0, errN = 0, armed = true, blocked = 0, paused = 0, lastVoice = 0, wordsAt = 0, vw = [], trail = [];
  const item = id => set.byId.get(id), fold = id => wrap(item(id).cents), rootHz = () => +S.sgRoot;
  const rootName = () => SING_ROOTS.find(([hz]) => hz === rootHz())[1];

  function choose() {
    if (pinned) return pinned;
    const from = ids.filter(id => id !== target || ids.length < 2);
    const need = id => { const s = progress.data.items[id]?.sing; return !s?.n ? 3 : 1 + Math.min(3, s.err / s.n / 5); };
    let x = Math.random() * from.reduce((a, id) => a + need(id), 0); for (const id of from) { x -= need(id); if (x < 0) return id; } return from.at(-1);
  }
  function aim(id) {
    target = id; hold = errSum = errN = 0; armed = true; ring.show(set, ids); ring.hand(null);
    if (id) { ring.mark({ [id]: 'target' }); ring.zone(fold(id), S.sgTol); }
    words();
  }
  function words() {
    if (cue === 'free') return ring.say({ top: 'Sing anything', big: '', line1: 'The nearest interval lights up', line2: `Root ${rootName()}` });
    const i = item(target), r = progress.data.items[target]?.sing;
    ring.say({ top: 'Sing', big: i.label, line1: i.name || `${i.cents.toFixed(1)}¢`, line2: r?.n ? `Matched ${r.n}×, ±${(r.err / r.n).toFixed(1)}¢` : `${i.cents.toFixed(1)}¢ above ${rootName()}` });
  }
  const note = t => { $('s-note').innerHTML = t; };

  /* ---- sound ---- */
  function hear() {
    const r = rootHz(), notes = [{ hz: r, at: 0, dur: 1.7 }];
    if (cue !== 'free' && target) notes.push({ hz: r * 2 ** (item(target).cents / 1200), at: 0, dur: 1.7 });
    blocked = performance.now() + sound.play(notes, { tone: toneOf(S.timbre) }) * 1000 + 450;
  }
  const giveRoot = () => { blocked = performance.now() + sound.play([{ hz: rootHz(), at: 0, dur: 1.4 }], { tone: toneOf(S.timbre) }) * 1000 + 350; };
  function next() { clearTimeout(advance); pinned = null; aim(choose()); if (cue === 'hear') hear(); else giveRoot(); }
  function setDrone(on) {
    if (on && !drone) drone = sound.hold(rootHz(), { tone: toneOf(S.timbre), gain: .5, group: 'drone' }); else if (!on && drone) { drone.release(); drone = null; }
    blocked = Math.max(blocked, performance.now() + 600); $('s-drone').setAttribute('aria-pressed', String(!!drone));
  }

  /* ---- microphone ---- */
  const HELP = {
    NotAllowedError: '<b>The microphone is blocked.</b> Allow it for this page in your browser, then try again. The other rooms work without it.',
    other: '<b>No microphone is available here.</b> Check the device, and open the page over HTTPS. The other rooms work without it.',
  };
  function micBar() { const b = $('s-mic'); $('s-micLabel').textContent = mic.on ? (cue === 'free' ? 'Stop' : 'Next') : 'Start mic'; b.classList.toggle('live', mic.on); $('s-stop').hidden = !mic.on; if (!mic.on) { $('s-lvl').style.width = '0'; ring.hand(null); read('', ''); } }
  async function micOn() {
    const b = $('s-mic'); b.disabled = true; $('s-micLabel').textContent = 'Connecting';
    try {
      sound.wake().catch(() => {});
      if (await mic.start({ noise: S.noise })) { tracker.reset(); trail = []; vw = []; hold = 0; note('Headphones keep the drone out of the microphone. <button type="button" class="linkish" id="s-quiet">Has the app gone quiet?</button>'); if (cue === 'hear') hear(); else if (cue === 'root') giveRoot(); }
    } catch (e) { note(HELP[e?.name] ?? HELP.other); }
    b.disabled = false; micBar();
  }
  const micOff = () => { mic.stop(); tracker.reset(); micBar(); };
  const read = (you, dir) => { $('s-you').textContent = you || 'You: —'; $('s-dir').textContent = dir || (mic.on ? 'Listening for your voice' : 'Microphone off'); };

  function matched(now) {
    const e = errN ? errSum / errN : 0; progress.sung(target, e); if (S.sfx) sound.chime('lock');
    hold = errSum = errN = 0; paused = now + 1600; blocked = now + 700; armed = false;   // sing again only after leaving the pitch
    ring.mark({ [target]: 'right' }); const i = item(target);
    ring.say({ top: '<i class="verdict ok">Matched.</i>', big: i.label, line1: `${sgn(e)} on average`, line2: pinned ? 'Again, or press Next' : i.name || '', tone: 'ok' });
    clearTimeout(advance); advance = setTimeout(() => { if (!active() || !mic.on) return; if (pinned) { ring.mark({ [target]: 'target' }); words(); } else next(); }, 1700);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(100, now - prev); prev = now; let cur = null;
    const r = mic.read(tracker, now, rootHz());
    if (r) {
      $('s-lvl').style.width = `${Math.min(100, Math.max(0, (20 * Math.log10(Math.max(r.rms, 1e-6)) + 65) * 2.5))}%`;
      if (r.c !== null) {
        // the trace is the live pitch; the meter and the score use a 320 ms average, so vibrato doesn't wobble the verdict
        if (vw.length && Math.abs(r.c - vw.at(-1).c) > 120) vw = [];
        vw.push({ t: now, c: r.c }); while (now - vw[0].t > 320) vw.shift();
        const c = wrap(vw.reduce((a, p) => a + p.c, 0) / vw.length);
        let near = null, nd = Math.abs(diff(c, 0)); for (const id of ids) { const d = Math.abs(diff(c, fold(id))); if (d < nd) { nd = d; near = id; } }
        const dev = cue === 'free' ? diff(c, near ? fold(near) : 0) : diff(c, fold(target)), ok = Math.abs(dev) <= S.sgTol;
        cur = { near, ok }; trail.push({ t: now, c: wrap(r.c), ok });
        ring.hand(c, ok); needle(dev, ok);
        if (now - wordsAt > 110) {
          wordsAt = now;
          if (cue === 'free') { const i = near && item(near); if (near !== last) { last = near; ring.mark(near ? { [near]: 'lit' } : {}); } ring.say({ top: 'Nearest', big: i ? i.label : '1/1', line1: i ? i.name : 'the root', line2: sgn(dev), tone: ok ? 'ok' : '' }); read(`You: ${Math.round(c)}¢`, ok ? 'In tune' : dev > 0 ? 'A little high' : 'A little low'); }
          else read(`You: ${Math.round(c)}¢${near && near !== target && nd <= 40 ? ` · near ${item(near).label}` : ''}`, now < paused ? 'Matched' : now < blocked ? 'Listen first, then sing' : ok ? 'In tune, hold it' : `${sgn(dev)} · sing ${dev > 0 ? 'lower' : 'higher'}`);
        }
        if (cue !== 'free') {
          if (!ok && now > paused) armed = true;
          if (now > paused && armed) {
            if (now < blocked) hold = errSum = errN = 0;
            else if (ok) { hold += dt; errSum += dev; errN++; } else { hold = Math.max(0, hold - dt * 1.5); if (!hold) errSum = errN = 0; }   // drain rather than drop: one wobble doesn't cost the hold
            if (hold >= HOLD) matched(now);
          }
        }
        lastVoice = now;
      } else if (now - lastVoice > 300) {
        needle(null); ring.hand(null); if (now > paused) armed = true;
        if (now - wordsAt > 110) { wordsAt = now; read('', ''); }
        hold = Math.max(0, hold - dt * 1.5); if (!hold) errSum = errN = 0;
      }
    }
    ring.hold(cue === 'free' ? null : fold(target), hold / HOLD); trace(now, cur);
  }
  function needle(dev, ok) { const n = $('s-needle'); n.style.opacity = dev == null ? .2 : 1; if (dev == null) return; n.style.left = `${50 + Math.max(-50, Math.min(50, dev))}%`; n.classList.toggle('ok', ok); }

  /* ---- the trace: eight seconds of your pitch against the lines of the set ---- */
  let paint = null;
  const colours = () => { const s = getComputedStyle($('s-cv')), v = n => s.getPropertyValue(n).trim(); return { ink: v('--ink'), mute: v('--ink-muted'), sunk: v('--surface-sunk'), gold: v('--gold'), mono: v('--font-mono'), sans: v('--font-sans'), prime: p => v(`--prime-${p}`) || v('--ink-muted') }; };
  function trace(now, cur) {
    const cv = $('s-cv'), g = cv.getContext('2d'), dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const P = paint ??= colours(), L = 52, w = W - L - 10, h = H - 20, y = c => 10 + (1 - c / 1200) * h;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = `500 10.5px ${P.mono}`; g.textBaseline = 'middle';
    const line = (c, col, width, dash, alpha) => { g.strokeStyle = col; g.lineWidth = width; g.setLineDash(dash); g.globalAlpha = alpha; g.beginPath(); g.moveTo(L, y(c)); g.lineTo(L + w, y(c)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
    line(0, P.mute, 1, [], .6); line(1200, P.mute, 1, [], .6);
    const placed = [], label = (t, c, col) => { const yy = y(c); if (placed.some(q => Math.abs(q - yy) < 13)) return; placed.push(yy); g.fillStyle = col; g.fillText(t, 6, yy, L - 10); };
    if (cue !== 'free' && target) { const c = fold(target); g.fillStyle = P.gold; g.globalAlpha = .2; g.fillRect(L, y(c + S.sgTol), w, Math.max(2, y(c - S.sgTol) - y(c + S.sgTol))); g.globalAlpha = 1; line(c, P.gold, 2, [], 1); label(item(target).label, c, P.ink); }
    label('1/1', 0, P.mute); label('2/1', 1200, P.mute);
    for (const id of ids) { if (id === target && cue !== 'free') continue; const near = cur?.near === id, few = ids.length <= 14; if (!few && !near) continue; line(fold(id), P.prime(item(id).prime), near ? 2 : 1, [4, 4], near ? 1 : .55); label(item(id).label, fold(id), P.mute); }
    while (trail.length && now - trail[0].t > 8000) trail.shift();
    let a = null; g.lineWidth = 2;
    for (const p of trail) { const q = { x: L + w - (now - p.t) / 8000 * w, y: y(p.c), t: p.t, c: p.c }; if (a && q.t - a.t < 160 && Math.abs(q.c - a.c) < 600) { g.strokeStyle = p.ok ? P.gold : P.ink; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(q.x, q.y); g.stroke(); } a = q; }
    if (!mic.on && !trail.length) { g.fillStyle = P.mute; g.textAlign = 'center'; g.font = `400 12.5px ${P.sans}`; const t = 'Your pitch is drawn here', tw = g.measureText(t).width + 20; g.fillStyle = P.sunk; g.fillRect(L + (w - tw) / 2, H / 2 - 11, tw, 22); g.fillStyle = P.mute; g.fillText(t, L + w / 2, H / 2); g.textAlign = 'left'; }
  }

  /* ---- the room ---- */
  function load() {
    set = scope.set; ids = activeIds(set).filter(id => fold(id) > 1 && fold(id) < 1199);
    if (!ids.length) ids = set.order.filter(id => fold(id) > 1); pinned = set.focus && ids.includes(set.focus) ? set.focus : null; target = null; last = null; trail = []; hold = 0; aim(cue === 'free' ? null : choose());
  }
  const mark = () => { $('s-cue').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cue))); $('s-root').innerHTML = `Root <b>${rootName()}</b>`; $('s-zoneBtn').innerHTML = `Zone <b>±${S.sgTol}¢</b>`; $('s-zone').style.left = `${50 - S.sgTol}%`; $('s-zone').style.width = `${2 * S.sgTol}%`; };
  $('s-cue').innerHTML = Object.entries(CUES).map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
  $('s-cue').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cue = b.dataset.v; remember.set('cue', cue); mark(); last = null; aim(cue === 'free' ? null : target ?? choose()); micBar(); });
  $('s-mic').addEventListener('click', () => { if (!mic.on) micOn(); else if (cue === 'free') micOff(); else next(); });
  $('s-stop').addEventListener('click', micOff);
  $('s-hear').addEventListener('click', hear);
  $('s-drone').addEventListener('click', () => setDrone(!drone));
  $('s-root').addEventListener('click', () => { const k = SING_ROOTS.findIndex(([hz]) => hz === rootHz()); S.sgRoot = SING_ROOTS[(k + 1) % SING_ROOTS.length][0]; saveS(); mark(); words(); trail = []; tracker.reset(); if (drone) { setDrone(false); setDrone(true); } giveRoot(); });
  $('s-zoneBtn').addEventListener('click', () => { S.sgTol = SING_ZONES[(SING_ZONES.indexOf(+S.sgTol) + 1) % SING_ZONES.length]; saveS(); mark(); if (target && cue !== 'free') ring.zone(fold(target), S.sgTol); });
  $('s-note').addEventListener('click', e => { if (e.target.id === 's-quiet') note('Your system may be muting other sound while a microphone is open. On Windows, run <span class="m">mmsys.cpl</span> and set the Communications tab to “Do nothing”. A USB or headset microphone also avoids it.'); });
  document.addEventListener('keydown', e => { if (!active() || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; if (e.key === ' ') { e.preventDefault(); $('s-mic').click(); } else if (/^[hr]$/i.test(e.key)) hear(); });
  document.addEventListener('nv-theme', () => { paint = null; });
  // the microphone never keeps running behind a hidden tab
  document.addEventListener('visibilitychange', () => { if (document.hidden && mic.on) { micOff(); setDrone(false); note('Paused while the tab was hidden.'); } });
  addEventListener('pagehide', () => { mic.stop(); });
  mark(); scope.onChange(() => { if (active()) load(); });

  return {
    enter() { if (set !== scope.set) load(); else aim(target ?? (cue === 'free' ? null : choose())); mark(); micBar(); prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    leave() { cancelAnimationFrame(raf); clearTimeout(advance); micOff(); setDrone(false); sound.stop(); },
    options() { tracker.reset(); if (mic.on) micOff(); },
    test: { get target() { return target; }, get item() { return item(target); } },
  };
}
