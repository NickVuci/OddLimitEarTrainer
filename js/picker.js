// The set sheet: what you're training. Kinds on the left, their details on the right, the intervals themselves below.
import { $, esc, toast } from './ui.js';
import { remember } from './settings.js';
import { primeVar } from './ring.js';
import { buildSet, isOn, activeIds, describe, mosPatterns, mosModes, MOS_SIZES, HARDNESS, PRESETS, parseScl, edName } from './sets.js';
import { nearestJust, signed } from './xen.js';

const JUST = /^\d+\/\d+$/;

/** The set every room shares. Pairs, reviews and path stages are visits: they are not remembered, and back() returns. */
export function createScope({ progress }) {
  let scales = remember.get('scales', []); if (!Array.isArray(scales)) scales = [];
  const listeners = [], ctx = () => ({ scales });
  const build = spec => { try { return buildSet(spec, ctx()); } catch { return buildSet({ kind: 'just', limit: 7 }); } };
  let home = remember.get('set', { kind: 'just', limit: 7 });
  const scope = {
    set: build(home),
    onChange(f) { listeners.push(f); },
    choose(spec) { home = spec; remember.set('set', spec); scope.visit(spec); },
    visit(spec) { scope.set = build(spec); listeners.forEach(f => f()); },
    back() { scope.visit(home); },
    get visiting() { return scope.set.spec !== home; },
    pair(ids) { const [a, b] = ids.map(id => scope.set.byId?.get(id)?.label ?? id); scope.visit({ kind: 'list', name: 'pair', title: `${a} or ${b}`, ids }); },
    get scales() { return scales; },
    addScale(s) { scales = [...scales.filter(x => x.id !== s.id), s].slice(-40); remember.set('scales', scales); },
    dropScale(id) { scales = scales.filter(x => x.id !== id); remember.set('scales', scales); if (home.kind === 'scale' && home.id === id) scope.choose({ kind: 'just', limit: 7 }); },
    coveredRatios: () => progress.covered().filter(id => JUST.test(id) && id !== '2/1'),
    dueRatios: () => progress.due().filter(id => JUST.test(id) && id !== '2/1'),
    review() { scope.visit({ kind: 'list', name: 'review', title: 'Review', ids: scope.coveredRatios() }); },
  };
  return scope;
}

const KINDS = { just: 'Just', edo: 'Equal', mos: 'MOS', harm: 'Harmonics', scale: 'Scales', yours: 'Yours' };
const EDOS = [5, 7, 12, 17, 19, 22, 24, 26, 31, 41, 46, 53, 72];
const seg = (name, list, cur, label = x => x) => `<div class="seg" data-seg="${name}">${list.map(v => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${label(v)}</button>`).join('')}</div>`;
const row = (label, html) => `<div class="row"><span class="label">${label}</span>${html}</div>`;

export function startPicker({ scope, progress, sound, tone, openPractice }) {
  let kind = 'just', draft = {};
  const fresh = { just: { kind: 'just', limit: 7, prime: 13 }, edo: { kind: 'edo', n: 19, of: 2 }, mos: { kind: 'mos', L: 5, s: 2, hard: '2:1', mode: 1 }, harm: { kind: 'harm', upto: 15 }, scale: { kind: 'scale', id: 'ptolemy' } };
  const set = (spec, keepOff) => { const s = { ...spec }; if (!keepOff) { delete s.off; delete s.on; } draft[s.kind] = s; scope.choose(s); render(); };

  const panels = {
    just: s => row('Odd limit', seg('limit', [3, 5, 7, 9, 11, 13, 15], s.limit)) + row('Primes up to', seg('prime', [3, 5, 7, 11, 13].filter(p => p <= s.limit || p === 3), Math.min(s.prime ?? 13, [3, 5, 7, 7, 11, 13, 13][(s.limit - 3) / 2]))),
    edo(s) {
      const k = Math.round(s.n * Math.log(1.5) / Math.log(s.of)), c = k * 1200 * Math.log2(s.of) / s.n;
      return row('Divisions', `<div class="stepper"><button type="button" data-step="-1" aria-label="One fewer">−</button><input id="set-n" type="number" inputmode="numeric" min="2" max="99" value="${s.n}" aria-label="Divisions"><button type="button" data-step="1" aria-label="One more">+</button></div>`)
        + `<div class="chips">${EDOS.map(n => `<button type="button" data-edo="${n}" aria-pressed="${n === s.n}">${n}</button>`).join('')}</div>` + row('Of', seg('of', [2, 3], s.of, v => `${v}/1`))
        + `<p class="note">Its fifth: <span class="m">${k}\\${s.n} · ${c.toFixed(2)}¢ · 3/2 ${signed(c - 701.955)}</span></p>`;
    },
    mos(s) {
      const n = s.L + s.s, [u, v] = s.hard.split(':').map(Number);
      return row('Notes', seg('size', MOS_SIZES, n)) + row('Pattern', seg('pat', mosPatterns(n).map(p => p.join('-')), `${s.L}-${s.s}`, v => `${v.split('-')[0]}L ${v.split('-')[1]}s`))
        + row('Large to small', seg('hard', HARDNESS, s.hard)) + row('Mode, bright to dark', seg('mode', mosModes(s.L, s.s).map((_, i) => i), s.mode, i => mosModes(s.L, s.s)[i].word))
        + `<p class="note">Sits in <span class="m">${edName(s.L * u + s.s * v, 2)}</span>.</p>`;
    },
    harm: s => row('Odd harmonics up to', seg('upto', [7, 9, 11, 13, 15, 21, 31], s.upto)) + '<p class="note">Each harmonic, brought down inside one octave of the root.</p>',
    scale: s => `<div class="picks">${[...PRESETS, ...scope.scales].map(p => `<div class="pick"><button type="button" data-scale="${esc(p.id)}" aria-pressed="${p.id === s.id}"><b>${esc(p.name)}</b><small>${p.notes.length} notes</small></button>${p.file ? `<button type="button" class="drop" data-drop="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button>` : ''}</div>`).join('')}</div>
      <label class="ghost filebtn">Load a Scala file<input type="file" id="set-file" accept=".scl,text/plain"></label>`,
    yours() {
      const cov = scope.coveredRatios(), due = scope.dueRatios(), weak = progress.weakest(8), b = (id, t, sub, off) => `<div class="pick"><button type="button" data-yours="${id}" ${off ? 'disabled' : ''}><b>${t}</b><small>${sub}</small></button></div>`;
      return `<div class="picks">${b('review', 'Due for review', due.length ? `${due.length} ratios, each once` : cov.length ? 'Nothing is due today' : 'Fills up as you master ratios', !due.length || cov.length < 2)}
        ${b('all', 'All you have covered', cov.length ? `${cov.length} ratios from the path and practice` : 'Nothing yet', cov.length < 2)}
        ${b('weak', 'Your weakest', weak.length >= 2 ? `${weak.length} intervals, lowest scores first` : 'Needs a few rounds first', weak.length < 2)}</div>`;
    },
  };
  /** Redrawing replaces the button just pressed, so the focus goes to its successor. */
  function render() {
    const f = document.activeElement?.closest?.('#setSheet2 button'), d = f && Object.entries(f.dataset)[0], group = f?.closest('[data-seg]')?.dataset.seg;
    draw();
    if (d && !f.isConnected) [...document.querySelectorAll(`#setSheet2 ${group ? `[data-seg="${group}"] ` : ''}button[data-${d[0]}]`)].find(b => b.dataset[d[0]] === d[1])?.focus({ preventScroll: true });
  }
  function draw() {
    const s = scope.set, cur = kind === 'yours' ? null : draft[kind] ?? fresh[kind];
    $('set-kinds').innerHTML = Object.entries(KINDS).map(([k, t]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('');
    $('set-detail').innerHTML = panels[kind](cur);
    const on = activeIds(s).length, box = $('set-items'); $('set-title').textContent = s.title; $('set-count').textContent = `${on} of ${s.items.length} on`;
    box.innerHTML = s.items.map(i => `<button type="button" data-id="${esc(i.id)}" aria-pressed="${isOn(s, i)}" style="--pc:${primeVar(i.prime)}" title="${esc(describe(i))}">${esc(i.label)}</button>`).join('');
    $('set-all').hidden = s.spec.kind === 'list';
  }
  $('setSheet2').addEventListener('sheet-open', () => { const s = scope.set.spec; kind = KINDS[s.kind] ? s.kind : 'yours'; if (kind !== 'yours') draft[kind] = s; render(); });
  $('set-kinds').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.kind; if (!k) return; kind = k; if (k === 'yours') render(); else set(draft[k] ?? fresh[k], true); });
  $('set-detail').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = { ...(draft[kind] ?? fresh[kind]) }, v = b.dataset.v, name = b.closest('[data-seg]')?.dataset.seg;
    if (b.dataset.step) return set({ ...d, n: Math.max(2, Math.min(99, d.n + +b.dataset.step)) });
    if (b.dataset.edo) return set({ ...d, n: +b.dataset.edo });
    if (b.dataset.scale) return set({ kind: 'scale', id: b.dataset.scale });
    if (b.dataset.drop) { scope.dropScale(b.dataset.drop); draft.scale = null; return render(); }
    if (b.dataset.yours) {
      const y = b.dataset.yours; if (y === 'review') { scope.review(); return openPractice(); }
      scope.visit(y === 'all' ? { kind: 'list', name: 'yours', title: 'All you have covered', ids: scope.coveredRatios() } : { kind: 'list', name: 'weak', title: 'Your weakest', ids: progress.weakest(8) }); return render();
    }
    if (name === 'limit') return set({ ...d, limit: +v, prime: 13 });
    if (['prime', 'of', 'upto', 'mode'].includes(name)) return set({ ...d, [name]: +v });
    if (name === 'hard') return set({ ...d, hard: v });
    if (name === 'size') { const L = Math.min(+v - 1, Math.max(1, d.L)); return set({ ...d, L, s: +v - L, mode: 0 }); }
    if (name === 'pat') { const [L, s] = v.split('-').map(Number); return set({ ...d, L, s, mode: 0 }); }
  });
  $('set-detail').addEventListener('change', async e => {
    if (e.target.id === 'set-n') { const n = Math.round(+e.target.value); if (n >= 2 && n <= 99) set({ ...(draft.edo ?? fresh.edo), n }); else render(); }
    if (e.target.id === 'set-file') {
      const f = e.target.files[0]; if (!f) return;
      try { if (f.size > 2e5) throw new Error('This file is too large to be a scale.'); const s = parseScl(await f.text(), f.name.replace(/\.scl$/i, '')), id = `file-${f.name.slice(0, 80)}`; scope.addScale({ id, file: true, ...s }); set({ kind: 'scale', id }); toast(esc(s.name), `${s.notes.length} notes loaded.`); }
      catch (err) { toast('That file didn’t load', esc(err.message)); e.target.value = ''; }
    }
  });
  $('set-items').addEventListener('click', e => {
    const id = e.target.closest('button')?.dataset.id, s = scope.set, i = id && s.byId.get(id); if (!i) return;
    sound.play([{ hz: 220, at: 0, dur: 1 }, { hz: 220 * 2 ** (i.cents / 1200), at: 0, dur: 1 }], { tone: tone() });
    if (s.spec.kind === 'list') return;
    const spec = { ...s.spec }, off = new Set(spec.off ?? []), on = new Set(spec.on ?? []);
    if (isOn(s, i)) { if (activeIds(s).length <= 2) return toast('Two is the fewest', 'There has to be something to tell apart.'); off.add(id); on.delete(id); } else { off.delete(id); on.add(id); }
    set({ ...spec, off: [...off], on: [...on] }, true);
  });
  $('set-all').addEventListener('click', () => { const s = scope.set; set({ ...s.spec, off: [], on: s.items.map(i => i.id) }, true); });
  return { render };
}
