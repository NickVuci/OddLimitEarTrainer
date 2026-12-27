// Pitch of one voice from a microphone. The tracker is pure (samples in, cents out); the mic wrapper owns its own audio
// context, because tying it to the playback context can stall or silence the output on some drivers.

/** YIN on a window decimated to at most 24 kHz. The lag search covers 55 to 1200 Hz. gateBase is the quietest level listened to. */
export function createTracker({ gateBase = () => 0.0015 } = {}) {
  const DB = new Float32Array(2048), DF = new Float32Array(600);
  let gate = gateBase(), floor = 0.0005;
  const T = { voiced: false, sm: 0, lastV: 0, cand: null, candN: 0 };

  function yin(buf, sr, dec) {
    for (let i = 0; i < 2048; i++) { let s = 0; for (let j = 0; j < dec; j++) s += buf[i * dec + j]; DB[i] = s / dec; }
    const N = 2048, W = 1200; let rms = 0; for (let i = 0; i < N; i++) rms += DB[i] * DB[i]; rms = Math.sqrt(rms / N);
    if (rms < gate) return { rms };
    const lo = Math.max(2, Math.floor(sr / 1200)), hi = Math.min(598, Math.ceil(sr / 55));
    DF[0] = 1; let run = 0;
    for (let t = 1; t <= hi + 1; t++) { let s = 0; for (let i = 0; i < W; i++) { const x = DB[i] - DB[i + t]; s += x * x; } run += s; DF[t] = run ? s * t / run : 1; }
    let k = -1;
    for (let t = lo; t < hi; t++) if (DF[t] < .15) { while (t + 1 < hi && DF[t + 1] < DF[t]) t++; k = t; break; }
    if (k < 0) { let m = 1; for (let t = lo; t < hi; t++) if (DF[t] < m) { m = DF[t]; k = t; } if (m > .3) return { rms }; }
    const x0 = DF[k - 1], x1 = DF[k], x2 = DF[k + 1], den = x0 + x2 - 2 * x1, sh = den > 0 ? (x0 - x2) / (2 * den) : 0;
    return { f: sr / (k + Math.max(-1, Math.min(1, sh))), rms, conf: 1 - x1 };
  }
  return {
    /** { rms, c }: c is smoothed cents above rootHz, or null while there is no confirmed voice. */
    step(buf, sr, dec, now, rootHz) {
      const r = yin(buf, sr / dec, dec);
      if (!r.f || r.conf < .7) {
        if (!r.f && r.rms < gate * .7) { floor = floor * .97 + r.rms * .03; gate = Math.max(gateBase(), Math.min(.02, floor * 1.8)); }
        if (T.voiced && now - T.lastV > 160) T.voiced = false;
        T.cand = null; T.candN = 0; return { rms: r.rms, c: null };
      }
      const c = 1200 * Math.log2(r.f / rootHz);
      if (!T.voiced) {
        if (T.cand !== null && Math.abs(c - T.cand) < 45) { if (++T.candN >= 2) { T.voiced = true; T.sm = c; T.cand = null; T.candN = 0; } else T.cand = c; } else { T.cand = c; T.candN = 1; }
        if (!T.voiced) return { rms: r.rms, c: null };
      } else {
        const d = c - T.sm, ad = Math.abs(d);
        if (ad > 120) {   // a leap: octave errors and real note changes both need confirming
          const need = Math.abs(ad - 1200) < 80 || Math.abs(ad - 700) < 60 ? 4 : 2;
          if (T.cand !== null && Math.abs(c - T.cand) < 45) { if (++T.candN >= need) { T.sm = c; T.cand = null; T.candN = 0; } else T.cand = c; } else { T.cand = c; T.candN = 1; }
          if (T.cand !== null) { T.lastV = now; return { rms: r.rms, c: null }; }
        } else { T.cand = null; T.candN = 0; T.sm += Math.min(.85, Math.max(.12, ad / 60)) * d; }
      }
      T.lastV = now; return { rms: r.rms, c: T.sm };
    },
    reset() { T.voiced = false; T.sm = 0; T.lastV = 0; T.cand = null; T.candN = 0; gate = gateBase(); floor = 0.0005; },
  };
}
/**
 * The last `count` samples of buf without a steady tone the app itself is sounding: each sample less the one a period of that tone
 * earlier, which cancels the tone and its harmonics however the room colours them. A voice on any other pitch keeps its period.
 */
export function withoutTone(buf, count, period, out) {
  const from = buf.length - count, whole = Math.ceil(period), part = whole - period;
  for (let i = 0; i < count; i++) { const j = from + i, a = buf[j - whole]; out[i] = buf[j] - (a + (buf[j - whole + 1] - a) * part); }
  return out;
}
export const gateLevel = g => 0.0008 * 25 ** (g / 10);

export function createMic({ onLost = () => {} } = {}) {
  let ctx = null, stream = null, nodes = null, an = null, buf = null, own = null, dec = 2, turn = 0, on = false;
  const mic = {
    get on() { return on; },
    async start({ noise = false } = {}) {
      if (on) return true;
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('No microphone here'), { name: 'NotFoundError' });
      const mine = ++turn, a = new (window.AudioContext || window.webkitAudioContext)(); ctx = a;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: noise, autoGainControl: true } });
        if (mine !== turn) { s.getTracks().forEach(t => t.stop()); a.close(); return false; }
        stream = s;
        const src = a.createMediaStreamSource(s), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(); an = a.createAnalyser();
        hp.type = 'highpass'; hp.frequency.value = 65; hp.Q.value = .7; lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = .7;
        dec = Math.max(1, Math.ceil(a.sampleRate / 24000)); an.fftSize = 2 ** Math.ceil(Math.log2(2048 * dec + a.sampleRate / 55)); an.smoothingTimeConstant = 0; buf = new Float32Array(an.fftSize); own = new Float32Array(2048 * dec);
        src.connect(hp); hp.connect(lp); lp.connect(an); nodes = [src, hp, lp, an];   // never connected to the output
        s.getTracks().forEach(t => { t.onended = () => { mic.stop(); onLost(); }; });
        if (a.state !== 'running') a.resume();
        return on = true;
      } catch (e) { if (mine === turn) mic.stop(); throw e; }
    },
    stop() {
      turn++; stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); nodes?.forEach(n => n.disconnect());
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); ctx = stream = nodes = an = buf = own = null; on = false;
    },
    /** droneHz is a held tone of the app's own, left out of what is heard; 0 for none. */
    read(tracker, now, rootHz, droneHz = 0) {
      if (!on || !an) return null; an.getFloatTimeDomainData(buf); const n = own.length;
      return tracker.step(droneHz ? withoutTone(buf, n, ctx.sampleRate / droneHz, own) : buf.subarray(buf.length - n), ctx.sampleRate, dec, now, rootHz);
    },
  };
  return mic;
}
