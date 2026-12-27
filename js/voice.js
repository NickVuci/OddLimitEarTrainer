// A voice against a target: the microphone, a steadied pitch, and what counts as holding a note. Shared by the Sing room and lessons.
import { S } from './settings.js';
import { createTracker, createMic, gateLevel } from './tracker.js';

const wrap = c => ((c % 1200) + 1200) % 1200;
/** The distance from b to a, ignoring octaves: −600 to 600. */
export const diff = (a, b) => { let d = wrap(a - b); if (d >= 600) d -= 1200; return d; };
export const HOLD = 900;   // ms on the note that count as holding it
const STEADY = 45;         // cents a held note may wander and still be one note
export const MIC_HELP = {
  NotAllowedError: '<b>The microphone is blocked.</b> Allow it for this page in your browser, then try again.',
  other: '<b>No microphone is available here.</b> Check the device, and open the page over HTTPS.',
};

/**
 * aim(cents) starts a target. Two ways to land on it:
 *   guided  time inside the zone adds up to a match, and slips drain it rather than drop it
 *   blind   any steady note is taken as an answer: a match inside the zone, a 'try' outside it
 */
export function createVoice({ onLost = () => {} } = {}) {
  const tracker = createTracker({ gateBase: () => gateLevel(S.gate) }), mic = createMic({ onLost });
  let target = null, tol = 15, blind = false, hold = 0, sum = 0, n = 0, armed = true, blocked = 0, paused = 0, lastVoice = 0, prev = 0, droneHz = 0, vw = [], still = [], last = null, trail = [];
  const clear = () => { hold = sum = n = 0; still = []; };
  const api = {
    mic, get trail() { return trail; },
    aim(c, o = {}) { target = c; tol = o.tol ?? tol; blind = !!o.blind; clear(); armed = true; last = null; },
    zone(t) { tol = t; },
    /** The drone being sung over, or 0. It is taken out of what the microphone hears, so it can come from a speaker. */
    drone(hz) { droneHz = hz; },
    /** Nothing counts until then: the app itself is sounding. */
    block(until) { blocked = Math.max(blocked, until); },
    /** Nothing counts, and the note has to be left before the next one. */
    rest(now, ms) { paused = now + ms; armed = false; clear(); },
    forget() { tracker.reset(); trail = []; vw = []; clear(); },
    async start() { const ok = await mic.start({ noise: S.noise }); if (ok) api.forget(); return ok; },
    stop() { mic.stop(); tracker.reset(); clear(); },
    /** One frame: { level, c, raw, dev, ok, hold 0–1, event: 'match' | 'try' | null, err, state } or null with the microphone off. */
    read(now, rootHz) {
      const dt = Math.min(100, now - prev); prev = now; const r = mic.read(tracker, now, rootHz, droneHz); if (!r) return null;
      const f = { level: Math.min(1, Math.max(0, (20 * Math.log10(Math.max(r.rms, 1e-6)) + 65) / 40)), c: null, raw: null, dev: null, ok: false, event: null, err: 0, silent: false, state: now < paused ? 'rest' : now < blocked ? 'wait' : 'sing' };
      if (r.c !== null) {
        // the trace is the live pitch; the score uses a 320 ms average, so vibrato doesn't wobble the verdict
        if (vw.length && Math.abs(r.c - vw.at(-1).c) > 120) vw = [];
        vw.push({ t: now, c: r.c }); while (now - vw[0].t > 320) vw.shift();
        const flat = vw.reduce((a, p) => a + p.c, 0) / vw.length; f.c = wrap(flat); f.raw = wrap(r.c); lastVoice = now;
        if (target !== null) {
          f.dev = diff(f.c, target); f.ok = Math.abs(f.dev) <= tol;
          if (now < blocked) clear();
          else if (now > paused) {
            if (blind) {
              if (!armed && (last === null || Math.abs(diff(f.c, last)) > 30)) armed = true;
              if (armed) {
                still.push({ t: now, c: flat }); while (still.length && Math.max(...still.map(p => p.c)) - Math.min(...still.map(p => p.c)) > STEADY) still.shift();
                hold = still.length ? now - still[0].t : 0;
                if (hold >= HOLD) { const late = still.slice(Math.floor(still.length / 3)); f.err = diff(wrap(late.reduce((a, p) => a + p.c, 0) / late.length), target); f.event = Math.abs(f.err) <= tol ? 'match' : 'try'; last = f.c; armed = false; clear(); }
              }
            } else {
              if (!f.ok) armed = true;
              if (armed) {
                if (f.ok) { hold += dt; sum += f.dev; n++; } else { hold = Math.max(0, hold - dt * 1.5); if (!hold) sum = n = 0; }
                if (hold >= HOLD) { f.err = n ? sum / n : 0; f.event = 'match'; clear(); }
              }
            }
          }
        }
        trail.push({ t: now, c: f.raw, ok: f.ok && !blind });
      } else if (now - lastVoice > 300) {
        f.silent = true; last = null; if (now > paused) armed = true;
        if (blind) clear(); else { hold = Math.max(0, hold - dt * 1.5); if (!hold) sum = n = 0; }
      }
      f.hold = hold / HOLD; return f;
    },
  };
  return api;
}

/* ---- the trace: eight seconds of pitch against the lines worth aiming at ---- */
const colours = cv => { const s = getComputedStyle(cv), v = k => s.getPropertyValue(k).trim(); return { ink: v('--ink'), mute: v('--ink-muted'), sunk: v('--surface-sunk'), gold: v('--gold'), mono: v('--font-mono'), sans: v('--font-sans'), prime: p => v(`--prime-${p}`) || v('--ink-muted') }; };
export function createTrace(cv) {
  let paint = null; document.addEventListener('nv-theme', () => { paint = null; });
  /** target { c, tol, label } or null; lines [{ c, label, prime, near, faint }]. */
  return function draw(now, trail, { target = null, lines = [], empty = '' } = {}) {
    const g = cv.getContext('2d'), dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const P = paint ??= colours(cv), L = 52, w = W - L - 10, h = H - 20, y = c => 10 + (1 - c / 1200) * h;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = `500 10.5px ${P.mono}`; g.textBaseline = 'middle';
    const line = (c, col, width, dash, alpha) => { g.strokeStyle = col; g.lineWidth = width; g.setLineDash(dash); g.globalAlpha = alpha; g.beginPath(); g.moveTo(L, y(c)); g.lineTo(L + w, y(c)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
    line(0, P.mute, 1, [], .6); line(1200, P.mute, 1, [], .6);
    const placed = [], label = (t, c, col) => { const yy = y(c); if (placed.some(q => Math.abs(q - yy) < 13)) return; placed.push(yy); g.fillStyle = col; g.fillText(t, 6, yy, L - 10); };
    if (target) { g.fillStyle = P.gold; g.globalAlpha = .2; g.fillRect(L, y(target.c + target.tol), w, Math.max(2, y(target.c - target.tol) - y(target.c + target.tol))); g.globalAlpha = 1; line(target.c, P.gold, 2, [], 1); label(target.label, target.c, P.ink); }
    label('1/1', 0, P.mute); label('2/1', 1200, P.mute);
    for (const l of lines) { line(l.c, P.prime(l.prime), l.near ? 2 : 1, [4, 4], l.near ? 1 : .55); label(l.label, l.c, P.mute); }
    while (trail.length && now - trail[0].t > 8000) trail.shift();
    let a = null; g.lineWidth = 2;
    for (const p of trail) { const q = { x: L + w - (now - p.t) / 8000 * w, y: y(p.c), t: p.t, c: p.c }; if (a && q.t - a.t < 160 && Math.abs(q.c - a.c) < 600) { g.strokeStyle = p.ok ? P.gold : P.ink; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(q.x, q.y); g.stroke(); } a = q; }
    if (empty && !trail.length) { g.textAlign = 'center'; g.font = `400 12.5px ${P.sans}`; const tw = g.measureText(empty).width + 20; g.fillStyle = P.sunk; g.fillRect(L + (w - tw) / 2, H / 2 - 11, tw, 22); g.fillStyle = P.mute; g.fillText(empty, L + w / 2, H / 2); g.textAlign = 'left'; }
  };
}
