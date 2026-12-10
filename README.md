# john.learndoteach.org

A small static site (GitHub Pages) of music practice pages: a looping
video/audio player with labelled sections, optional score images, scale
helpers, and a drone.

## Architecture

The site is data-driven. There is **one shared template** (`song.html` for
markup, `song.js` for the player/audio engine, `song.css` for styling) and
**one data file**, `songs.json`. A song page is just the template loaded with
a slug:

```
song.html?s=earth-song
```

`song.js` fetches `songs.json`, looks up `data.songs[slug]`, and renders the
page from that object. `index.html` builds the song list by iterating
`data.songs`. Nothing reads the top level of `songs.json` other than the
`songs` (and reserved `concerts`) keys, so extra keys like `_format` are
ignored by the app.

Because of this, **features are turned on per-song by adding a field to the
song's entry** — there is no per-song HTML or JS. Each optional feature is
gated by an `if (song.<field>)` check in `song.js`. Keeping the template fully
song-agnostic is what makes single-song export (below) a clean copy.

## Adding or editing a song

Add an entry under `"songs"` in `songs.json`:

```json
"my-song": {
  "title": "my song",
  "videoId": "YouTubeIdHere",
  "loops": [
    { "start": "0:00", "end": "0:12", "label": "intro" }
  ]
}
```

It appears automatically on the home page and at `song.html?s=my-song`.

### Song fields

| Field | Meaning |
|-------|---------|
| `title` | Display name (required). |
| `videoId` | YouTube id. Use this **or** `audio`. |
| `audio` | Audio file URL. Use this **or** `videoId`. |
| `midi` | `{ soundfont, voices, movements }` — a MIDI piece instead of a video or audio file (below). Use this **or** `videoId` **or** `audio`. |
| `loops` | Array of `{ start, end, label?, score? }`. Times are `M:SS` or `M:SS.s`. `label` shows above the loop; `score` is an image shown while that loop plays. |
| `fineTune` | `true` adds ±0.1s nudge buttons to loop times. |
| `scales` | Object `{ root, items }` that shows scale-playback buttons. `root` is a note name; each item is `{ mode, label? }` where `mode` is `ionian`/`major`/`dorian`/`phrygian`/`lydian`/`mixolydian`/`aeolian`/`minor`/`natural minor`/`locrian`. `label` overrides the button text. Example: `{ "root": "A♭", "items": [{ "mode": "aeolian", "label": "A♭ Aeolian (7♭)" }, { "mode": "dorian" }] }`. |
| `drone` | A **note name** to enable a sustained drone, e.g. `"A♭"`, `"Eb3"`, `"G2"`. Octave is optional and defaults to 3. Omit the field (or set `null`) to leave the drone off. |
| `beat` | A beat grid, `{ bpm, offset, beatsPerBar?, from?, to?, anchors? }`, that turns on the **synced metronome** (below). `offset` is the time of any downbeat; `from`/`to` trim where it clicks; `anchors` are downbeat times for a recording whose tempo wanders. `tools/detect_beats.py` finds all of them. |
| `speedMin` | Minimum value for the speed slider. |
| `footer` | HTML note shown below the controls. |
| `lyrics` | Preformatted lyrics text shown at the bottom. |

### Placing loops by ear

Every song page shows a live `at M:SS.s` readout of the playing position, and
each loop field has a **set** button that stamps that position into it. So a
section can be captured while listening: play, hit **set** on `start` where it
begins, **set** on `end` where it stops, then trim with the ±0.1s buttons
(`"fineTune": true`).

`+` adds a loop starting where the previous one ended, and works on a song with
no loops at all — it seeds the first one at `0:00`. Audio-mode songs also get
the browser's own player, so the track can be scrubbed while hunting for a
boundary. Loops placed this way live only in the page until they are written
back into `songs.json`.

### Auto-detecting loop sections

`tools/detect_loops.py` listens to a song and suggests where its sections
start, so a new page begins with real loop times instead of guesses:

```
python3 tools/detect_loops.py audio/driftwood-burnin.m4a
python3 tools/detect_loops.py 'https://youtu.be/VIDEOID' \
    --slug my-song --video-id VIDEOID --title 'my song'
```

Plain output is a `loops` array to paste into the song's entry; with `--slug`
it prints the whole entry, indented to drop straight into the `songs` object.

How it works: the audio is reduced to two frames per second and described
twice per frame — chroma (which pitch classes sound) and MFCCs (what the
texture sounds like). Each description becomes a self-similarity matrix, and a
Foote checkerboard kernel slides down the diagonal to score how much the music
changes at each instant. Harmony and timbre vote separately, and the summed
novelty curve is peak-picked into boundaries.

| Flag | Use |
|------|-----|
| `--min-len` | Shortest allowed section, seconds (default 8). Raise for fewer, longer loops. |
| `--delta` | Peak threshold above the local average (default 0.05). Lower finds more boundaries. |
| `--kernel` | How far either side a boundary is judged over (default 6s). Raise for long, slow sections. |
| `--max-loops` | Keep only the N strongest boundaries. |
| `--embed` | Frames of context per feature vector (default 4 = 2s); `1` disables. |
| `--label-prefix` | Auto-label loops, e.g. `section` → `section 1`. |

Needs `numpy` and `ffmpeg`, plus `yt-dlp` when the input is a URL.

**Treat the output as a first draft.** Checked against the hand-labelled
`driftwood-burnin` loops, the defaults find 7 of its 9 boundaries within 5s
(6 of the 8 named sections land within about a second or two), but roughly
half the boundaries it reports are extra sub-phrase splits. Expect to delete a
few and nudge the rest — set `"fineTune": true` on the song to get the ±0.1s
buttons. It hears *changes in sound*, so two musically distinct verses played
with identical instrumentation may not register a boundary at all.

### The drone

The drone (borrowed from the [mojotrio](https://github.com/johnmbillings/mojotrio)
drone tool) plays a sustained root with an optional perfect fifth and a volume
control, shown as a footnote at the bottom of the page. Its pitch comes
entirely from the song's `drone` field: `song.js` parses the note name to a
MIDI number (`pitchToMidi`), so the same field both enables the drone and sets
its note and label. The fifth is derived as root × 1.5.

### The synced metronome

A song with a `beat` field gets a metronome that clicks **in time with the
recording** — bright click on 1, dots counting the bar, a `bar 12 · 3`
readout — and keeps clicking in time through loops, seeks, pauses and the
speed slider.

The page can't hear the track: YouTube's audio never leaves its iframe, and
the browser won't let a page analyse it. So nothing listens. Instead the song
carries a **beat grid** — the tempo and the time of one downbeat — and
`beat.js` keeps that grid seated on the player's clock. Every 25 ms it reads
the playing position, predicts where the next beats fall on the audio clock,
and schedules clicks about a tenth of a second ahead (the same lookahead
scheduler as the metronome page). A pause, a seek, a loop seam or a speed
change all show up as the position straying from the prediction, and the grid
is re-seated; small strays (the YouTube API reports time in lumps) are
smoothed instead. Since the clicks follow the *media* clock, slowing the
piece to 0.5x halves the metronome with it.

```json
"beat": { "bpm": 113.3, "offset": "0:19.46", "beatsPerBar": 4, "from": "0:00", "to": "5:03" }
```

| Field | Meaning |
|---|---|
| `bpm` | Tempo of the recording. Tenths matter: 0.5 bpm off drifts a full beat by the end of a five-minute song. |
| `offset` | The time of **any** downbeat (`M:SS.ss`); the grid is extended both ways from it. |
| `beatsPerBar` | Default 4. |
| `from`, `to` | Clicks sound only between these times — trim a silent intro or a free-time ending. The readout keeps counting (dimmed) outside them. |
| `anchors` | Downbeat times, every few bars, for a performance that wasn't played to a click. The bars between two anchors are however many the bpm says, rounded, with the beats spread evenly between — so the grid follows the drift while the bar count stays honest. |

Everything is tunable on the page, so a grid can be seated by ear:

- **tap** along with the music, four or more times — the tempo is the median
  gap, and the last tap becomes a beat;
- **set** stamps the playing position into *beat 1 at* (or *from* / *to*),
  and ±0.02 s nudges it; **1 ▸** moves the accent one beat later when the
  bright click lands on the wrong beat;
- **± 0.1 bpm** until the click still agrees with the drums at the last
  chorus — set the downbeat early in the song, then tune the tempo against
  the end;
- **copy** puts the tuned `"beat": {…}` on the clipboard for `songs.json`.
  Edits persist per song in `localStorage` (under `beat:<slug>`), but only
  while the entry in `songs.json` is unchanged — a change there wins over a
  stale edit — and **reset** discards them.

Retiming the tempo or moving the downbeat by hand drops any anchors, since
they were measured against the old grid and would fight the new one.

### Auto-detecting the beat

`tools/detect_beats.py` listens to a recording and prints its `beat` object:

```
python3 tools/detect_beats.py audio/driftwood-burnin.m4a
python3 tools/detect_beats.py 'https://youtu.be/VIDEOID' --bpm 113 --downbeat 0:19.5
```

It computes an onset-strength envelope (spectral flux on a log-mel
spectrogram, ~86 frames a second), autocorrelates it for the tempo, tracks
the beats with Ellis's dynamic-programming beat tracker, fits a straight line
through them for `bpm` and `offset`, and picks the downbeat as the phase
carrying the most onset energy. It also reports how far the real beats stray
from that line; past `--drift` (default 60 ms) it emits `anchors` every
`--every` bars (default 4). `--bpm` is a hint that stops it answering at half
or double speed; `--downbeat` pins the bar phase when its own guess accents
the backbeat; `--beats` lists every tracked beat.

Needs `numpy` and `ffmpeg`, plus `yt-dlp` for a URL — **run it on your own
machine**: YouTube refuses downloads from cloud addresses, so the detector
can't be run from a remote Claude session. If YouTube answers 403, add
`--cookies-from-browser safari` (or chrome, firefox, edge). The numbers are a
first draft, like `detect_loops.py`'s: the page's tap/set/± buttons finish
the job.

## The MIDI practice page

A song with a `midi` field is played by `midi.js` rather than YouTube: a
standard MIDI file per movement, rendered in the browser from a SoundFont, with
each part on its own channel. Same page, same loops, same speed slider — but
the loops are **bar numbers** (inclusive: `1` to `12` plays bars 1 through 12),
the readout counts `m 12 · 3`, a one-bar count-in clicks before the piece or a
loop starts, and each **voice** has a switch so a solo part can be turned off
and played yourself while the rest keep going. The speed slider changes tempo,
not pitch.

```json
"vivaldi-rv531": {
  "title": "Vivaldi — Concerto for 2 Cellos in G minor, RV 531",
  "midi": {
    "soundfont": "midi/strings.sf3",
    "voices": [
      { "id": "solo-1", "label": "solo cello 1", "tracks": ["Solo Cello 1"] },
      { "id": "orchestra", "label": "orchestra", "tracks": ["Violin I", "Violin II", "Viola", "Basso continuo"] }
    ],
    "movements": [
      { "id": "i-allegro", "name": "I. Allegro", "file": "midi/rv531/i-allegro.mid",
        "loops": [ { "start": 1, "end": 12, "label": "tutti" } ] },
      { "id": "ii-largo", "name": "II. Largo" }
    ]
  }
}
```

A voice names the MIDI tracks it covers; a movement without a `file` is listed
and says it isn't transcribed yet. The files, the measure map beside each one,
the LilyPond source they are built from and the SoundFont are described in
`tools/midi/README.md`; the player library is vendored in `vendor/spessasynth/`.

## The shifting page

`shifting.html` / `shifting.js` is a standalone practice page (not a song). It
plays a major scale in strict time and, on the note before a string crossing,
slides the pitch down — **inside that note's own beat** — to the note the hand
passes through on the way to the new position. In G major the fourth finger
plays B and carries down to G♯, which is where the hand has to sit for the first
finger to cross to C on the next string. The shift adds no note and no beat; it
bends one that's already there. The ghost pitch is deliberately outside the key:
the point is to stop hearing it as a mistake.

Each key keeps a list of `{ on, drop }` — the index of the scale note the hand
shifts during, and how many semitones it travels below it. Click a note in the
strip to put a shift on it, `▾`/`▴` to move the note the hand slides to.

`localStorage` (under `shifting:prefs`) holds **only the keys whose layout you
have changed**, compared against the derived default. Storing all twelve freezes
whatever the defaults were the first time you opened the page — improve the
derivation later and every existing browser keeps the old shifts forever, with
no way to tell a stale copy from a deliberate edit. That is exactly what
happened between v2 and v3. The blob carries a `v` for the same reason: v1 hung
a shift *between* two notes, v2 stored every key, so both are ignored rather
than misread.

The defaults are derived from the fingerboard rather than guessed. Fingered
1–2–4 with a forward extension, a major scale falls onto the strings in groups
of three — degrees 1-2-3, then 4-5-6, then 7-8-9 — each group starting on the
first finger a string higher. So the hand shifts on the last note of each group:
**indices 2, 5 and 8**. Crossing puts the first finger a fifth above where it
sat, and the hand lands closed (the extension is a forward reach made after it
arrives), so the fourth finger carrying the hand comes to rest a major third
below the note being crossed to:

| shift | drop | lands on | in the key? |
|---|---|---|---|
| index 2 (3rd degree) | 3 | the raised tonic (G♯ in G) | never |
| index 5 (6th degree) | 2 | the dominant (D in G) | always |
| index 8 (9th degree) | 2 | the octave (G in G) | always |

All three fall out of the scale's shape, so they are identical in every key —
which is why transposing a layout around the circle is the right thing to do.
The strip greys out a ghost note that's already in the key, leaving the raised
tonic under the first shift as the one the eye and ear go to.

What *does* vary is the instrument. Where a crossing note happens to be an open
string — low D and A major especially — the open string covers the move and
there is no shift; remove it with `×`. Two octaves also end with four notes that
need a shift *up* the A string, a gesture this page doesn't model.

The derivation script is `tools/cello_shifts.py`.

`shifting.html` loads its scripts with a `?v=` query. GitHub Pages serves HTML
and JS with the same short max-age, so a reload can pick up fresh markup while
reusing a stale script from cache — fatal the moment the two disagree about
which controls exist (it happened: the markup dropped a toggle the cached script
still wired up, and init died with the page half-built). **Bump `?v=` whenever
either file changes in a way the other depends on.** As a backstop the script
looks its controls up through `control()`, which warns and skips rather than
throwing, so a future skew costs one dead control instead of the whole page.
And because a phone has no console, an inline watcher shows a visible notice
(naming the file that failed, with a cache-busting reload link) whenever
`shifting.js` doesn't reach its last line — a script that fails to fetch
otherwise renders a perfect-looking page that does nothing.

The audible slide comes from the `shape` option added to `playSequence` in
`audio.js`: a per-note `{ artic, tail }`, where `tail` is
`{ semis, at, over, level }` — the pitch leaves a note partway through its beat,
travels, and arrives before the next note is bowed, with the tone easing as the
hand moves. `artic` lets the note after it re-articulate as a fresh bow on a new
string. Everything else on the site passes no shape and is unaffected.

## The thumb-position page

`thumb.html` / `thumb.js`: a ladder of short passages for the left thumb, read
in tenor and treble clef. Pick one from the dropdown, press play, and it sounds
in the cello voice while the note being played lights up on the staff. The
passages are in the order they're meant to be taken — the further down the
list, the more they ask of the thumb, the ear or the eye:

| | passage | where the thumb is | clef |
|---|---|---|---|
| 1–3 | the harmonics; three fingers on the A string; D major, one octave | the half-string harmonics of the D and A strings (D4, A4) | treble |
| 4–7 | mary had a little lamb; twinkle; ode to joy; frère jacques | the same | treble |
| 8 | G major — the low 2nd finger | the same | treble |
| 9–10 | D major in broken thirds; arpeggios across the strings | the same | treble |
| 11–15 | the harmonics on G and D; G major; ode to joy and twinkle in G; G major in thirds | the harmonics of the G and D strings (G3, D4) | tenor |
| 16 | C major on the C and G strings | the harmonics of the C and G strings (C3, G3) | tenor |
| 17 | C major, two octaves | across all four strings' harmonics in turn, no shift | tenor → treble → tenor |
| 18 | two octaves, D to D | from the octave harmonics up to the three-quarter ones (D5, A5) | treble |

Octaves are scientific (the open strings are C2 G2 D3 A3), which is what puts
the first thumb position — the D and A harmonics, D4 and A4 — in treble clef:
on the tenor staff the open A is the middle line and the harmonic sits two
ledger lines above. The same frame on the G and D strings is what the tenor
staff holds, which is why the ladder changes strings to change clef.

Everything is data at the top of `thumb.js`. A passage is
`{ id, name, clef, key, meter, targetBpm, position, about, measures }`;
`position` is a pair of strings with the thumb at their octave harmonics
(`thumbAtHarmonics('D', 'A')`); it answers, for any pitch, which finger plays
it (`T` for the thumb, `0` for an open string) and whether it sits on a
natural harmonic, so fingerings don't have to be typed note by note. The
positions are **derived from the open strings** (`OPEN_STRINGS`: C2 G2 D3
A3) rather than written out, so an octave can't be mistyped into them — the
page once had the open A as A2, copied into every position by hand, and
nothing could contradict it. A note can still carry its own finger and
harmonic mark, which win (passages 17 and 18 do, because the thumb crosses to
strings their position doesn't cover, and because in 18 the same D is a 3rd
finger going up and a thumb coming down). A bar is
a list of events, `q('A3')`, `e('B3')`, `h('D4')`, `qd('F#3')`, `w('D3')` or
`r('4')` for a rest, written with the same duration strings as the rhythm
page; a bar may be `clefTo('treble', [...])` to change clef from there on.
`checkPassages()` reports on the page any bar that doesn't add up to its
meter, any note the passage's hand can't reach, and any note below the C
string — the shapes an error in the data takes — rather than letting it play
as something nobody wrote.

Around the play button:

- **read in** — the clef as written, or tenor, treble or bass for the whole
  passage. The notes don't change; where they sit on the staff does. Reading a
  tune you already know in the other clef is most of what learning a clef is.
- **fingerings** and **harmonic circles** — each on or off, for reading
  without the crutch. The circle sits over a thumb note that lies on a natural
  harmonic (the half-string harmonics of each string, and the three-quarter
  ones at the top of passage 18), under the thumb sign; a thumb on a stopped
  note gets no circle.
- **measures** — a range to loop, as on the other practice pages.
- **tempo** — a slider to the mark and a little past it; each passage
  remembers the speed it was last taken at, and a new one starts at 70% of
  its mark.
- **metronome, count-in, loop** — as on the rhythm page.
- **drone** — the open string of the passage's key (C2, G2, D3 or A3), with
  an optional fifth, from the shared drone in `audio.js`. Thirds in thumb
  position are tuned against it.
- **the readout** — the note sounding, by name with its octave (a tenor-clef
  note misread by a third is the usual mistake, and the octave tells the two
  apart) and its finger; the bar and beat; and how many passes and how long
  the thumb has been down this run, which stays on the page after stopping.
- **tap a note** to hear it on its own and see what it is.
- **← →** step through the passages; **space** starts and stops. A link can
  name a passage: `thumb.html?p=twinkle`.

The engraving is drawn by the page with Bravura, like the rhythm builder's,
because every note has to be a live element — but on a five-line staff with
pitch: clefs (and clef changes, shown small before the barline), key
signatures placed per clef, accidentals only where a note leaves the key,
ledger lines, stems up or down by position (a beamed group goes by its
average), flags, beams, dots, and over each note its harmonic circle and
fingering. Bars are
packed into systems at a graded, not proportional, spacing, as many as fit
the width, and stretched to fill the line; on a phone the scale drops so two
bars of quarters fit a line.

Playback is the natural cello voice from `audio.js`. Notes between rests are
one bowed line — a single voice gliding from pitch to pitch, each note held
for its own length — which is what the `durations` option added to
`playSequence` is for: a per-note list of onset spacings, for a line whose
notes aren't all the same length. (Without it every note gets `step`, as
before; nothing else on the site passes it.) A repeated note is
re-articulated harder so two D's don't blur into one.

The same cache rule as the shifting page applies: `thumb.html` loads its
scripts with a `?v=` query, so **bump it whenever either file changes in a
way the other depends on**, and the inline watcher reports on the page if
`thumb.js` never reached its last line.

## The measure-practice pages

One engine, one page per piece. `practice.js` is everything that isn't the
music: the movement and measure-range pickers, playback, the metronome and
count-in, the bar-and-beat counter, and the strip of chips that lights up as it
plays. A **piece file** holds the music and ends by calling `Practice.start()`
with it; a page loads the engine and then one piece file.

| page | piece file | piece |
|---|---|---|
| `measure-practice.html` | `firebird-practice.js` | Stravinsky, *L'Oiseau de feu* (1919 suite), cello |
| `barber.html` | `barber-practice.js` | Barber, Violin Concerto Op. 14, cello |

A piece is `{ id, title, shortTitle?, sourceNote?, movements }`, and a movement
is `{ id, name, tempo?, targetBpm?, beatNote?, meter?, unitsPerBeat,
beatsPerMeasure, measures? }`. `beatNote` is the note the tempo box counts
(♩ unless it says otherwise — the Firebird Introduction counts ♪, one unit to
the eighth). Every movement of the work is listed, transcribed or not — a
dropdown that hid the empty ones would also hide how much of a part is still
unread — and a movement with no `measures` says so and sits out.

Notes are written in sixteenths: `eighth('A2')`, `sixteenth('A3')`,
`rest(12)` for a bar of 3/4, `chord(2, 'A2', 'G3', 'A3')` for a stopped chord.
A movement's measures may come in **passages** with gaps between them (mm 1–12
and 63–68 of the Danse infernale); each passage is engraved separately and a
range can't reach across a gap. `checkPassage()` refuses to let a measure that
doesn't add up to a bar pass silently.

A transcribed passage exists twice — engraved in `tools/scores/*.ly`, and as
notes in the piece file — so **edit the two together**. See
`tools/scores/README.md` for the engraving side.

The note being played lights up twice too: as a chip in the strip, and as a band
over the engraving. The engraving is an `<img>` and nothing inside it can be
restyled, so the builder stamps each notehead and rest in the SVG with the moment
it falls on and marks each system's staff lines; `practice.js` reads those out of
the file and positions a translucent band, as wide as the note is long. The
stamped moments in time order are the passage's events in reading order, so they
pair off with the notes in the piece file one for one — and if they ever stop
pairing off, the band stays away rather than pointing at the wrong bar.

### Copyright

The Firebird suite (1919) is public domain in the US, so its notes can be
transcribed and engraved here freely; the *edition* the part comes from is not,
which is why no scan of it is in this repository.

**Barber's Violin Concerto is not.** Written 1939, premiered 1941, published by
G. Schirmer and protected in the US into the late 2030s; the orchestral parts
are rental-only and it is not on IMSLP. Nothing of it can be fetched, and this
repository is a public website, so anything added to `barber-practice.js` is a
copy of a copyrighted part published on the open web. Read the measures you need
off the part on your stand, keep them to what a rehearsal actually needs, and
leave the rest out.

## The rhythm builder

`rhythm.html` + `rhythm.js`: one rhythm, built a measure at a time, engraved
on a one-line staff and clapped back on a woodblock over the metronome. A
range of measures can be looped, and the speed taken down to whatever the
hands can hold — the marked tempo is the goal, not the ceiling (the slider
runs to 125% of it, and **mark** snaps back).

The rhythms are data at the top of `rhythm.js`:

```js
{
  id: 'rhythm-1',
  name: 'rhythm 1',
  meter: [4, 4],
  beatsPerMeasure: 4,
  beatUnit: '4',          // what the metronome and the counter count
  targetBpm: 192,         // the mark: ♩ = 192
  measures: [
    { n: 1, events: [note('8'), rest('8'), rest('8t'), rest('8t'), note('8t'),
                     rest('4'), note('8'), rest('8')] },
  ],
}
```

**To add the next measure, append to `measures`** — nothing else changes; the
page picks up the new bar, the range pickers grow, and the engraving re-flows.

Durations are strings: `1` whole, `2` half, `4` quarter, `8` eighth, `16`
sixteenth, `32`, with `.` for a dot and a trailing `t` for a triplet member
(`8t` is a triplet eighth). Internally everything counts in **ticks**, 24 to
the quarter, so eighths (12), triplet eighths (8) and sixteenths (6) are whole
numbers and nothing rounds. `checkRhythms()` reports any bar that doesn't add
up to its meter on the page rather than letting it play as something nobody
wrote.

### Why the notation is drawn here and not by LilyPond

The song and measure-practice scores are engraved by LilyPond into SVG files
(see *Assets*). This page draws its own, with Bravura glyphs, because every
note has to be a **live element**: the one sounding lights up as it passes, and
the measures on show change with the range. The engraver covers what rhythm
needs — noteheads and rests of every value, dots, beams (with secondary beams
and stubs), flags, triplet brackets, a time signature and barlines — and lays
bars out proportionally, as many per system as the width can hold.

The sound is `AudioKit.hit()` in `audio.js`, a woodblock on the same clock as
the metronome tick so a note landing on a beat stays tellable from it.

## Assets

Per-song score images live under `scores/<slug>/` (e.g.
`scores/allemande/mm-1-4.svg`) so a song's assets are self-contained. Scores
are generated from LilyPond source by `tools/scores/build_scores.py`, which
writes to whatever path the song's `loop.score` points at.

## Exporting a single song to its own site

To split one song into a standalone, deployable site:

```
node tools/export.mjs <slug> <dest-dir>
# e.g. node tools/export.mjs allemande ../bach-site
```

This copies the shared template/engine/styles plus only the assets that song
references, and writes a `songs.json` containing just that song. Add a `CNAME`
in the destination if you want a custom domain.

## Validation (CI)

`.github/workflows/validate.yml` runs on every push/PR and:

1. validates `songs.json` against `songs.schema.json` (via `ajv-cli`), and
2. runs `node tools/check-assets.mjs` to confirm every referenced score/audio
   file (and a MIDI song's SoundFont, movement files and measure maps)
   actually exists.

Run the same checks locally:

```
npx ajv-cli@5 validate --spec=draft7 --strict=false -s songs.schema.json -d songs.json
node tools/check-assets.mjs
```

## Deployment

GitHub Pages serves the `main` branch root. A `.nojekyll` file disables Jekyll
so files are served as-is (this is a plain static site, not a Jekyll site).
Pushing/merging to `main` redeploys via the `deploy-pages` workflow
(`.github/workflows/deploy-pages.yml`), which uploads the repo root and deploys
it with `actions/deploy-pages`.

For this workflow to be the active deploy path, the repo's Pages **source** must
be set to **GitHub Actions** (Settings → Pages → Build and deployment → Source).
The workflow also has a `workflow_dispatch` trigger, so a stuck deploy can be
re-run on demand from the **Actions** tab, and a `concurrency` policy that
cancels an in-progress deploy when a newer one starts (so a hung deploy no longer
blocks the next push).

**Gotcha:** if a change isn't showing up live after a few minutes, the deploy
may be stuck or the HTML cached, not your code. Check the repo's **Actions** tab
for the latest `deploy-pages` run (re-run it if it's stuck), and note that the
custom domain can cache HTML harder than a browser hard-refresh clears — a fresh
deploy purges it.
