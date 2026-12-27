// Tune: slide the upper note until it locks. The first round shows the beats; after that it's by ear.
import { $ } from '../ui.js';
import { info } from '../lesson.js';
import { createTuner, offTarget, beatWords } from '../tuner.js';

const BASE = [6, 5, 4], WIDEST = 15;

export function tunePart({ sound, progress, ui, tone, S }) {
  const tuner = createTuner({ sound, dial: $('l-dial'), fine: $('l-fine'), tone });
  const strip = $('l-beats').querySelector('i'), words = $('l-beats').querySelector('span'), out = html => { $('l-tout').innerHTML = html; };
  let job, T = null, beats = false, x = 0, prev = 0, said = null;
  const base = () => job.review ? 8 : BASE[Math.min(2, job.n)], zone = () => Math.max(base(), job.hand.tol ?? 0);
  const guided = () => !!job.x && !job.free && !job.review && job.n === 0, shown = () => tuner.live() && (T.guided || beats);
  const idle = () => { T = null; tuner.set(null); out('<span>Both notes sound until you lock in.</span>'); head(); bar(); };
  function head() { ui.step(job.free ? 'Practice' : (T?.guided ?? guided()) ? 'Watch the beats' : 'By ear'); if (!job.x) ui.ask(T ? T.it.key : null); }
  function bar(gold) {
    const live = tuner.live();
    ui.bar({ left: T && !live ? 'Compare' : 'Target', leftOff: !T, main: live ? 'Lock in' : T ? 'Next' : 'Start', gold, right: 'Beats', rightOn: T?.guided && live ? true : beats, rightOff: !!T?.guided && live });
    $('l-beats').classList.toggle('off', !shown());
  }
  function next() {
    const it = info(job.x ?? job.pick()), z = zone();
    T = { it: { key: it.key, cents: it.cents, just: it }, root: job.root('tune'), z, ...offTarget(it.cents, z), guided: guided(), helped: false }; T.helped = beats && !T.guided;
    tuner.set(T); out('<span>Drag the ruler. Slow drags are finer.</span>'); head(); tuner.start(); said = null; bar();
  }
  function lock() {
    const err = tuner.lock(), a = Math.abs(err), ok = a <= T.z, key = T.it.key;
    if (!T.helped) { progress.tuned(key, err); job.hand.tol = ok ? 0 : Math.min(WIDEST, T.z * 1.25); }
    if (S.sfx) sound.chime(ok ? 'lock' : 'miss');
    out(`<i class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Locked.' : 'Outside.'}</i><b>${a < .05 ? '0.0¢' : `${a.toFixed(1)}¢ ${err > 0 ? 'sharp' : 'flat'}`}</b><span>${T.helped ? 'With the beats on, this one isn’t counted.' : ''}</span>`);
    if (!T.helped) job.round(ok, { id: key }); head(); bar(ok);
  }
  return {
    blocks: ['l-tune'], says: () => job.x ? 'Slide the upper note until the beating stops.' : 'Slide the upper note to the ratio asked for.',
    open(j) { job = j; idle(); },
    main() { if (tuner.live()) lock(); else next(); },
    left() { if (tuner.live()) tuner.target(); else if (T) tuner.compare(); },
    right() { beats = !beats; if (tuner.live()) T.helped ||= beats; bar(); },
    hex() { if (T) this.left(); else if (job.x) { const r = job.root('tune'); ui.light(tuner.play([r, r * info(job.x).ratio])); } },
    key: e => tuner.key(e),
    // the strip runs one mark per beat, to the right when sharp and to the left when flat, and stands still at the exact ratio
    tick(now) {
      const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (!shown()) { if (said !== '') { said = ''; words.textContent = ''; } return; }
      const b = tuner.beat(); x = (x + Math.max(-9, Math.min(9, b)) * 28 * dt) % 56; strip.style.backgroundPositionX = `${x.toFixed(1)}px`;
      const w = beatWords(b); if (w !== said) { said = w; words.textContent = w; }
    },
    close() { tuner.set(null); T = null; },
    test: { get T() { return T; } },
  };
}
