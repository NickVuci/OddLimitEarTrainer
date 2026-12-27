// Sing: hear an interval (or only its root), then find the upper note with your voice. Any octave counts.
import { $ } from './ui.js';
import { S, saveS, remember, SING_ROOTS, SING_ZONES } from './settings.js';
import { toneOf } from './sound.js';
import { activeIds } from './sets.js';
import { createVoice, createTrace, diff, MIC_HELP } from './voice.js';
import { createRing } from './ring.js';

const CUES = { hear: 'Hear it first', root: 'From the root', free: 'Free' };
const wrap = c => ((c % 1200) + 1200) % 1200;
const sgn = x => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(0)}¢`;

export function startSing({ sound, progress, scope, active }) {
  const ring = createRing($('s-ring'), { onPick: id => { if (cue !== 'free') { pinned = id; aim(id); hear(); } } });
  const voice = createVoice({ onLost: () => { micBar(); note('The microphone was disconnected. Start it to sing again.'); } }), { mic } = voice, trace = createTrace($('s-cv'));
  let cue = CUES[remember.get('cue', '')] ? remember.get('cue') : 'hear';
  let set, ids = [], target = null, pinned = null, drone = null, raf = 0, last = null, advance = 0, wordsAt = 0;
  const item = id => set.byId.get(id), fold = id => wrap(item(id).cents), rootHz = () => +S.sgRoot;
  const rootName = () => SING_ROOTS.find(([hz]) => hz === rootHz())[1];

  function choose() {
    if (pinned) return pinned;
    const from = ids.filter(id => id !== target || ids.length < 2);
    const need = id => { const s = progress.data.items[id]?.sing; return !s?.n ? 3 : 1 + Math.min(3, s.err / s.n / 5); };
    let x = Math.random() * from.reduce((a, id) => a + need(id), 0); for (const id of from) { x -= need(id); if (x < 0) return id; } return from.at(-1);
  }
  function aim(id) {
    target = id; voice.aim(id ? fold(id) : null, { tol: S.sgTol }); ring.show(set, ids); ring.hand(null);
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
    voice.block(performance.now() + sound.play(notes, { tone: toneOf(S.timbre) }) * 1000 + 450);
  }
  const giveRoot = () => { voice.block(performance.now() + sound.play([{ hz: rootHz(), at: 0, dur: 1.4 }], { tone: toneOf(S.timbre) }) * 1000 + 350); };
  function next() { clearTimeout(advance); pinned = null; aim(choose()); if (cue === 'hear') hear(); else giveRoot(); }
  function setDrone(on) {
    if (on && !drone) drone = sound.hold(rootHz(), { tone: toneOf(S.timbre), gain: .5, group: 'drone' }); else if (!on && drone) { drone.release(); drone = null; }
    voice.block(performance.now() + 600); $('s-drone').setAttribute('aria-pressed', String(!!drone));
  }

  /* ---- microphone ---- */
  function micBar() { const b = $('s-mic'); $('s-micLabel').textContent = mic.on ? (cue === 'free' ? 'Stop' : 'Next') : 'Start mic'; b.classList.toggle('live', mic.on); $('s-stop').hidden = !mic.on; if (!mic.on) { $('s-lvl').style.width = '0'; ring.hand(null); read('', ''); } }
  async function micOn() {
    const b = $('s-mic'); b.disabled = true; $('s-micLabel').textContent = 'Connecting';
    try {
      sound.wake().catch(() => {});
      if (await voice.start()) { note('Headphones keep the drone out of the microphone. <button type="button" class="linkish" id="s-quiet">Has the app gone quiet?</button>'); if (cue === 'hear') hear(); else if (cue === 'root') giveRoot(); }
    } catch (e) { note(`${MIC_HELP[e?.name] ?? MIC_HELP.other} The other rooms work without it.`); }
    b.disabled = false; micBar();
  }
  const micOff = () => { voice.stop(); micBar(); };
  const read = (you, dir) => { $('s-you').textContent = you || 'You: —'; $('s-dir').textContent = dir || (mic.on ? 'Listening for your voice' : 'Microphone off'); };

  function matched(now, e) {
    progress.sung(target, e); if (S.sfx) sound.chime('lock');
    voice.rest(now, 1600); voice.block(now + 700);   // sing again only after leaving the pitch
    ring.mark({ [target]: 'right' }); const i = item(target);
    ring.say({ top: '<i class="verdict ok">Matched.</i>', big: i.label, line1: `${sgn(e)} on average`, line2: pinned ? 'Again, or press Next' : i.name || '', tone: 'ok' });
    clearTimeout(advance); advance = setTimeout(() => { if (!active() || !mic.on) return; if (pinned) { ring.mark({ [target]: 'target' }); words(); } else next(); }, 1700);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    voice.drone(drone && cue !== 'free' ? rootHz() : 0);   // singing freely, the root is worth seeing too
    const f = voice.read(now, rootHz()); let near = null, nd = Infinity;
    if (f) {
      $('s-lvl').style.width = `${f.level * 100}%`;
      if (f.c !== null) {
        nd = Math.abs(diff(f.c, 0)); for (const id of ids) { const d = Math.abs(diff(f.c, fold(id))); if (d < nd) { nd = d; near = id; } }
        const dev = cue === 'free' ? diff(f.c, near ? fold(near) : 0) : f.dev, ok = Math.abs(dev) <= S.sgTol;
        if (cue === 'free' && voice.trail.length) voice.trail.at(-1).ok = ok;
        ring.hand(f.c, ok); needle(dev, ok);
        if (now - wordsAt > 110) {
          wordsAt = now;
          if (cue === 'free') { const i = near && item(near); if (near !== last) { last = near; ring.mark(near ? { [near]: 'lit' } : {}); } ring.say({ top: 'Nearest', big: i ? i.label : '1/1', line1: i ? i.name : 'the root', line2: sgn(dev), tone: ok ? 'ok' : '' }); read(`You: ${Math.round(f.c)}¢`, ok ? 'In tune' : dev > 0 ? 'A little high' : 'A little low'); }
          else read(`You: ${Math.round(f.c)}¢${near && near !== target && nd <= 40 ? ` · near ${item(near).label}` : ''}`, f.state === 'rest' ? 'Matched' : f.state === 'wait' ? 'Listen first, then sing' : ok ? 'In tune, hold it' : `${sgn(dev)} · sing ${dev > 0 ? 'lower' : 'higher'}`);
        }
        if (f.event === 'match') matched(now, f.err);
      } else if (f.silent) { needle(null); ring.hand(null); if (now - wordsAt > 110) { wordsAt = now; read('', ''); } }
    }
    ring.hold(cue === 'free' ? null : fold(target), f?.hold ?? 0);
    const few = ids.length <= 14, aimed = cue !== 'free' && target;
    trace(now, voice.trail, {
      target: aimed ? { c: fold(target), tol: S.sgTol, label: item(target).label } : null, empty: mic.on ? '' : 'Your pitch is drawn here',
      lines: ids.filter(id => !(aimed && id === target) && (few || id === near)).map(id => ({ c: fold(id), label: item(id).label, prime: item(id).prime, near: id === near })),
    });
  }
  function needle(dev, ok) { const n = $('s-needle'); n.style.opacity = dev == null ? .2 : 1; if (dev == null) return; n.style.left = `${50 + Math.max(-50, Math.min(50, dev))}%`; n.classList.toggle('ok', ok); }

  /* ---- the room ---- */
  function load() {
    set = scope.set; ids = activeIds(set).filter(id => fold(id) > 1 && fold(id) < 1199);
    if (!ids.length) ids = set.order.filter(id => fold(id) > 1); pinned = set.focus && ids.includes(set.focus) ? set.focus : null; target = null; last = null; voice.forget(); aim(cue === 'free' ? null : choose());
  }
  const mark = () => { $('s-cue').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cue))); $('s-root').innerHTML = `Root <b>${rootName()}</b>`; $('s-zoneBtn').innerHTML = `Zone <b>±${S.sgTol}¢</b>`; $('s-zone').style.left = `${50 - S.sgTol}%`; $('s-zone').style.width = `${2 * S.sgTol}%`; };
  $('s-cue').innerHTML = Object.entries(CUES).map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
  $('s-cue').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cue = b.dataset.v; remember.set('cue', cue); mark(); last = null; aim(cue === 'free' ? null : target ?? choose()); micBar(); });
  $('s-mic').addEventListener('click', () => { if (!mic.on) micOn(); else if (cue === 'free') micOff(); else next(); });
  $('s-stop').addEventListener('click', micOff);
  $('s-hear').addEventListener('click', hear);
  $('s-drone').addEventListener('click', () => setDrone(!drone));
  $('s-root').addEventListener('click', () => { const k = SING_ROOTS.findIndex(([hz]) => hz === rootHz()); S.sgRoot = SING_ROOTS[(k + 1) % SING_ROOTS.length][0]; saveS(); mark(); words(); voice.forget(); if (drone) { setDrone(false); setDrone(true); } giveRoot(); });
  $('s-zoneBtn').addEventListener('click', () => { S.sgTol = SING_ZONES[(SING_ZONES.indexOf(+S.sgTol) + 1) % SING_ZONES.length]; saveS(); mark(); voice.zone(S.sgTol); if (target && cue !== 'free') ring.zone(fold(target), S.sgTol); });
  $('s-note').addEventListener('click', e => { if (e.target.id === 's-quiet') note('Your system may be muting other sound while a microphone is open. On Windows, run <span class="m">mmsys.cpl</span> and set the Communications tab to “Do nothing”. A USB or headset microphone also avoids it.'); });
  document.addEventListener('keydown', e => { if (!active() || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; if (e.key === ' ') { e.preventDefault(); $('s-mic').click(); } else if (/^[hr]$/i.test(e.key)) hear(); });
  // the microphone never keeps running behind a hidden tab
  document.addEventListener('visibilitychange', () => { if (document.hidden && mic.on) { micOff(); setDrone(false); note('Paused while the tab was hidden.'); } });
  addEventListener('pagehide', () => { mic.stop(); });
  mark(); scope.onChange(() => { if (active()) load(); });

  return {
    enter() { if (set !== scope.set) load(); else aim(target ?? (cue === 'free' ? null : choose())); mark(); micBar(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    leave() { cancelAnimationFrame(raf); clearTimeout(advance); micOff(); setDrone(false); sound.stop(); },
    options() { voice.forget(); if (mic.on) micOff(); },
    test: { get target() { return target; }, get item() { return item(target); } },
  };
}
