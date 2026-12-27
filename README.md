# XenEar

The Nick Vuci ear trainer: hear, name, sing and tune intervals in any tuning. It began as the Odd-Limit Ear Trainer, which is now its first room. XenEar is a working name.

**Play it:** https://nickvuci.github.io/OddLimitEarTrainer/

## The rooms

- **Path.** One way through the odd limits, up to the 15-odd-limit, with a lesson for every ratio (below) and a stage that brings each limit together.
- **Practice.** Name what you hear in any set: single intervals, melodies, chords, or which of two is wider. A new set starts with three intervals and brings in the next once those are solid. Melodies and chords grow, and the gap in Compare closes, as you get them right.
- **Sing.** Find the upper note with your voice, after hearing the interval or from the root alone, or sing freely and see what's nearest. Any octave counts.
- **Tune.** Slide the upper note until it locks, with the ratio shown or by ear. The zone tightens as you improve. Rounds played with the beat wheel on aren't scored.

## A lesson

Each ratio's hexagon has a side for each part of its lesson. A side turns gold when its part is done, and six gold sides are the whole ratio.

| Part | What you do | Done after |
| --- | --- | --- |
| Hear | The ratio rising, falling and together, then on roots a semitone up and down | Both heard |
| Tune | Slide the upper note until it locks; the beats are shown the first time only | 3 locks |
| Sing | Match it after hearing it, then find it from the root alone | 3 matches, then 2 |
| Name | Tell it from its nearest neighbour, its two nearest, then up to seven others: its nearest, the ones missed most and a random few | 5 right each, 5 in a row each, 2 in a row each |
| Melody | Name the notes of a short phrase that uses it, from the root or between two upper notes | 4 clean rounds |
| Chord | Name the notes of a chord that holds it, simplest chords first | 4 clean rounds |

The root stays on 220 Hz until the mixed review, then moves. Chords use only ratios already met; five early ratios (3/2, 5/3, 7/4, 11/6 and 13/7) have no such chord yet, so one gap in theirs is met soon after. In Sing, a drone holds the root while the note is still being played first; it can stay on throughout or be left out. The drone is subtracted from what the microphone hears, so it can come from a speaker. Singing can be skipped: the path goes on and that side stays open. Options can leave it out of every lesson.

A full-limit stage tunes, sings and names anything in the limit, then ends on its own chords, over and under, and the whole stack (4:5:6:7 for the 7-odd-limit).

**Reviews.** A ratio comes back 1, 3, 7, 16, 35 and 80 days later, in a different part each time. Open sides come first. A miss is asked again before the end and stays due until it's right.

**Older progress.** Before lessons had six parts a stage was hearing and naming, so a stage mastered then stays mastered with those two sides gold. The rest fill in through reviews, or by opening the stage.

Chords are written in small numbers, with a ratio above the root for a note that would double them: 4:5:6:15/8.

Practice, Sing and Tune share one **set**: a just odd limit (with a prime cap), an equal division of 2/1 or 3/1, a MOS in any mode, harmonics up to 31, a scale, or a Scala `.scl` file. **Progress** keeps one record per interval for naming, singing and tuning.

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
| `js/rounds.js`, `tuner.js`, `voice.js` | What rounds sound like and how taps are judged; the tuning dial; a voice against a target. Shared by the rooms and the lessons |
| `js/lesson.js`, `js/pathdata.js` | The lesson plan: stages, parts, phrases, chords, and reading older progress. Pure. The lattices and descriptions |
| `js/path.js`, `js/parts/` | The path: what is asked and what counts; and one file per part of a lesson (`notes.js` is Melody and Chord) |
| `js/practice.js`, `sing.js`, `tune.js` | The other rooms, one each |
| `js/picker.js`, `report.js`, `settings.js`, `ui.js` | The Set and Progress sheets, options, page helpers |
| `css/path.css`, `css/rooms.css`, `css/lesson.css` | House style and the path; the other rooms; lessons |
| `reference/` | The Classic and Harmonic trainers, kept as they were. Their features are now in the rooms |

An interval's record is kept under its ratio (`7/4`) or its steps in lowest terms (`7\12`), so 7\12 and 14\24 share one.

## Running and testing

Modules need a server, so opening the file directly doesn't work:

```sh
npm start              # http://localhost:8000
npm test               # maths, sets, the lesson plan, progress and the pitch tracker
npm run test:browser   # every room in Chromium; needs playwright
```

The tests fetch the published libraries once. Set `XENCORE` and `XENSOUND` to use local builds, and `PLAYWRIGHT` to name a playwright module.

## Storage

Everything stays in the browser's `localStorage`: the path under its original `olet-path-*` keys, the shared record under `nv:progress:ear`, and each room's last choices under `nv:ear:*`. The Progress sheet saves all of it to a file and loads it back.

## Hosting

GitHub Pages serves the root of `main`. `.nojekyll` turns off Jekyll.

---

Part of [nickvuci.com](https://nickvuci.com).
