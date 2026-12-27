// Everything the Options sheet changes, for every room. Kept under the path's own key, so choices made before XenEar carry over.
const KEY = 'olet-path-set';
export const TILE_COUNTS = ['auto', '4', '6', '9', 'all'];
export const SING_ROOTS = [[98, 'G2'], [130.81, 'C3'], [146.83, 'D3'], [196, 'G3'], [261.63, 'C4']];
export const SING_ZONES = [5, 10, 15, 25];
/** When a lesson holds the root under your voice: while the note is played first, all the time, or never. */
export const SING_DRONE = { first: 'at first', on: 'on', off: 'off' };

export const S = {
  pb: { harm: true, mel: false, down: false }, timbre: 'bright', vRoot: false, vTone: false, nch: 'auto', sfx: true, motion: true, duelNeed: 12,
  goOn: true, noSing: false, sgRoot: 130.81, sgTol: 15, sgDrone: 'first', gate: 2, noise: false,
};
let stored = {};
try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* first run, or storage is off */ }
Object.assign(S, stored);
if (!S.pb || typeof S.pb !== 'object') S.pb = { harm: true, mel: S.mode === 'mel' || S.mode === 'both', down: false };
delete S.mode; delete S.vVoice;
if (![8, 12, 16, 20].includes(S.duelNeed)) S.duelNeed = 12;
if (!SING_ROOTS.some(([hz]) => hz === +S.sgRoot)) S.sgRoot = 130.81;
if (!SING_ZONES.includes(+S.sgTol)) S.sgTol = 15;
if (!SING_DRONE[S.sgDrone]) S.sgDrone = 'first';
if (!(Number.isInteger(S.gate) && S.gate >= 0 && S.gate <= 10)) S.gate = 2;

export const saveS = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* keep going in memory */ } };
export const PLAYBACK = { harm: 'together', mel: 'rising', down: 'falling' };
export const playbacks = () => { const m = Object.keys(PLAYBACK).filter(k => S.pb[k]); return m.length ? m : ['harm']; };
export const pickPlayback = () => { const m = playbacks(); return m[Math.floor(Math.random() * m.length)]; };

/** Small JSON notes a room keeps for itself (the last set, the last question type). */
export const remember = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem(`nv:ear:${k}`) ?? 'null') ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(`nv:ear:${k}`, JSON.stringify(v)); } catch { /* keep going in memory */ } },
};
