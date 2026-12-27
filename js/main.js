// XenEar: four rooms around one set of intervals, one sound engine and one progress record.
import { $, wireSheets, openSheet, closeSheet, sheetOpen, markSeg, toast } from './ui.js';
import { S, saveS, remember } from './settings.js';
import { createSound, toneOf } from './sound.js';
import { createProgress } from './progress.js';
import { createScope, startPicker } from './picker.js';
import { startPath } from './path.js';
import { startPractice } from './practice.js';
import { startSing } from './sing.js';
import { startTune } from './tune.js';
import { startReport } from './report.js';
import { activeIds } from './sets.js';

const ROOMS = ['path', 'practice', 'sing', 'tune'];
const progress = createProgress(), scope = createScope({ progress });
let warned = false;
const sound = createSound({ onProblem: e => { console.warn(e); if (!warned) { warned = true; toast('No sound yet', 'Tap a button to try again. Check that the page is allowed to play sound.'); setTimeout(() => { warned = false; }, 8000); } } });

let room = null, leaving = false;
const is = name => () => room === name;
const rooms = {};
wireSheets();

rooms.path = startPath({ sound, progress, active: is('path'), sing: spec => { scope.visit(spec); go('sing'); } });
progress.cover(rooms.path.covered());   // ratios mastered on the path come back for review
rooms.practice = startPractice({ sound, progress, scope, active: is('practice') });
rooms.sing = startSing({ sound, progress, scope, active: is('sing') });
rooms.tune = startTune({ sound, progress, scope, active: is('tune') });
startPicker({ scope, progress, sound, tone: () => toneOf(S.timbre), openPractice: () => { closeSheet(false); go('practice'); } });
startReport({ progress, scope, openPractice: () => go('practice'), beforeReload: () => { leaving = true; } });

function show(name) {
  if (room === name) return;
  rooms[room]?.leave?.(); room = name;
  document.querySelectorAll('[data-for]').forEach(el => { el.hidden = el.dataset.for !== name; });
  document.querySelectorAll('#tabs a').forEach(a => { if (a.dataset.room === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  remember.set('room', name); rooms[name].enter?.();
}
function go(name) { if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`); show(name); }
const wanted = () => ROOMS.includes(location.hash.slice(1)) ? location.hash.slice(1) : null;
$('tabs').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); go(a.dataset.room); });
addEventListener('hashchange', () => show(wanted() ?? room));

/* the set, named in every room */
function nameSet() {
  const { set } = scope, note = set.note || `${activeIds(set).length} intervals`;
  document.querySelectorAll('.setbar').forEach(b => { b.querySelector('.settitle').textContent = set.title; b.querySelector('.setnote').textContent = note; b.setAttribute('aria-label', `Set: ${set.title}, ${note}. Change`); });
  document.querySelectorAll('[data-back]').forEach(b => { b.hidden = !scope.visiting; });
}
scope.onChange(nameSet); nameSet();
document.querySelectorAll('.setbar').forEach(b => b.addEventListener('click', () => { sound.stopNotes(); openSheet('setSheet2', b); }));
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => scope.back()));

/* options that belong to no single room; the path wires its own */
$('openSet').addEventListener('click', e => openSheet('setSheet', e.currentTarget));
$('openReport').addEventListener('click', e => openSheet('reportSheet', e.currentTarget));
const flags = { 'o-all': 'pAll', 'o-root': 'pSameRoot', 'o-go': 'goOn', 'o-noise': 'noise' };
const markFlags = () => { Object.entries(flags).forEach(([id, k]) => markSeg($(id), !!S[k])); $('o-gate').value = S.gate; };
Object.entries(flags).forEach(([id, k]) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S[k] = b.dataset.v === 'true'; saveS(); markFlags(); }));
$('o-gate').addEventListener('input', e => { S.gate = +e.target.value; saveS(); });
$('setSheet').addEventListener('sheet-close', () => rooms[room]?.options?.());
markFlags();
// a sheet covers the room, so the room's keys rest while it is open
addEventListener('keydown', e => { if (!sheetOpen()) return; if (e.key === 'Escape') closeSheet(); if (!e.target.closest?.('.sheet')) e.stopPropagation(); }, true);

/* light and dark: follows the device until you choose */
{
  const root = document.documentElement, sys = matchMedia('(prefers-color-scheme: dark)'), b = document.querySelector('.nv-theme');
  const cur = () => root.dataset.theme === 'light' || root.dataset.theme === 'dark' ? root.dataset.theme : sys.matches ? 'dark' : 'light';
  const sync = () => { const dark = cur() === 'dark', l = `Switch to ${dark ? 'light' : 'dark'} theme`; b.classList.toggle('is-dark', dark); b.setAttribute('aria-label', l); b.title = l; b.setAttribute('aria-pressed', String(dark)); document.dispatchEvent(new CustomEvent('nv-theme', { detail: cur() })); };
  b.addEventListener('click', () => { root.dataset.theme = cur() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch { /* not kept */ } sync(); });
  sys.addEventListener('change', sync); new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); sync();
}

show(wanted() ?? (ROOMS.includes(remember.get('room', '')) ? remember.get('room') : 'path'));
if (new URLSearchParams(location.search).has('test')) window.xenear = { rooms, scope, progress, sound, S, go, get leaving() { return leaving; } };
