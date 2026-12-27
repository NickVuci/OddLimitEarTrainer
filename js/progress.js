// One record of what you can hear, sing and tune, shared by every room. Kept in this browser.
//   nv:progress:ear   { v, items: { <interval id>: { h, n, ok, t, box, due, seen:{part:t}, sing:{n,err,t}, tune:{n,err,best,t} } }, days, grow, acuity, zone }
//   olet-path-conf    mix-ups, { "a|b": count }; the path has always kept them here
const KEY = 'nv:progress:ear', PAIRS = 'olet-path-conf', DAY = 864e5;
// a review is due this many days after the last one; each right answer on a due interval moves it one place along
const GAPS = [0, 1, 3, 7, 16, 35, 80];
const RECENT = 8;

const browserStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function createProgress({ storage = browserStorage(), now = () => Date.now() } = {}) {
  const read = k => { try { return JSON.parse(storage?.getItem(k) ?? 'null'); } catch { return null; } };
  const write = (k, v) => { try { storage?.setItem(k, JSON.stringify(v)); } catch { /* private mode or full: carry on in memory */ } };
  const clean = d => ({ v: 1, items: obj(d?.items), days: obj(d?.days), grow: obj(d?.grow), acuity: obj(d?.acuity), zone: obj(d?.zone) });
  let data = clean(read(KEY)), pairs = obj(read(PAIRS));
  const listeners = new Set(), changed = () => listeners.forEach(f => f());
  const save = () => { write(KEY, data); changed(); };
  const savePairs = () => { write(PAIRS, pairs); changed(); };
  const item = id => data.items[id] ?? (data.items[id] = { h: '', n: 0, ok: 0, t: 0, box: 0, due: 0 });
  const tick = () => { const k = dayKey(now()); data.days[k] = (data.days[k] ?? 0) + 1; };
  // one place along the gaps, or two back; a miss stays due until it's right
  const on = (r, t) => { r.box = Math.min(GAPS.length - 1, r.box + 1); r.due = t + GAPS[r.box] * DAY; }, back = (r, t) => { if (r.box) { r.box = Math.max(1, r.box - 2); r.due = t; } };
  const recent = (id, k = 5) => { const h = (data.items[id]?.h ?? '').slice(-k); return h.length ? [...h].filter(c => c === '1').length / h.length : null; };

  const api = {
    get data() { return data; },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },

    /** An interval was named, rightly or not. */
    named(id, right) {
      const r = item(id), t = now(), was = r.due && r.due <= t;
      r.h = (r.h + (right ? '1' : '0')).slice(-RECENT); r.n++; if (right) r.ok++; r.t = t;
      if (!right) back(r, t); else if (r.box ? was : api.known(id)) on(r, t);
      tick(); save();
    },
    /** A review round in one part of the lesson. Naming has already moved the ratio by the time this is called. */
    reviewed(id, right, part) {
      const r = item(id), t = now(); (r.seen ??= {})[part] = t;
      if (part !== 'name') { if (!right) back(r, t); else if (!r.box || r.due <= t) on(r, t); }
      save();
    },
    sung(id, err) { const r = item(id), s = r.sing ?? (r.sing = { n: 0, err: 0 }); s.n++; s.err += Math.abs(err); s.t = now(); tick(); save(); },
    tuned(id, err) { const r = item(id), s = r.tune ?? (r.tune = { n: 0, err: 0, best: 999 }); s.n++; s.err += Math.abs(err); s.best = Math.min(s.best, Math.abs(err)); s.t = now(); tick(); save(); },

    /** Named right four times in the last five, or every time so far over three or more. */
    known: id => (data.items[id]?.h ?? '').length >= 3 && recent(id) >= 0.8,
    recent,
    /** How much an interval needs work: 1 for solid, up to about 5. */
    need(id) { const r = data.items[id]; if (!r?.n) return 3; const a = recent(id, RECENT); return 1 + 3 * (1 - a) + (r.n < 4 ? 1 : 0); },
    /** Marks intervals covered elsewhere (a stage mastered on the path) so they come back for review, eight a day when there are many. */
    cover(ids, days = 1) { let k = 0; ids.forEach(id => { const r = item(id); if (!r.box) { r.box = 1; r.due = now() + (days + Math.floor(k++ / 8)) * DAY; } }); if (k) save(); },
    covered: () => Object.keys(data.items).filter(id => data.items[id].box > 0),
    due: () => Object.keys(data.items).filter(id => data.items[id].box > 0 && data.items[id].due <= now()).sort((a, b) => data.items[a].due - data.items[b].due),
    weakest: k => Object.keys(data.items).filter(id => data.items[id].n >= 3).sort((a, b) => recent(a, RECENT) - recent(b, RECENT)).slice(0, k),

    pairKey: (a, b, centsOf) => (centsOf(a) <= centsOf(b) ? [a, b] : [b, a]).join('|'),
    pairs: () => Object.entries(pairs).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]),
    pairCount: k => pairs[k] ?? 0,
    mixUp(k) { pairs[k] = (pairs[k] ?? 0) + 1; savePairs(); return pairs[k]; },
    clearPair(k) { delete pairs[k]; savePairs(); },

    get grow() { return data.grow; }, get acuity() { return data.acuity; }, get zone() { return data.zone; }, save,

    today: () => data.days[dayKey(now())] ?? 0,
    /** Days in a row with practice, today or yesterday included. */
    streak() { let t = now(), n = 0; if (!data.days[dayKey(t)]) t -= DAY; while (data.days[dayKey(t)]) { n++; t -= DAY; } return n; },
    reset() { data = clean(null); pairs = {}; savePairs(); save(); },
  };
  return api;
}

/** Everything the app has stored, for a file, and back. Only this app's keys are read or written. */
const OWN = k => k.startsWith('nv:ear:') || k === KEY || k.startsWith('olet-path-');
export function exportAll(storage = browserStorage()) {
  const keys = {};
  for (let i = 0; i < (storage?.length ?? 0); i++) { const k = storage.key(i); if (OWN(k)) keys[k] = storage.getItem(k); }
  return JSON.stringify({ format: 'xenear-progress', version: 1, saved: new Date().toISOString(), keys }, null, 1);
}
export function importAll(text, storage = browserStorage()) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('This file is not a XenEar progress file.'); }
  if (d?.format !== 'xenear-progress' || d.version !== 1 || !d.keys || typeof d.keys !== 'object') throw new Error('This file is not a XenEar progress file.');
  const entries = Object.entries(d.keys).filter(([k, v]) => OWN(k) && typeof v === 'string');
  entries.forEach(([, v]) => JSON.parse(v));   // refuse a damaged file before touching anything
  const old = []; for (let i = 0; i < storage.length; i++) if (OWN(storage.key(i))) old.push(storage.key(i));
  old.forEach(k => storage.removeItem(k));
  entries.forEach(([k, v]) => storage.setItem(k, v));
  return entries.length;
}
