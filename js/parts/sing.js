// Sing: match the upper note with your voice, then find it from the root alone. Any octave counts.
import { $ } from '../ui.js';
import { info } from '../lesson.js';
import { SING_ROOTS, SING_ZONES, SING_DRONE, saveS } from '../settings.js';
import { createVoice, createTrace, MIC_HELP } from '../voice.js';

const wrap = c => ((c % 1200) + 1200) % 1200, HEARD = 3;   // rounds with the note played first
const by = (v, up, down) => v > 0 ? up : down;

export function singPart({ sound, progress, ui, tone, S, live }) {
  const voice = createVoice({ onLost: () => { out('<span>The microphone was disconnected.</span>'); bar(); } }), { mic } = voice, trace = createTrace($('l-cv')), needle = $('l-needle');
  let job, x = null, blind = false, helped = false, busy = false, matched = false, wordsAt = 0, freeze = 0, timer = 0, drone = null;
  const out = html => { $('l-sout').innerHTML = html; }, note = html => { $('l-snote').innerHTML = html; };
  const rootHz = () => +S.sgRoot, rootName = () => SING_ROOTS.find(([hz]) => hz === rootHz())[1], cents = () => wrap(info(x).cents);
  const isBlind = () => job.free || job.review || !job.x ? true : job.n >= HEARD;
  function aim() {
    if (!job.x || !x) x = job.x ?? job.pick(); blind = isBlind(); helped = false; matched = false; voice.aim(cents(), { tol: S.sgTol, blind });
    ui.step(job.free ? 'Practice' : blind ? 'From the root alone' : 'Hear it, then sing it'); if (!job.x) ui.ask(x); ui.desc(says()); show(null);
  }
  const says = () => blind ? 'From the root alone: find the note and hold it.' : 'Listen, then hold that note. Any octave counts.';
  const sent = (notes, wait) => voice.block(performance.now() + sound.play(notes, { tone: tone() }) * 1000 + wait);
  const giveRoot = () => sent([{ hz: rootHz(), at: 0, dur: 1.4 }], 350);
  const giveBoth = () => sent([...(drone ? [] : [rootHz()]), rootHz() * info(x).ratio].map(hz => ({ hz, at: 0, dur: 1.7 })), 450);   // over the drone, only the upper note
  const cue = () => { if (!blind) giveBoth(); else if (!drone) giveRoot(); };
  /** The drone follows the microphone, the setting and the kind of round. */
  function setDrone() {
    const on = mic.on && (S.sgDrone === 'on' || (S.sgDrone === 'first' && !blind)); if (on === !!drone) return;
    if (on) drone = sound.hold(rootHz(), { tone: tone(), gain: .5, group: 'drone' }); else { drone.release(); drone = null; }
    voice.drone(on ? rootHz() : 0); voice.block(performance.now() + 500);
  }
  function next() { clearTimeout(timer); if (!job.x) x = null; aim(); setDrone(); cue(); bar(); }
  function bar(gold) {
    ui.bar({ left: 'Hear it', main: busy ? 'Connecting' : !mic.on ? 'Start mic' : matched ? 'Next' : 'Replay', mainOff: busy, gold, right: job.free ? 'Stop mic' : 'Skip', rightOff: job.free && !mic.on });
    marks();
  }
  function marks() { $('l-root').innerHTML = `Root <b>${rootName()}</b>`; $('l-zoneBtn').innerHTML = `Zone <b>±${S.sgTol}¢</b>`; $('l-droneBtn').innerHTML = `Drone <b>${SING_DRONE[S.sgDrone]}</b>`; $('l-zone').style.left = `${50 - S.sgTol}%`; $('l-zone').style.width = `${2 * S.sgTol}%`; }
  function show(dev, ok) { needle.style.opacity = dev == null ? .15 : 1; if (dev == null) return; needle.style.left = `${50 + Math.max(-50, Math.min(50, dev))}%`; needle.classList.toggle('ok', !!ok); }
  async function micOn() {
    busy = true; bar();
    try { sound.wake().catch(() => {}); if (await voice.start()) { note('Headphones help: the microphone then hears only you. <button type="button" class="linkish" data-quiet>Has the app gone quiet?</button>'); aim(); setDrone(); cue(); out(''); } }
    catch (e) { note(`${MIC_HELP[e?.name] ?? MIC_HELP.other} You can skip singing and come back to it.`); }
    busy = false; bar();
  }
  const micOff = () => { clearTimeout(timer); voice.stop(); setDrone(); $('l-lvl').style.width = '0'; show(null); };
  function hit(now, err) {
    const a = Math.abs(err), id = x, counts = !(helped && blind); progress.sung(id, err); if (S.sfx) sound.chime('lock');
    voice.rest(now, 1500); voice.block(now + 700); show(err, true); freeze = now + 1500; matched = true;
    out(`<i class="verdict ok">Matched.</i><b>${a < .5 ? '0¢' : `${a.toFixed(0)}¢ ${by(err, 'high', 'low')}`}</b><span>${counts ? '' : 'Once more, from the root alone.'}</span>`);
    const over = counts ? job.round(true, { id }).over : false; bar(true);
    timer = setTimeout(() => { if (over) { micOff(); return bar(true); } if (live() && mic.on) { next(); out(''); } }, 1500);
  }
  function miss(now, err) {
    show(err, false); freeze = now + 1200;
    out(`<i class="verdict no">Not yet.</i><b>${Math.abs(err).toFixed(0)}¢ ${by(err, 'high', 'low')}</b><span>Try a ${by(err, 'lower', 'higher')} note.</span>`);
  }
  $('l-root').addEventListener('click', () => { const k = SING_ROOTS.findIndex(([hz]) => hz === rootHz()); S.sgRoot = SING_ROOTS[(k + 1) % SING_ROOTS.length][0]; saveS(); voice.forget(); marks(); if (drone) { drone.release(); drone = null; setDrone(); } if (!matched && !drone) giveRoot(); });
  $('l-zoneBtn').addEventListener('click', () => { S.sgTol = SING_ZONES[(SING_ZONES.indexOf(+S.sgTol) + 1) % SING_ZONES.length]; saveS(); voice.zone(S.sgTol); marks(); });
  $('l-droneBtn').addEventListener('click', () => { const all = Object.keys(SING_DRONE); S.sgDrone = all[(all.indexOf(S.sgDrone) + 1) % all.length]; saveS(); marks(); if (mic.on) setDrone(); else note('The drone holds the root while you sing. It starts with the microphone.'); });
  $('l-snote').addEventListener('click', e => { if (e.target.closest('[data-quiet]')) note('Your system may be muting other sound while a microphone is open. On Windows, run <span class="m">mmsys.cpl</span> and set the Communications tab to “Do nothing”. A headset microphone also avoids it.'); });
  // the microphone never keeps running behind a hidden tab
  document.addEventListener('visibilitychange', () => { if (document.hidden && mic.on) { micOff(); out('<span>Paused while the tab was hidden.</span>'); if (job) bar(); } });
  addEventListener('pagehide', () => mic.stop());

  return {
    blocks: ['l-sing'], says,
    open(j) { job = j; x = null; voice.forget(); aim(); out('<span>Nothing you sing is recorded or sent.</span>'); note('Pick a root that suits your voice. Headphones help.'); bar(); },
    main() { if (busy) return; if (!mic.on) micOn(); else if (matched) { next(); out(''); } else if (blind) giveRoot(); else giveBoth(); },
    left() { if (blind && !matched) helped = true; giveBoth(); },
    right() { if (job.free) { micOff(); bar(); } else job.skip(); },
    hex() { this.left(); ui.light(1.7); },
    tick(now) {
      const f = mic.on ? voice.read(now, rootHz()) : null;
      if (f) {
        $('l-lvl').style.width = `${f.level * 100}%`;
        if (f.event === 'match') hit(now, f.err); else if (f.event === 'try') miss(now, f.err);
        if (now > freeze) {
          if (blind) show(null); else if (f.c !== null) show(f.dev, f.ok); else if (f.silent) show(null);
          if (!matched && now - wordsAt > 120) { wordsAt = now; out(f.c === null ? '<span>Listening for your voice.</span>' : f.state === 'wait' ? '<span>Listen first, then sing.</span>' : blind ? '<span>Hold it steady.</span>' : `<b>${f.ok ? 'In tune' : `${Math.abs(f.dev).toFixed(0)}¢ ${by(f.dev, 'high', 'low')}`}</b><span>${f.ok ? 'Hold it.' : `Sing ${by(f.dev, 'lower', 'higher')}.`}</span>`); }
        }
      }
      $('l-hold').style.width = `${(f?.hold ?? 0) * 100}%`;
      const seen = x && (!blind || matched);
      trace(now, voice.trail, { target: seen ? { c: cents(), tol: S.sgTol, label: x } : null, empty: mic.on ? '' : 'Your pitch is drawn here' });
    },
    options() { if (mic.on) { micOff(); bar(); } voice.forget(); },
    close: micOff,
    test: { get x() { return x; }, get blind() { return blind; }, mic, next, get drone() { return !!drone; }, hit: err => hit(performance.now(), err) },
  };
}
