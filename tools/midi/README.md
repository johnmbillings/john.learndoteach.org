# MIDI practice pages

How a song in `songs.json` with a `midi` field gets its music: the Vivaldi
double concerto so far (`vivaldi-rv531`).

## The pipeline

```
tools/scores/rv531.ly          the notes, six parts × three movements, one block each
        │  python3 tools/midi/build_midi.py
        ▼
midi/rv531/<movement>.mid      standard MIDI, six named tracks on six channels
midi/rv531/<movement>.json     the measure map: where each bar starts, which channel each track took
tools/midi/out/<movement>.pdf  the same notes engraved, for checking against the edition (not committed)
```

LilyPond is both the source format and the renderer: one run gives the MIDI
the page plays and the engraving the encoding is checked by, so there is no
transcription step between the two to drift. The `.ly` keeps the repository's
rules (absolute octaves, one measure per line, see `tools/scores/README.md`),
and the builder refuses to write a movement whose parts have different bar
counts, whose bars don't add up to the meter (LilyPond's bar check), or
whose notes run past the last bar.

The page needs only the two files per movement. The map carries the bar
boundaries in ticks and seconds, so the loops (bar numbers, inclusive) and the
`m 12 · 3` readout come from it rather than from the MIDI's time signature —
a pickup bar is `0` there and `1` is the first full bar, as in the parts. The
builder also writes a marker (`m 12`) at every bar line into the conductor
track, so the sequencer's loop, which jumps on the first event at or after the
loop's end tick, lands on the bar line exactly.

Tracks, in order: Solo Cello 1, Solo Cello 2, Violin I, Violin II, Viola,
Basso continuo — GM cello, cello, violin, violin, viola, contrabass. The two
solo cellos are panned left and right of centre (`PARTS` in the builder),
baked into the file as CC 10, so any player tells them apart.

## The player

`midi.js` plays the file with [spessasynth_lib](https://github.com/spessasus/spessasynth_lib)
(vendored in `vendor/spessasynth/`, Apache-2.0): a SoundFont synthesizer in an
AudioWorklet with its own sequencer. That is what gives the page its
particulars — the speed slider changes tempo and not pitch, a voice is switched
off by muting its channels while the rest play on, a loop is held by the
sequencer itself (set as the file's loop points, re-sent when the fields
change) so the seam is sample-exact, and the clock lives off the main thread
so timers throttled by a locked phone don't stutter it.

`midi/strings.sf3` is the SoundFont: Fluid (R3) by Frank Wen, MIT, cut to the
violin, viola, cello and contrabass presets and Ogg-Vorbis compressed to
about 1.2 MB by `tools/midi/trim_soundfont.mjs` (licence in
`midi/strings.sf3.LICENSE`). The whole bank is 148 MB; a phone on cellular
should download only what six string parts need.

```
cd tools/midi && npm install                              # once: spessasynth_core, esbuild
node tools/midi/trim_soundfont.mjs FluidR3_GM.sf2 midi/strings.sf3
tools/midi/vendor-player.sh                               # rebuild vendor/spessasynth/ from npm
```

iPhone: Web Audio is muted by the ring/silent switch unless the page asks for
a *playback* audio session, which `midi.js` does (`navigator.audioSession.type`,
Safari 17+); the audio context is resumed inside the tap that starts playback,
which is the other thing iOS requires. The count-in is clicked on the synth's
own clock.

## Sources

The notes come from the IMSLP page for the work,
https://imslp.org/wiki/Concerto_for_2_Cellos_in_G_minor,_RV_531_(Vivaldi,_Antonio).
IMSLP file `N` is at `https://imslp.org/wiki/Special:ImagefromIndex/N`.

| IMSLP # | what | editor | licence | used for |
|---|---|---|---|---|
| 295032 | full score | Orfeo Mandozzi (urtext, 2013) | CC BY 3.0 | *(to be filled in as movements are encoded)* |
| 295033–295034 | solo cello 1, solo cello 2 | Mandozzi | CC BY 3.0 | |
| 295035–295038 | violins I, II, violas, cellos/basses | Mandozzi | CC BY 3.0 | |
| 32858 | solo cello 2 | Jawher Matmati (Finale, 2008) | CC BY-NC 3.0 | **Solo Cello 2, all three movements** (the first file to hand; to be checked against Mandozzi's #295034 when it arrives) |
| 32856, 32857 | score, solo cello 1 | Matmati | CC BY-NC 3.0 | cross-check |

Not used: the 1949 Ricordi score (#1003210, Malipiero), which IMSLP flags as
not public domain in the US.

The music is Vivaldi's and public domain. The editions above are each
editor's work under the licences shown. As long as a track is read from a
Matmati part, the MIDI file it is in is a derivative of that part and carries
its **CC BY-NC 3.0** (non-commercial) licence; once every track comes from
the Mandozzi urtext the files are CC BY 3.0. The page credits whichever
applies.

### Reading a part

The Matmati parts are vector PDFs set in Finale's Maestro font, so
`tools/midi/read_finale_pdf.py` reads them without OCR: every notehead,
clef, accidental, rest, flag, dot and trill is a glyph with a position, and
the stems, beams, bar lines and staff lines are strokes it merges back into
bars. It prints a ready LilyPond block and, on stderr, every bar whose
durations don't add up, every system whose printed measure number disagrees
with the count, and anything else it had to decide (a second voice, a note
in parentheses, a tie). Solo Cello 2 came out with every bar summing and
every measure number agreeing; the block was then engraved again by LilyPond
with the part's own system breaks and compared with the part strip by strip
(all 45 systems).

```
python3 tools/midi/read_finale_pdf.py IMSLP32858-...-Vivaldi-RV531solo2.pdf iAllegroSoloTwo 1-3 4/4 "label"
```

Tempos: the builder writes ♩ = 88 for I (Matmati prints ♩ = 84–96),
♪ = 60 for II (as printed) and ♩ = 112 for III (nothing printed; a practice
speed). The speed slider scales them.

### Where things stand

Movement I is a **partial build**: only Solo Cello 2 is in
`midi/rv531/i-allegro.mid` (the map's `missing` lists the other five tracks,
and the page says so). Movements II and III have their Solo Cello 2 blocks in
the source but are not built yet. Everything else waits on the Mandozzi files
(#295032–#295038) and Matmati's solo 1 (#32857) and score (#32856). The seeded
loops for I are phrases of the solo 2 part (its rests mark the seams); the
solo entrances and tutti returns will be re-seeded from the score.

## Measures in doubt

Solo Cello 2 (from Matmati; one source so far, so "in doubt" here means
"decided by me", not "the sources disagree"):

* I, m 54: the part prints an F4 in parentheses above the F3 on beat 3, an
  optional octave; left out.
* I, mm 12, 14, 16; II, mm 2, 5, 7, 13–16; III, m 72: trills are marked in
  the source and not played (no ornaments beyond the written notes).
* II: the small grace notes (mm 2, 5, 14, 15, 16) are the part's and are
  played as LilyPond grace notes, taking their time from the note before.
  Matmati's part has 16 bars for the Largo.
* III, mm 23–25: the part writes two voices, G2 (lower) under the upper
  line's first eighth; encoded as a double stop `<g, g>8` on the downbeat.
* III, m 39: three printed triplets of dotted-eighth, sixteenth, eighth.
* III, m 123: the part puts a natural in parentheses on the E after the
  E♭ of m 122, a courtesy accidental; read as E natural.
