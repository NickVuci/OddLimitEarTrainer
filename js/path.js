// The path: every ratio up to the 15-odd-limit, one lesson each, and a stage that brings each limit together.
// A lesson has six parts, one for each side of the ratio's hexagon. This file keeps the place, decides what is asked and
// what counts, and draws the path and the panel; js/parts/ runs the rounds and js/lesson.js holds the plan.
import { $, sheetOpen, closeSheet, confirmTap, markSeg, toast } from './ui.js';
import { S, saveS, pickPlayback, playbacks } from './settings.js';
import { TONES, toneOf } from './sound.js';
import { cap } from './xen.js';
import { LAT, CHAR, PRIME_CHAR } from './pathdata.js';
import * as L from './lesson.js';
import { hearPart, UNI } from './parts/hear.js';
import { tunePart } from './parts/tune.js';
import { singPart } from './parts/sing.js';
import { namePart } from './parts/name.js';
import { notesPart } from './parts/notes.js';

const { STAGES, PARTS, info, centsOf, sidesOf } = L;
const KEY = 'olet-path-v1', WIN = 8, SESSION = 10;
const PRIME_ADJ = { 3: 'Pythagorean', 5: '5-limit', 7: 'septimal', 11: 'undecimal', 13: 'tridecimal' };
const ETS = ['unison', 'm2', 'M2', 'm3', 'M3', 'P4', 'tritone', 'P5', 'm6', 'M6', 'm7', 'M7', 'octave'];
const etText = c => { const st = Math.round(c / 100), dev = c - st * 100; return Math.abs(dev) < .05 ? `= 12-ET ${ETS[st]}` : `12-ET ${ETS[st]} ${dev > 0 ? '+' : '−'}${Math.abs(dev).toFixed(1)}¢`; };
const about = k => { const i = info(k); return CHAR[k] ?? `${cap(PRIME_ADJ[i.prime] ?? 'higher-limit')}. ${PRIME_CHAR[i.prime] ?? ''}`; };
const PARTS_BY_KEY = Object.keys(PARTS);

/* ---- drawing: hexagons with a side for each part, and lattices ---- */
const PTS = [[21, 1], [41, 12.5], [41, 35.5], [21, 47], [1, 35.5], [1, 12.5]];
const sideLine = (i, cls, f = 1) => { const [a, b] = [PTS[i], PTS[(i + 1) % 6]]; return `<line class="sd ${cls}" x1="${a[0]}" y1="${a[1]}" x2="${(a[0] + (b[0] - a[0]) * f).toFixed(2)}" y2="${(a[1] + (b[1] - a[1]) * f).toFixed(2)}"/>`; };
const hex = (sides = null, now = null, f = 0) => `<svg viewBox="0 0 42 48" preserveAspectRatio="none" aria-hidden="true"><polygon points="${PTS.map(p => p.join()).join(' ')}"/>${sides ? PARTS_BY_KEY.map((p, i) => sides.includes(p) ? sideLine(i, 'on') : p === now ? sideLine(i, 'now') + (f > 0 ? sideLine(i, 'on', Math.min(1, f)) : '') : sideLine(i, 'open')).join('') : ''}</svg>`;
const lattice = n => `<svg viewBox="${LAT[n].vb}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${LAT[n].g}</g></svg>`;

export function startPath({ sound, progress, active }) {
  let stored = null; try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* start again */ }
  let P = L.readPath(stored, { unlocked: !!S.dev });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* keep going in memory */ } };
  const hand = s => P.sp[s] ?? (P.sp[s] = { n: {} }), leftOut = () => S.noSing ? ['sing'] : [];

  let mode = 'stage';             // or 'duel' or 'review'
  let part = 'hear', job = null, over = null, just = -1, D = null, RV = null, pending = null, skips = 0;
  const cur = () => STAGES[P.cur], mastered = () => P.cur < P.done, atEnd = () => P.done >= STAGES.length;

  /* ---- what every part can ask the panel for ---- */
  let lastVar = null, lastRoot = 0;
  const tone = () => S.vTone ? Object.keys(TONES)[Math.floor(Math.random() * Object.keys(TONES).length)] : toneOf(S.timbre);
  function variant() { let v, k = 0; const many = playbacks().length > 1 || S.vTone; do v = { mode: pickPlayback(), tone: tone() }; while (many && lastVar && v.mode === lastVar.mode && v.tone === lastVar.tone && ++k < 20); return lastVar = v; }
  /** A root well away from the last one. */
  function anyRoot() { if (S.vRoot) return 110 * 4 ** Math.random(); let r, k = 0; do r = 130 * 2 ** (Math.random() * 1.35); while (lastRoot && Math.abs(1200 * Math.log2(r / lastRoot)) < 150 && ++k < 20); return lastRoot = r; }
  const ui = {
    bar(o) {
      const [l, m, r] = [$('l-left'), $('play'), $('l-right')], done = over && !over.quiet;
      l.textContent = o.left; l.disabled = !!o.leftOff; r.textContent = o.right; r.disabled = !!o.rightOff; r.toggleAttribute('aria-pressed', false); if (o.rightOn !== undefined) r.setAttribute('aria-pressed', String(!!o.rightOn));
      $('playLabel').textContent = done ? over.label : o.main; m.disabled = !!o.mainOff; m.classList.toggle('next', done || !!o.gold); m.classList.toggle('plain', done || !o.icon);
    },
    playing(secs) { const b = $('play'); b.classList.add('playing'); clearTimeout(ui.playing.t); ui.playing.t = setTimeout(() => b.classList.remove('playing'), secs * 1000); },
    step(label, o = {}) {
      ui.step.label = label;
      const f = o.f ?? (job.free ? 1 : job.of ? job.n / job.of : 0);
      $('sprog').innerHTML = `<span class="label stepl">${label}</span><div class="mbar"><i style="width:${(f * 100).toFixed(1)}%"></i></div><b>${o.count ?? (job.free ? '–' : `${job.n} / ${job.of}`)}</b>`;
      drawSides(o.side ?? f);
    },
    desc(html) { $('l-desc').innerHTML = html; },
    /** In a stage without a ratio of its own: the one asked for now. */
    ask(k) { $('l-title').innerHTML = k ? `${PARTS[part]} <span class="m">${k}</span>` : title(); $('l-meta').textContent = k ? `${centsOf(k).toFixed(2)}¢ · ${info(k).name}` : meta(); },
    cards(list, { size, brace = null, line = '' }) {
      const span = brace ? brace[1] - brace[0] : 1;
      $('l-cards').innerHTML = `<div class="cxrow" style="--n:${size}">${list.map((c, i) => `<button type="button" class="cxcard${c.off ? ' q' : ''}${c.missed ? ' missed' : ''}${c.wide ? ' whole' : ''}" data-ci="${i}"><span class="label">${c.label}</span><b>${c.big}</b>${c.sub ? `<small>${c.sub}</small>` : ''}</button>`).join('')}</div>`
        + (line === '' && !list.some(c => c.label === 'Root' || c.wide) ? '' : `<div class="brace" style="--n:${size}">${brace ? `<i style="grid-column:${brace[0] + 1} / ${brace[1] + 2};margin:0 calc(50% / ${span + 1})"></i>` : ''}</div><button type="button" class="cardline" data-ci="line" ${line ? '' : 'disabled'}>${line}</button>`);
    },
    lightCard(k) { document.querySelectorAll('#l-cards .cxcard').forEach((c, i) => c.classList.toggle('lit', i === k)); },
    light(secs) { const h = $('shead').querySelector('.bighex'); if (!h) return; clearTimeout(ui.light.t); h.classList.add('lit'); ui.light.t = setTimeout(() => h.classList.remove('lit'), secs * 1000); },
  };
  const kit = { sound, progress, ui, S, tone: () => toneOf(S.timbre), playback: pickPlayback, variant, live: () => active() };
  const parts = { hear: hearPart(kit), tune: tunePart(kit), sing: singPart(kit), name: namePart(kit), melody: notesPart('melody', kit), chord: notesPart('chord', kit) };

  /* ---- jobs: what a part is asked to do ---- */
  const pickBy = (keys, w) => { const sum = keys.reduce((a, k) => a + w(k), 0); let x = Math.random() * sum; for (const k of keys) { x -= w(k); if (x < 0) return k; } return keys.at(-1); };
  const pairKey = (a, b) => progress.pairKey(a, b, centsOf), missed = () => { const m = {}; progress.pairs().forEach(([pk, n]) => pk.split('|').forEach(k => { m[k] = (m[k] ?? 0) + n; })); return k => m[k] ?? 0; };

  /** The job for part p of the stage in view. */
  function stageJob(p) {
    const s = P.cur, st = cur(), h = hand(s), free = sidesOf(P, st).includes(p), known = L.knownAt(s), x = st.type === 'r' ? st.key : null;
    const j = {
      part: p, x, free, hand: h, review: false, about: x && about(x), known, tiles: [...known, ...L.decoys(st)], of: L.need(st, p),
      get n() { return free ? 0 : h.n[p] ?? 0; }, get over() { return !!over; },
      root: kind => kind === 'tune' ? (x && !free ? UNI : 165 * 2 ** (Math.random() * .6)) : anyRoot(),
      round(ok) { if (!free && ok) { h.n[p] = (h.n[p] ?? 0) + 1; if (h.n[p] >= j.of) finish(p); } save(); ui.step(ui.step.label); return { over: !!over }; },
      skip,
    };
    if (!x) {   // a full limit: anything in it, its own new ratios first
      const pool = L.limitPool(st.L), rec = k => progress.data.items[k]?.[p]; let last = null;
      j.pick = () => last = pickBy(pool, k => (k === last ? 0 : 1) * ((info(k).ol === st.L ? 3 : 1) + (rec(k)?.n ? Math.min(2, rec(k).err / rec(k).n / 6) : 1)));
    }
    return p === 'name' ? nameJob(j) : p === 'melody' || p === 'chord' ? notesJob(j, st) : j;
  }
  function notesJob(j, st) {
    let tries = j.n; const own = STAGES.filter(x => x.type === 'r' && x.L === st.L).map(x => x.key), chords = j.part === 'chord' && j.x ? L.chordsWith(j.x, j.known) : null, limit = j.part === 'chord' && !j.x ? L.limitRounds(st.L) : null;
    if (limit) { j.stack = L.limitStack(st.L); }
    Object.defineProperty(j, 'size', { get: () => limit ? limit[tries % limit.length].length : chords ? 2 : j.free ? 3 : j.n < 2 ? 2 : 3 });
    j.sample = j.x ? [j.x] : own.slice(0, 1);
    j.notes = () => { const k = tries++; return limit ? limit[k % limit.length] : chords ? chords[k % chords.length].notes : L.phraseWith(j.x ?? pickBy(own, progress.need), j.known, j.n < 2 && !j.free ? 2 : 3, k % 2 ? 'gap' : 'root'); };
    return j;
  }
  /** Naming keeps a count for every ratio in the step. */
  function nameJob(j) {
    const s = P.cur, st = cur(), h = j.hand, r = j.x ? L.rivals(s) : [], pool = j.x ? null : L.limitPool(st.L), steps = j.x ? L.nameSteps(s) : [2];
    const w = j.free ? { step: 2, run: {} } : h.name ?? (h.name = { step: steps[0], run: {} }); if (!steps.includes(w.step)) w.step = steps.at(-1);
    const size = Math.min(L.REVIEW_N, r.length), good = set => Array.isArray(set) && set.length === size && new Set(set).size === size && set.every(k => r.includes(k));
    const keys = () => { if (pool) return pool; if (w.step < 2) return [j.x, ...r.slice(0, w.step + 1)]; if (!good(w.set)) { w.set = L.drawReview(j.x, r, missed()); if (!j.free) save(); } return [j.x, ...w.set]; };
    const rule = () => L.NAME_STEPS[w.step], left = () => keys().filter(k => (w.run[k] ?? 0) < rule().need);
    const list = ks => ks.map(k => `<span class="m">${k}</span>`).join(ks.length === 2 ? ' and ' : ', ');
    j.root = () => rule().moves ? anyRoot() : UNI;
    j.tiles = target => { const ks = [...keys()].sort((a, b) => centsOf(a) - centsOf(b)); return pool ? windowOf(ks, target) : ks; };
    j.says = () => j.free ? (j.x ? 'Its neighbours and what you miss most, as long as you like.' : 'The whole limit, as long as you like.')
      : pool ? 'Two in a row each, and the root moves.'
      : w.step === 0 ? `Tell it from ${list(r.slice(0, 1))}. Each needs five right.` : w.step === 1 ? `Now from ${list(r.slice(0, 2))}. Each needs five in a row.`
      : 'Two in a row each, and the root moves now.';
    j.step = () => {
      const ks = keys(), n = rule().need, got = w.step < 2 ? ks.reduce((a, k) => a + Math.min(n, w.run[k] ?? 0), 0) : ks.length - left().length, tot = w.step < 2 ? ks.length * n : ks.length, f = over ? 1 : got / tot;
      ui.step(j.free ? 'Practice' : over ? 'Named' : pool ? 'Every ratio' : ['Against the nearest', 'Against two', 'Mixed review'][w.step], j.free ? {} : { f, count: over ? `${tot} / ${tot}` : `${got} / ${tot}`, side: (steps.indexOf(w.step) + f) / steps.length });
    };
    j.pick = (last, inARow) => {
      // on one root nothing repeats, and on a moving one three in a row is the most; between only two ratios that would give the answer away, so each round is an even toss
      const ks = keys(), two = ks.length === 2, ban = last && ks.length > 1 && (inARow >= 3 || (!rule().moves && !two)) ? last : null, ok = list => list.filter(k => k !== ban);
      if (j.free && j.x) { const o = ok(ks.filter(k => k !== j.x)); return (j.x !== ban && Math.random() < .5) || !o.length ? j.x : o[Math.floor(Math.random() * o.length)]; }
      if (two) { const o = ok(ks); return o[Math.floor(Math.random() * o.length)]; }
      const todo = left(), done = ks.filter(k => !todo.includes(k)), src = todo.length && (Math.random() < .8 || !done.length) ? todo : done, from = ok(src).length ? ok(src) : ok(ks);
      return from[Math.floor(Math.random() * from.length)];
    };
    j.answered = (key, right, said) => {
      progress.named(key, right); if (!right) mixUp(key, said);
      if (!j.free) {
        const { need, row } = rule(); if (right) w.run[key] = Math.min(need, (w.run[key] ?? 0) + 1); else if (row) w.run[key] = 0;
        if (!left().length) { const i = steps.indexOf(w.step); if (i + 1 < steps.length) { w.step = steps[i + 1]; w.run = {}; delete w.set; if (S.sfx) setTimeout(() => sound.chime('level'), 300); } else finish('name'); }
        save();
      }
      j.step(); return { over: !!over };
    };
    return j;
  }
  function windowOf(ks, target) {
    const W = S.nch === 'all' ? ks.length : S.nch === 'auto' ? WIN : +S.nch; if (ks.length <= W) return ks;
    const t = target ? ks.indexOf(target) : Math.floor(ks.length / 2), from = Math.max(0, Math.min(ks.length - W, t - Math.floor(target ? Math.random() * W : W / 2))); return ks.slice(from, from + W);
  }

  /* ---- moving through a lesson ---- */
  function show(p) {
    parts[part].close?.(); sound.stop(); part = p; over = null; $('suggest').hidden = true; pending = null;
    ['l-cards', 'choices', 'l-tune', 'l-sing'].forEach(id => { $(id).hidden = !parts[p].blocks.includes(id); });
  }
  /** On a short screen, just far enough down to bring the work into view. The path is a flick away. */
  function settleView() { const m = document.querySelector('main[data-for=path]'); m.scrollTop = 0; m.scrollTop = Math.max(0, Math.min($('stage').offsetTop - m.offsetTop - 8, m.scrollHeight - m.clientHeight)); }
  function openPart(p) { show(p); mode = 'stage'; if (!sidesOf(P, cur()).includes(p)) hand(P.cur).part = p; job = stageJob(p); head(); parts[p].open(job); ui.desc(parts[p].says()); dev(); settleView(); }
  /** A side turns gold. */
  function finish(p) {
    const s = P.cur, st = cur(), h = hand(s), was = sidesOf(P, st); if (!was.includes(p)) P.sides[st.key] = L.partsOf(st).filter(q => q === p || was.includes(q));
    if (h.skip) h.skip = h.skip.filter(q => q !== p); if (p === 'sing') skips = 0; delete h.tol; if (S.sfx) setTimeout(() => sound.chime('level'), 380);
    settle(s); const side = $('shead').querySelector('.bighex, .biglat'); side?.classList.remove('won'); requestAnimationFrame(() => side?.classList.add('won'));
  }
  /** After a part is done or skipped: on to the next one, or the stage is mastered. Returns the part that comes next. */
  function settle(s) {
    const st = STAGES[s], next = L.partNow(P, s, leftOut());
    if (next) over = { label: `Next: ${PARTS[next]}`, go: () => openPart(next) };
    else if (s === P.done) {
      P.done = s + 1; just = s; const open = L.partsOf(st).filter(p => !sidesOf(P, st).includes(p)); delete P.sp[s]; progress.cover(covered());
      const fin = atEnd(), tail = open.length ? `${open.map(p => PARTS[p]).join(' and ')} is still open, for whenever you like.` : fin ? 'The whole path is yours.' : 'The next stage is open.';
      toast(st.type === 'r' ? `${st.key} mastered` : `The ${st.L}-odd-limit, mastered`, tail);
      over = fin ? { label: 'Practise', go: () => openPart('name') } : { label: 'Next stage', go: () => goTo(P.done) };
    } else over = atEnd() ? { label: 'Practise', go: () => openPart(part) } : { label: 'Back to the path', go: () => goTo(P.done) };
    save(); drawPath(); tabs(); return next;
  }
  function skip() {
    const h = hand(P.cur); if (mode === 'review') return skipReview();
    h.skip = [...new Set([...(h.skip ?? []), 'sing'])]; skips++; const next = settle(P.cur);
    if (skips === 2) toast('Singing can stay out', 'Options, under The path, has a switch that leaves it out of every lesson.');
    if (next) openPart(next); else { const go = over.go; go(); }
  }
  function goTo(s) {
    mode = 'stage'; D = null; RV = null; P.cur = s; save(); drawPath();
    const st = cur(), open = L.partsOf(st).filter(p => !sidesOf(P, st).includes(p));
    openPart(s < P.done ? open[0] ?? 'name' : L.partNow(P, s, leftOut()) ?? open[0] ?? 'name');
  }
  const canOpen = p => S.dev || mastered() || sidesOf(P, cur()).includes(p) || (P.sp[P.cur]?.skip ?? []).includes(p) || p === L.partNow(P, P.cur, leftOut()) || (p === 'sing' && S.noSing);
  const covered = () => STAGES.slice(0, P.done).filter(st => st.type === 'r' && sidesOf(P, st).includes('name')).map(st => st.key);

  /* ---- the panel ---- */
  const title = () => { const st = cur(); return st.type === 'r' ? cap(info(st.key).name) : `The ${st.L}-odd-limit`; };
  const meta = () => { const st = cur(); return st.type === 'r' ? `${centsOf(st.key).toFixed(2)}¢ · ${etText(centsOf(st.key))}` : `${L.limitPool(st.L).length} ratios together`; };
  const words = (eyebrow, h2, m) => `<div class="sinfo"><span class="eyebrow">${eyebrow}</span><h2 id="l-title" class="${h2.length > 19 ? 'long' : ''}">${h2}</h2><p class="meta" id="l-meta">${m}</p><p class="desc" id="l-desc"></p></div>`;
  function head() {
    const st = cur(), eyebrow = `${st.L}-odd-limit · ${mastered() ? 'mastered' : st.type === 'r' ? `ratio ${st.j + 1} of ${st.of}` : 'all together'}`;
    $('shead').innerHTML = (st.type === 'r' ? `<button type="button" class="bighex sided" aria-label="Hear ${st.key}" title="Hear ${st.key}"><span class="hx"></span><b>${st.key}</b></button>`
      : `<button type="button" class="biglat" aria-label="Hear the root" title="Hear the root">${lattice(st.L)}<span class="gold">${lattice(st.L)}</span></button>`) + words(eyebrow, title(), meta());
    tabs(); drawSides(0);
  }
  function drawSides(f) {
    if (mode === 'review') { const h = $('shead').querySelector('.hx'); if (h) h.innerHTML = hex(RV.item && !RV.hidden ? reviewSides(RV.item) : null, part, f); return; }
    if (mode !== 'stage') return;
    const st = cur(), has = sidesOf(P, st);
    if (st.type === 'r') { const h = $('shead').querySelector('.hx'); if (h) h.innerHTML = hex(has, has.includes(part) ? null : part, f); } else { const g = $('shead').querySelector('.gold'), all = L.partsOf(st).length; if (g) g.style.clipPath = `inset(0 ${(100 - (has.length + (has.includes(part) ? 0 : f)) / all * 100).toFixed(1)}% 0 0)`; }
  }
  function tabs() {
    const el = $('parts'); el.hidden = mode === 'duel'; if (el.hidden) return;
    const review = mode === 'review', list = review ? PARTS_BY_KEY.slice(1) : L.partsOf(cur()), has = review ? [] : sidesOf(P, cur()), skipped = P.sp[P.cur]?.skip ?? [];
    el.style.setProperty('--n', list.length);
    el.innerHTML = list.map(p => { const on = has.includes(p), open = !on && !review && (mastered() || skipped.includes(p) || (p === 'sing' && S.noSing)), now = p === part;
      return `<button type="button" data-p="${p}" class="${on ? 'on' : open ? 'open' : ''}${now ? ' now' : ''}" ${now ? 'aria-current="step"' : ''} ${review || !canOpen(p) ? 'disabled' : ''} aria-label="${PARTS[p]}, ${on ? 'done' : now ? 'now' : open ? 'still open' : 'ahead'}">${PARTS[p]}</button>`; }).join('');
  }
  $('parts').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (p && !(p === part && !over)) openPart(p); });

  /* ---- the path and its slider ---- */
  function drawPath() {
    const path = $('path');
    path.innerHTML = STAGES.map((st, i) => {
      const state = mode === 'stage' && i === P.cur ? 'cur' : i < P.done ? 'done' : i === P.done ? 'open' : 'locked', has = sidesOf(P, st), all = L.partsOf(st).length, off = i > P.done;
      const say = state === 'locked' ? ', locked' : i < P.done ? `, mastered${has.length < all ? `, ${all - has.length} of ${all} parts still open` : ''}` : '', cls = `${state}${i === just ? ' just' : ''}${has.length || i < P.done ? ' sided' : ''}`;
      return st.type === 'r' ? `<button class="node r ${cls}" data-s="${i}" ${off ? 'disabled' : ''} aria-label="${st.key}${say}">${hex(has.length || i < P.done ? has : null)}<b>${st.key}</b></button>`
        : `<button class="node l ${cls}" data-s="${i}" ${off ? 'disabled' : ''} aria-label="Full ${st.L}-odd-limit${say}"><span class="lat">${lattice(st.L)}</span><small>${st.L}-limit</small></button>`;
    }).join('');
    just = -1; $('pcount').textContent = `${Math.min(P.done, STAGES.length)} / ${STAGES.length}`; reviewButton();
    requestAnimationFrame(layoutSlider); requestAnimationFrame(() => { const el = path.querySelector(`[data-s="${P.cur}"]`); if (el) path.scrollLeft = el.offsetLeft - path.clientWidth / 2 + el.offsetWidth / 2; });
  }
  const scrollMax = () => { const p = $('path'); return Math.max(1, p.scrollWidth - p.clientWidth); };
  const fracOf = el => Math.max(0, Math.min(1, (el.offsetLeft + el.offsetWidth / 2 - $('path').clientWidth / 2) / scrollMax()));
  const syncBall = () => { $('pslide').value = Math.round($('path').scrollLeft / scrollMax() * 1000); };
  function layoutSlider() {
    const nodes = $('path').querySelectorAll('.node'); if (!nodes.length) return;
    $('pfill').style.width = !P.done ? '0' : `calc((100% - 18px) * ${atEnd() ? 1 : fracOf(nodes[P.done])})`;
    $('pticks').innerHTML = STAGES.map((st, i) => st.type === 'l' ? `<i class="${i < P.done ? 'done' : ''}" style="left:${(fracOf(nodes[i]) * 100).toFixed(2)}%"></i>` : '').join(''); syncBall();
  }
  $('pslide').addEventListener('input', e => { const p = $('path'); p.style.scrollBehavior = 'auto'; p.scrollLeft = +e.target.value / 1000 * scrollMax(); p.style.scrollBehavior = ''; });
  $('path').addEventListener('scroll', syncBall, { passive: true }); addEventListener('resize', layoutSlider);
  $('path').addEventListener('click', e => { const b = e.target.closest('.node'); if (b && !b.disabled) goTo(+b.dataset.s); });

  /* ---- reviews: ratios come back further and further apart, in a different part each time ---- */
  const stageOf = id => STAGES.find(st => st.key === id), due = () => progress.due().filter(id => /^\d+\/\d+$/.test(id) && id !== '2/1');
  const reviewSides = it => stageOf(it.id) ? sidesOf(P, stageOf(it.id)) : PARTS_BY_KEY;
  function reviewButton() { const n = mode === 'review' ? 0 : due().length, ok = n && progress.covered().length > 1; $('reviewBtn').hidden = !ok; $('reviewBtn').innerHTML = `Review <b>${n}</b>`; }
  const knownFor = id => [...new Set([...progress.covered().filter(k => /^\d+\/\d+$/.test(k)), ...L.covered(P.done), id, '2/1'])].filter(k => k !== '1/1').sort((a, b) => centsOf(a) - centsOf(b));
  function review() {
    const ids = due().slice(0, SESSION); if (!ids.length) return goTo(P.cur);
    show(part); D = null; mode = 'review'; RV = { queue: ids.map(id => ({ id })), total: ids.length, right: 0, no: new Set(leftOut()), item: null, hidden: false }; drawPath(); nextReview();
  }
  function nextReview() {
    const it = RV.queue.shift(); if (!it) return endReview();
    if (!it.part || RV.no.has(it.part)) {
      const allowed = PARTS_BY_KEY.slice(1).filter(p => !RV.no.has(p) && (!/melody|chord/.test(p) || (knownFor(it.id).length > 3 && (p !== 'chord' || L.chordsWith(it.id, knownFor(it.id)).length))));
      it.part = L.reviewPart(reviewSides(it), progress.data.items[it.id]?.seen, allowed); it.of = it.part !== 'name' && !reviewSides(it).includes(it.part) ? 2 : 1; it.n = 0;
    }
    show(it.part); RV.item = it; RV.hidden = it.part === 'name'; job = reviewJob(it); reviewHead(); parts[part].open(job); ui.desc(parts[part].says()); dev(); settleView();
  }
  function reviewJob(it) {
    const { id, part: p } = it, known = knownFor(id), rest = known.filter(k => k !== id), set = p === 'name' ? L.drawReview(id, rest, missed()) : [], chords = p === 'chord' ? L.chordsWith(id, known) : null; let tries = Math.floor(Math.random() * 4);
    const j = {
      part: p, x: id, review: true, free: false, hand: {}, known, tiles: known, of: it.of, get n() { return it.n; }, get over() { return !!over; }, root: kind => kind === 'tune' ? 165 * 2 ** (Math.random() * .6) : anyRoot(), size: chords ? 2 : 3, sample: [id],
      notes: () => { const k = tries++; return chords ? chords[k % chords.length].notes : L.phraseWith(id, known, 3, k % 2 ? 'gap' : 'root'); },
      round(ok) { if (ok) { it.n++; if (it.n >= it.of) reviewed(it, true); } else reviewed(it, false); ui.step(ui.step.label); return { over: !!over }; },
      skip,
    };
    if (p === 'name') Object.assign(j, {
      tiles: () => [id, ...set].sort((a, b) => centsOf(a) - centsOf(b)), pick: () => id, says: () => 'Which ratio is this?', step: () => ui.step('One round', { f: it.n, count: `${it.n} / 1` }),
      answered(key, right, said) { progress.named(key, right); if (!right) mixUp(key, said); if (right) it.n = 1; RV.hidden = false; reviewed(it, right); reviewHead(); ui.desc(about(id)); j.step(); return { over: true }; },
    });
    return j;
  }
  function reviewed(it, ok) {
    progress.reviewed(it.id, ok, it.part); const st = stageOf(it.id);
    if (ok) { RV.right++; if (st && STAGES.indexOf(st) < P.done && !reviewSides(it).includes(it.part)) { P.sides[st.key] = L.partsOf(st).filter(q => q === it.part || sidesOf(P, st).includes(q)); save(); if (S.sfx) setTimeout(() => sound.chime('level'), 380); } }
    else if (!it.again) RV.queue.push({ id: it.id, part: it.part, of: 1, n: 0, again: true });   // it comes round once more before the end
    over = { label: RV.queue.length ? 'Next' : 'Finish', go: nextReview };
  }
  function skipReview() { RV.no.add('sing'); const it = RV.item; RV.queue.unshift({ id: it.id }); nextReview(); }
  function reviewHead() {
    const it = RV.item, i = info(it.id), left = RV.queue.length + (over ? 0 : 1);
    $('shead').innerHTML = `<button type="button" class="bighex ${RV.hidden ? '' : 'sided'}" aria-label="${RV.hidden ? 'Hear it again' : `Hear ${it.id}`}"><span class="hx"></span><b>${RV.hidden ? '?' : it.id}</b></button>${words(`Review · ${left} left`, RV.hidden ? 'Which is it?' : cap(i.name || it.id), RV.hidden ? 'A ratio you know' : `${i.cents.toFixed(2)}¢ · ${etText(i.cents)}`)}`;
    tabs(); drawSides(0);
  }
  function endReview() {
    const n = RV.total, more = due().length; show('name'); RV.item = null; RV.hidden = false; $('choices').innerHTML = ''; job = { n, of: n };
    $('shead').innerHTML = `<div class="bighex sided"><span class="hx"></span><b>${n}</b></div>${words('Review', 'Done for now', `${n} ${n === 1 ? 'ratio' : 'ratios'} reviewed`)}`; $('shead').querySelector('.hx').innerHTML = hex(PARTS_BY_KEY);
    tabs(); ui.desc(more ? `${more} more ${more === 1 ? 'is' : 'are'} due whenever you like.` : 'Each one comes back later, further apart.');
    $('sprog').innerHTML = `<span class="label stepl">Reviewed</span><div class="mbar"><i style="width:100%"></i></div><b>${n} / ${n}</b>`; if (S.sfx) sound.chime('level');
    over = { label: 'Back to the path', go: () => goTo(P.cur) }; ui.bar({ left: 'Root', leftOff: true, main: '', right: 'Review more', rightOff: !more }); RV.end = true;
  }
  $('reviewBtn').addEventListener('click', review);

  /* ---- duels over a pair that keeps getting mixed up ---- */
  function mixUp(key, said) {
    const pk = pairKey(key, said), n = progress.mixUp(pk); if (n < 2 || mode !== 'stage') return;
    pending = pk.split('|'); $('suggestText').innerHTML = `You have mixed up <span class="m">${pending[0]}</span> and <span class="m">${pending[1]}</span> ${n === 2 ? 'twice' : `${n} times`}. Practise just those two?`; $('suggest').hidden = false;
  }
  function duel(a, b) {
    [a, b] = pairKey(a, b).split('|'); show('name'); mode = 'duel'; D = { a, b, streak: 0, need: S.duelNeed, bag: [] };
    const hexOf = k => `<button type="button" class="bighex" data-hear="${k}" aria-label="Hear ${k}">${hex()}<b>${k}</b></button>`;
    $('shead').innerHTML = `<div class="duelvs">${hexOf(a)}<em>or</em>${hexOf(b)}</div><div class="sinfo"><span class="eyebrow">Mix-up duel</span><h2>${a} or ${b}</h2><p class="meta">${Math.abs(centsOf(a) - centsOf(b)).toFixed(1)}¢ apart</p><p class="desc" id="l-desc" hidden></p><button type="button" class="leave" id="leaveDuel">Leave duel</button></div>`;
    tabs();
    job = {
      part: 'name', free: false, get n() { return D.streak; }, get of() { return D.need; }, tiles: () => [a, b], root: anyRoot, says: () => '', step: () => ui.step('In a row', { f: Math.min(1, D.streak / D.need), count: `${Math.min(D.streak, D.need)} / ${D.need}` }),
      pick(last, inARow) {
        if (!D.bag.length) D.bag = [a, a, b, b].map(k => [Math.random(), k]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
        let i = D.bag.length - 1; if (inARow >= 3 && D.bag[i] === last) { i = D.bag.findIndex(k => k !== last); if (i < 0) { D.bag = []; return last === a ? b : a; } } return D.bag.splice(i, 1)[0];
      },
      answered(key, ok) {
        progress.named(key, ok); D.streak = ok ? D.streak + 1 : 0;
        if (D.streak >= D.need) { progress.clearPair(pairKey(a, b)); if (S.sfx) setTimeout(() => sound.chime('level'), 380); toast('Duel won', `${D.need} in a row on ${a} and ${b}. The pair is off your mix-up list.`); over = { label: 'Back to the path', go: () => goTo(P.cur) }; }
        job.step(); return { over: !!over };
      },
    };
    parts.name.open(job); dev();
  }
  $('suggestGo').addEventListener('click', () => { if (pending) duel(...pending); });
  $('suggestNo').addEventListener('click', () => { pending = null; $('suggest').hidden = true; });

  /* ---- buttons and keys ---- */
  const main = () => { if (over) over.go(); else parts[part].main(); };
  $('play').addEventListener('click', main);
  $('l-left').addEventListener('click', () => parts[part].left());
  $('l-right').addEventListener('click', () => { if (RV?.end && mode === 'review') review(); else parts[part].right(); });
  $('l-cards').addEventListener('click', e => { const c = e.target.closest('[data-ci]')?.dataset.ci; if (c !== undefined) parts[part].card?.(c === 'line' ? c : +c); });
  $('choices').addEventListener('click', e => { const b = e.target.closest('.choice'); if (b) parts[part].tap?.(b.dataset.id); });
  $('shead').addEventListener('click', e => {
    if (e.target.closest('#leaveDuel')) return goTo(P.cur);
    const big = e.target.closest('button.bighex, .biglat'); if (!big) return;
    const own = big.dataset.hear ?? (mode === 'review' ? RV.item?.id : cur().type === 'r' ? cur().key : null);
    if (mode === 'review' && RV.hidden) return parts.name.hex();
    if (!own) return part === 'tune' || part === 'sing' ? parts[part].hex() : sound.play([{ hz: parts[part].test?.round?.root ?? 196, at: 0, dur: 1.6 }], { tone: kit.tone() });
    if (['hear', 'tune', 'sing'].includes(part)) return parts[part].hex();
    const r = anyRoot(), d = sound.play([r, r * info(own).ratio].map(hz => ({ hz, at: 0, dur: 1.8 })), { tone: kit.tone() });   // from a new starting note each time
    clearTimeout(ui.light.t); $('shead').querySelectorAll('.lit').forEach(h => h.classList.remove('lit')); big.classList.add('lit'); ui.light.t = setTimeout(() => big.classList.remove('lit'), d * 1000);
  });
  document.addEventListener('keydown', e => {
    if (!active() || sheetOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    const at = document.activeElement?.tagName; if (at === 'SELECT' || at === 'INPUT') return;   // let the keyboard operate a focused control
    if (e.key === ' ' || e.key === 'Enter') { if (e.key === 'Enter' && at === 'BUTTON') return; e.preventDefault(); if (!$('play').disabled) main(); return; }
    if (parts[part].key?.(e)) return e.preventDefault();
    if (/^[hr]$/i.test(e.key)) return $('l-left').click();
    if (+e.key >= 1 && +e.key <= 9 && !$('choices').hidden) $('choices').querySelectorAll('.choice')[+e.key - 1]?.click();
  });
  addEventListener('resize', () => { clearTimeout(startPath.t); startPath.t = setTimeout(() => { if (active() && !over) parts[part].resize?.(); }, 120); });

  /* ---- options ---- */
  $('tone').innerHTML = Object.entries(TONES).map(([k, t]) => `<button data-v="${k}">${t.name}</button>`).join('');
  const flags = (el, on) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!!on(b.dataset.v))));
  function markOpts() {
    $('devbar').hidden = !S.dev; $('unlockAll').textContent = S.dev ? 'The whole path is open' : 'Unlock the whole path'; markSeg($('dneed'), S.duelNeed); markSeg($('tone'), toneOf(S.timbre)); markSeg($('nch'), S.nch); markSeg($('o-sing'), !S.noSing);
    flags($('mode'), k => S.pb[k]); flags($('vary'), k => S[k]); flags($('fxset'), k => S[k]); document.body.classList.toggle('calm', !S.motion);
  }
  const opt = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f(b.dataset.v); saveS(); markOpts(); });
  opt('mode', k => { if (S.pb[k] && playbacks().length === 1) return; S.pb[k] = !S.pb[k]; });   // one playback always stays on
  opt('tone', k => { S.timbre = k; sound.play([UNI, UNI * 5 / 4].map(hz => ({ hz, at: 0, dur: 1.8 })), { tone: k }); });
  opt('vary', k => { S[k] = !S[k]; }); opt('fxset', k => { S[k] = !S[k]; }); opt('nch', k => { S.nch = k; }); opt('o-sing', v => { S.noSing = v !== 'true'; });
  opt('dneed', v => { S.duelNeed = +v; if (D && !over) { D.need = +v; job.step(); } });
  $('unlockAll').addEventListener('click', e => confirmTap(e.currentTarget, 'Unlock the whole path', 'Tap again to unlock', () => { P.done = STAGES.length; S.dev = true; save(); saveS(); markOpts(); goTo(P.cur); toast('The whole path is open', 'Tap any stage, then any of its parts.'); }));
  $('resetprog').addEventListener('click', e => confirmTap(e.currentTarget, 'Restart the path', 'Tap again to restart', () => { P = L.readPath(null); S.dev = false; save(); saveS(); markOpts(); closeSheet(); goTo(0); }));

  /* ---- the developer bar: straight to any section ---- */
  function sections() { const st = cur(), out = []; L.partsOf(st).forEach(p => { if (p === 'name' && st.type === 'r') L.nameSteps(P.cur).forEach(k => out.push([`name${k}`, `Name · ${['the nearest', 'the two nearest', 'mixed review'][k]}`])); else out.push([p, PARTS[p]]); }); return [...out, ['done', 'All sides gold']]; }
  const section = () => part === 'name' && cur().type === 'r' ? `name${job.free ? 2 : P.sp[P.cur]?.name?.step ?? 0}` : part;
  function dev() { if (!S.dev) return; $('devbar').classList.toggle('off', mode !== 'stage'); if (mode !== 'stage') return; $('devsec').innerHTML = sections().map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); $('devsec').value = section(); }
  function jump(id) {
    const st = cur(), s = P.cur;
    if (id === 'done') { P.sides[st.key] = L.partsOf(st); delete P.sp[s]; if (s === P.done) P.done++; progress.cover(covered()); save(); drawPath(); return openPart('name'); }
    const p = id.replace(/\d/, ''), h = hand(s); P.sides[st.key] = sidesOf(P, st).filter(q => q !== p); h.n[p] = 0; if (h.skip) h.skip = h.skip.filter(q => q !== p); if (p === 'name') h.name = { step: +(id.slice(4) || 0), run: {} };
    save(); drawPath(); openPart(p);
  }
  $('devsec').addEventListener('change', e => jump(e.target.value));
  $('devskip').addEventListener('click', () => {
    const list = sections().map(x => x[0]), after = list[list.indexOf(section()) + 1], has = sidesOf(P, cur());
    if (part === 'name' && !job.free && /^name/.test(after)) return jump(after);   // the next step of naming
    if (has.includes(part)) return after === 'done' ? jump(after) : openPart(after.replace(/\d/, ''));
    P.sides[cur().key] = L.partsOf(cur()).filter(q => q === part || has.includes(q)); settle(P.cur); over.go();
  });

  let raf = 0; const loop = now => { raf = requestAnimationFrame(loop); parts[part].tick?.(now); };
  markOpts(); goTo(P.cur);
  return {
    /** Ratios named to mastery so far, for the other rooms. */
    covered, review, due: () => due().length, duel,
    enter() { requestAnimationFrame(layoutSlider); reviewButton(); parts[part].resize?.(); settleView(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    leave() { cancelAnimationFrame(raf); sound.stop(); if (part === 'sing' || part === 'tune' || part === 'hear') { const o = over; if (!o) { parts[part].close(); parts[part].open(job); } else parts[part].close(); } },
    options() { parts[part].options?.(); if (mode === 'stage' && part === 'sing' && S.noSing && !mastered() && !over && !job.free) { const n = L.partNow(P, P.cur, leftOut()); if (n) return openPart(n); } if (mode === 'stage') tabs(); },
    test: { get part() { return part; }, get mode() { return mode; }, get job() { return job; }, get over() { return over; }, get round() { return parts[part].test?.round; }, get P() { return P; }, parts, openPart, goTo },
  };
}
