// Hear: the ratio three ways on one root, then together on roots a semitone either side.
import { centsOf, info } from '../lesson.js';
import { intervalNotes } from '../rounds.js';

export const UNI = 220;
const WAYS = [['mel', 'Rising'], ['down', 'Falling'], ['harm', 'Together']], EACH = 2.4;

export function hearPart({ sound, ui, tone, playback }) {
  let job, step = 0, heard = new Set(), timers = [], held = null, items = [];
  const quiet = () => { timers.forEach(clearTimeout); timers = []; held?.forEach(v => v.release()); held = null; ui.lightCard(-1); };
  function draw() {
    const a = Math.random() < .5 ? 1 : -1, mode = playback(), semis = n => `${n > 0 ? 'Up' : 'Down'} a semitone`;
    items = step === 0 ? WAYS.map(([mode, label]) => ({ mode, label, root: UNI, sub: `${centsOf(job.x).toFixed(2)}¢` })) : [0, a, -a].map(n => ({ mode, root: UNI * 2 ** (n / 12), label: n ? semis(n) : `On ${UNI} Hz`, sub: `${(UNI * 2 ** (n / 12)).toFixed(1)} Hz` }));
    heard = new Set(); ui.cards(items.map(i => ({ label: i.label, big: job.x, sub: i.sub })), { size: 3 });
    ui.step(step === 0 ? 'Three ways' : 'From other notes'); bar();
  }
  const bar = gold => ui.bar({ left: 'Root', main: 'Play', gold, icon: true, right: 'Hold', rightOn: !!held });
  function play(list) {
    quiet(); bar();
    sound.play(list.flatMap((k, i) => intervalNotes(items[k].root, centsOf(job.x), items[k].mode, { at: i * EACH })), { tone: tone() });
    list.forEach((k, i) => { timers.push(setTimeout(() => ui.lightCard(k), i * EACH * 1000)); timers.push(setTimeout(() => { ui.lightCard(-1); heard.add(k); if (heard.size === items.length) complete(); }, (i * EACH + 1.85) * 1000)); });
    ui.playing((list.length - 1) * EACH + 1.85);
  }
  function complete() {
    const { over } = job.round(true); if (over) return bar(true);
    step = 1 - step; draw(); bar(true);
  }
  return {
    blocks: ['l-cards'], says: () => job.about ?? '',
    open(j) { job = j; step = j.free ? 0 : Math.min(1, j.n); draw(); },
    main() { play([0, 1, 2]); },
    left() { quiet(); bar(); sound.play([{ hz: UNI, at: 0, dur: 1.6 }], { tone: tone() }); },
    right() {
      const on = !held; quiet(); sound.stopNotes();
      if (on) held = [UNI, UNI * info(job.x).ratio].map(hz => sound.hold(hz, { tone: tone() })); bar();
    },
    card(k) { play([k]); },
    hex() { quiet(); bar(); const d = sound.play(intervalNotes(UNI, centsOf(job.x), playback()), { tone: tone() }); ui.light(d); },
    close: quiet,
  };
}
