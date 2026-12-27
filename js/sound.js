// All sound in the app, through XenSound. Tones are exact harmonic spectra, so just intervals beat and lock as they should.
import { createXenAudioEngine, instruments, synthesis } from 'xensound';

const oneTo = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
/** The app's tones, as the strength of each harmonic. */
export const TONES = {
  bright: { name: 'Bright', h: oneTo(17, k => k ** -1.15) },
  mellow: { name: 'Mellow', h: oneTo(17, k => k ** -2.2) },
  hollow: { name: 'Hollow', h: oneTo(17, k => k % 2 ? 1 / k : 0.08 / k) },
  glassy: { name: 'Glassy', h: [1, .25, .5, .12, .3, .06] },
  string: { name: 'String', h: oneTo(32, k => (1 / k) * (k > 16 ? .6 : 1) * (k % 7 === 0 ? .7 : 1)) },
  reed: { name: 'Reed', h: oneTo(24, k => k % 2 ? 1 / k : .22 / k) },
  organ: { name: 'Organ', h: oneTo(16, k => ({ 1: 1, 2: .8, 3: .6, 4: .5, 5: .3, 6: .35, 8: .3, 10: .15, 12: .12, 16: .1 })[k] || 0) },
  brass: { name: 'Brass', h: oneTo(24, k => k ** -.7 * (k >= 2 && k <= 6 ? 1.35 : 1)) },
  flute: { name: 'Flute', h: [1, .35, .15, .08, .05, .03] },
  voice: { name: 'Voice', h: oneTo(24, k => { const f = k * 220, g = (c, w) => Math.exp(-(((f - c) / w) ** 2)); return k ** -.6 * (g(730, 220) + .7 * g(1090, 260) + .3 * g(2440, 400) + .08); }) },
  buzzy: { name: 'Buzzy', h: oneTo(40, k => 1 / k) },
};
export const toneOf = id => TONES[id] ? id : 'bright';

export const LEVEL = 0.16;   // every spectrum is scaled to the same power; four notes together stay under XenSound's limiter
const BASE = () => synthesis.bankEntry('xs.additive-harmonic').preset;
export { makeInstrument as makeInstrumentForTest };
function makeInstrument(id) {
  const h = TONES[id].h, rms = Math.hypot(...h), base = BASE();
  const partials = h.map((a, i) => ({ n: i + 1, a: a / rms })).filter(p => p.a > 1e-4);
  const spectrum = synthesis.selectedHarmonicSpectrum({ harmonics: partials.map(p => p.n) }, { amplitudes: partials.map(p => p.a) });
  return instruments.instantiate({
    ...base, presetId: `xenear.${id}`, name: TONES[id].name,
    values: {
      ...base.values, 'a.spectrum': spectrum, routes: [], 'output.level': 1,
      'filter.mode': 'lowpass', 'filter.cutoff': 4200, 'filter.keyTrack': 0, 'filter.resonance': 0.1,
      'amp.attack': 0.025, 'amp.decay': 0.5, 'amp.sustain': 0.7, 'amp.release': 0.12,
    },
  }, { instanceId: `xenear-${id}` });
}

export function createSound({ onProblem = () => {}, engineOptions = {} } = {}) {
  let engine = null, ready = null, plain = false, turn = 0;
  const made = {}, prepared = new Map();
  const get = () => engine ?? (engine = createXenAudioEngine({ onError: e => onProblem(e), ...engineOptions }));

  /** Call from a tap or a key press. Resolves once the context runs. */
  function wake() {
    const e = get();
    ready = e.prepare().catch(err => { ready = null; onProblem(err); throw err; });
    return ready;
  }
  async function instrument(id) {
    id = toneOf(id);
    if (!prepared.has(id)) {
      made[id] ??= makeInstrument(id);
      prepared.set(id, get().prepareInstruments([made[id]]).then(() => made[id]).catch(() => { plain = true; return made[id]; }));
    }
    return prepared.get(id);
  }
  // a browser that can't load the tone worklet still gets sound, from XenSound's plain waves
  const PLAIN = { mellow: 'triangle', flute: 'triangle', glassy: 'triangle', hollow: 'triangle' };

  /**
   * Play notes [{ hz, at, dur, gain? }], times in seconds from now, replacing whatever the group was playing.
   * Returns the length in seconds at once; the sound itself starts when the context is running.
   */
  function play(notes, { tone = 'bright', group = 'notes' } = {}) {
    const mine = ++turn, end = Math.max(0, ...notes.map(n => n.at + n.dur));
    (async () => {
      await wake();
      const inst = await instrument(tone);
      if (mine !== turn) return;
      engine.cancelGroup(group);
      const t = engine.currentTime() + 0.05;
      const events = notes.map((n, i) => ({ voiceId: `${mine}-${i}`, frequencyHz: n.hz, onsetAudioSeconds: t + n.at, releaseAudioSeconds: t + n.at + n.dur - 0.1 }));
      if (plain) engine.scheduleFrequencyVoices(events.map((e, i) => ({ ...e, wave: PLAIN[toneOf(tone)] ?? 'sawtooth', gain: LEVEL * (notes[i].gain ?? 1) })), { groupId: group });
      else engine.scheduleInstrumentVoices(events.map((e, i) => ({ ...e, instrument: inst, dynamic: LEVEL * (notes[i].gain ?? 1) })), { groupId: group });
    })().catch(() => {});
    return end;
  }

  /** A tone held until release(), whose pitch can move. */
  function hold(hz, { tone = 'bright', gain = 1, group = 'held' } = {}) {
    let voice = null, over = false, target = hz;
    (async () => {
      await wake();
      const inst = await instrument(tone);
      if (over) return;
      voice = plain ? engine.startVoiceHz(target, { groupId: group, wave: PLAIN[toneOf(tone)] ?? 'sawtooth', gain: LEVEL * gain })
        : engine.startInstrumentVoice(target, inst, { groupId: group, dynamic: LEVEL * gain });
    })().catch(() => {});
    return {
      retune(next) { target = next; voice?.retuneHz(next); },
      release() { if (over) return; over = true; voice?.release(); },
    };
  }

  /** Small signals, not intervals to judge. */
  function chime(kind) {
    const S = {
      ok: [1, 5 / 4, 3 / 2].map((r, i) => [1046.5 * r, i * .055, .22, .05]),
      miss: [[155.6, 0, .24, .1], [164.8, 0, .24, .1]],
      level: [1, 5 / 4, 3 / 2, 7 / 4, 2].map((r, i) => [523.25 * r, i * .09, .42, .06]),
      lock: [1, 2, 3].map((r, i) => [523.25 * r, i * .04, .5, .05]),
    }[kind];
    if (!S) return;
    wake().then(() => {
      const t = engine.currentTime() + 0.02;
      engine.scheduleFrequencyVoices(S.map(([hz, at, dur, gain], i) => ({ voiceId: `c${i}`, frequencyHz: hz, onsetAudioSeconds: t + at, releaseAudioSeconds: t + at + dur, wave: 'sine', gain })), { groupId: 'chime' });
    }).catch(() => {});
  }

  return {
    wake, play, hold, chime, warm: tone => { if (ready) instrument(tone); },
    /** Silence notes and held tones. A pending play is dropped too. */
    stop() { turn++; if (engine) { engine.cancelGroup('notes'); engine.cancelGroup('held'); } },
    stopNotes() { turn++; engine?.cancelGroup('notes'); },
    get engine() { return engine; },
    get usesPlainWaves() { return plain; },
  };
}
