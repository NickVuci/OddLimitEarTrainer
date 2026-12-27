# XenEar

The Nick Vuci ear trainer: hear, name, sing and tune intervals in any tuning. It began as the Odd-Limit Ear Trainer, which is now its first room. XenEar is a working name.

**Play it:** https://nickvuci.github.io/OddLimitEarTrainer/

## The rooms

- **Path.** One way through the odd limits, up to the 15-odd-limit. Each limit has a stage per ratio, then a stage for the whole limit. A ratio stage starts with hearing the interval three ways. Then you name it against its nearest neighbour, against its two nearest, and in a mixed review of up to eight tiles: its nearest neighbours, the ones you mix up most, and a random few to fill. Each step runs on one root, then with the root changing.
- **Practice.** Name what you hear in any set: single intervals, melodies, chords, or which of two is wider. A new set starts with three intervals and brings in the next once those are solid. Melodies and chords grow, and the gap in Compare closes, as you get them right.
- **Sing.** Find the upper note with your voice, after hearing the interval or from the root alone, or sing freely and see what's nearest. Any octave counts.
- **Tune.** Slide the upper note until it locks, with the ratio shown or by ear. The zone tightens as you improve. Rounds played with the beat wheel on aren't scored.

Practice, Sing and Tune share one **set**: a just odd limit (with a prime cap), an equal division of 2/1 or 3/1, a MOS in any mode, harmonics up to 31, a scale, or a Scala `.scl` file. **Progress** keeps one record per interval for naming, singing and tuning. A ratio you know comes back for review after 1, 3, 7, 16, 35 and 80 days.

## How it's built

Plain JavaScript modules, with no build step. The maths comes from [XenCore](https://github.com/NickVuci/XenCore) and the sound from [XenSound](https://github.com/NickVuci/XenSound), through the import map in `index.html`.

| File | What it does |
| --- | --- |
| `js/main.js` | Starts the rooms and holds what they share |
| `js/xen.js`, `js/sets.js` | Names and sizes of intervals; sets, and reading `.scl` files. Pure |
| `js/progress.js` | The progress record, reviews, mix-ups, and saving it all to a file |
| `js/sound.js` | Every sound, through XenSound |
| `js/tracker.js` | Pitch from the microphone, in its own input-only audio context |
| `js/ring.js` | The ring and the answer tiles |
| `js/path.js`, `practice.js`, `sing.js`, `tune.js` | One room each |
| `js/picker.js`, `report.js`, `settings.js`, `ui.js` | The Set and Progress sheets, options, page helpers |
| `css/path.css`, `css/rooms.css` | House style and the path; the other rooms |
| `reference/` | The Classic and Harmonic trainers, kept as they were. Their features are now in the rooms |

An interval's record is kept under its ratio (`7/4`) or its steps in lowest terms (`7\12`), so 7\12 and 14\24 share one.

## Running and testing

Modules need a server, so opening the file directly doesn't work:

```sh
npm start              # http://localhost:8000
npm test               # maths, sets, progress and the pitch tracker
npm run test:browser   # every room in Chromium; needs playwright
```

The tests fetch the published libraries once. Set `XENCORE` and `XENSOUND` to use local builds, and `PLAYWRIGHT` to name a playwright module.

## Storage

Everything stays in the browser's `localStorage`: the path under its original `olet-path-*` keys, the shared record under `nv:progress:ear`, and each room's last choices under `nv:ear:*`. The Progress sheet saves all of it to a file and loads it back.

## Hosting

GitHub Pages serves the root of `main`. `.nojekyll` turns off Jekyll.

---

Part of [nickvuci.com](https://nickvuci.com).
