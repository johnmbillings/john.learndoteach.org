\version "2.24.0"

%% Vivaldi, Concerto for 2 Cellos in G minor, RV 531 — the source of the MIDI
%% files the practice page plays (songs.json: "vivaldi-rv531"), built by
%% tools/midi/build_midi.py into midi/rv531/<movement>.mid.
%%
%% Six parts, one block each, three movements: the block names are the
%% movement's prefix and the part's suffix, and the builder looks them up by
%% name —
%%
%%   iAllegro | iiLargo | iiiAllegro  ×  SoloOne SoloTwo ViolinI ViolinII Viola Continuo
%%
%% e.g. iAllegroSoloOne. A movement is built once all six of its blocks are
%% here; until then it is skipped and the page lists it as not transcribed.
%%
%% Each block is `name = \absolute { … }`: setup lines first (\key, \time,
%% \partial for a pickup; the tempo is the builder's, see MOVEMENTS there), then ONE MEASURE PER
%% LINE ending in a bar check `|`. The builder counts measures by those
%% lines, so a line break inside a bar adds a bar to the count, and the parts
%% of a movement have to agree on the number. Comments are stripped before
%% counting. No clef in the blocks — the builder sets one per part — and no
%% \set for MIDI: instruments, channels and panning are the builder's.
%%
%% Written notes only: what the part prints, in absolute octaves (c' is
%% middle C; the cello's open strings are c, g, d' a'). No ornaments beyond
%% what is written, no continuo realization — the Continuo block is the bass
%% line of the Cellos/Basses part, as printed, at the cellos' pitch.
%%
%% KEY SIGNATURE: Vivaldi's manuscript has one flat, with every E♭ written
%% as an accidental, and the IMSLP page says some editions keep that. The
%% blocks here use whatever the edition they were read from prints, and the
%% comment at the top of each movement says which. A pitch is a pitch either
%% way — the risk is reading an E as E♭ under a two-flat signature that the
%% part doesn't have, or the reverse — so compare the signature before the
%% notes.
%%
%% Sources, licences and the measures still in doubt are listed in
%% tools/midi/README.md.

%% ---------------------------------------------------------------------------
%% I. Allegro — common time, 98 bars. Matmati's Solo Cello 2 part prints
%% "Allegro (moderato) ♩ = (84–96)"; the Mandozzi files are still to come, and
%% the other five parts with them. Trills in mm 12, 14, 16 are marked, not
%% played. Bars 34–35 are a two-bar rest in the part.
%% ---------------------------------------------------------------------------

iAllegroSoloTwo = \absolute {
  % Solo Cello 2 — read by tools/midi/read_finale_pdf.py from Jawher Matmati's part, IMSLP #32858 (CC BY-NC 3.0), one-flat signature; checked bar by bar against the part
  \key g \dorian  % one flat, as the part prints it
  \time 4/4
  R1 | % 1
  g,8 g16 fis16 g8 g,8 bes8 c'8 d'8 ees'8 | % 2
  g,8 bes16 a16 bes8 g,8 d'8 e'8 fis'8 g'8 | % 3
  g,8 bes16 a16 bes8 g8 g,8 a16 g16 a8 fis8 | % 4
  g,8 bes16 a16 bes8 g8 g,8 a16 g16 a8 fis8 | % 5
  g,16 bes,16 d16 bes,16 g,16 bes,16 d16 bes,16 g,8 bes,8 d8 g8 | % 6
  bes,16 d16 g16 d16 bes,16 d16 g16 d16 bes,8 d8 g8 bes8 | % 7
  d16 g16 bes16 g16 d16 g16 bes16 g16 d8 g8 bes8 d'8 | % 8
  bes,8 d'8 a,8 c'8 g,8 bes8 f,8 a8 | % 9
  ees,8 g8 d,8 fis8 g8 g,8 g,8 g,8 | % 10
  g,8 g,8 g,8 g,8 c8 c'8 c'8 c'8 | % 11
  bes8 bes8 bes8\trill a16 g16 a8 f8 f8 f8 | % 12
  f8 f8 f8 f8 bes,8 bes8 bes8 bes8 | % 13
  a8 a8 a8\trill g16 f16 g8 ees8 ees8 ees8 | % 14
  ees8 ees8 ees8 ees8 a,8 a8 a8 a8 | % 15
  g8 g8 g8\trill fis16 e16 fis8 d8 d8 d8 | % 16
  d8 d8 d8 d8 g,16 g16 f16 ees16 d16 c16 bes,16 a,16 | % 17
  g,16 g16 f16 ees16 d16 c16 bes,16 a,16 g,16 bes16 a16 g16 f16 ees16 d16 c16 | % 18
  bes,16 bes16 a16 g16 f16 ees16 d16 c16 bes,16 g,16 g,16 g,16 bes,16 g,16 g,16 g,16 | % 19
  bes,16 g,16 g,16 g,16 bes,16 g,16 g,16 g,16 b,16 g,16 g,16 g,16 b,16 g,16 g,16 g,16 | % 20
  b,16 g,16 g,16 g,16 b,16 g,16 g,16 g,16 c16 g,16 g,16 g,16 c16 g,16 g,16 g,16 | % 21
  c16 g,16 g,16 g,16 c16 g,16 g,16 g,16 cis16 g,16 g,16 g,16 cis16 g,16 g,16 g,16 | % 22
  cis16 g,16 g,16 g,16 cis16 g,16 g,16 g,16 d4 r4 | % 23
  d4 r4 d4 r4 | % 24
  g,8 g,8 g,8 g,8 g,8 g,8 g,8 g,8 | % 25
  g,8 g,8 g,8 g,8 d4 r16 c16 bes,16 a,16 | % 26
  g,8 g8 c8 d8 g,4 r4 | % 27
  R1 | % 28
  g16 a16 bes16 c'16 d'16 bes16 a16 g16 a16 bes16 c'16 d'16 ees'16 c'16 bes16 a16 | % 29
  bes8 a16 g16 a8 g16 fis16 g8 d8 g,4 | % 30
  c16 d16 ees16 f16 g16 ees16 d16 c16 a8 c8 a,8 c8 | % 31
  bes,16 c16 d16 ees16 f16 d16 c16 bes,16 g8 bes,8 g,8 bes,8 | % 32
  a,16 bes,16 c16 d16 ees16 c16 bes,16 a,16 f4 r4 | % 33
  R1 | % 34
  R1 | % 35
  r2 bes,16 bes16 c'16 bes16 d'16 bes16 c'16 bes16 | % 36
  d16 bes16 c'16 bes16 d'16 bes16 c'16 bes16 ees16 bes16 c'16 bes16 d'16 bes16 c'16 bes16 | % 37
  ees16 bes16 c'16 bes16 d'16 bes16 c'16 bes16 f16 a16 bes16 a16 c'16 a16 bes16 a16 | % 38
  f16 a16 bes16 a16 c'16 a16 bes16 a16 bes,8 bes,8 bes,8 bes,8 | % 39
  c8 c8 c8 c8 f8 f8 f8 f8 | % 40
  bes,8 bes,8 bes,8 bes,8 ees8 ees8 ees8 ees8 | % 41
  a,8 a,8 a,8 a,8 d8 d8 d8 d8 | % 42
  g,8 g,8 g,8 g,8 c8 c8 c8 c8 | % 43
  f,4 r4 f,4 r4 | % 44
  f,4 r4 bes,8 bes8 ees8 f8 | % 45
  bes,8 r8 r4 r2 | % 46
  r2 bes16 d'16 c'16 bes16 a16 bes16 a16 g16 | % 47
  f16 bes16 a16 g16 f16 g16 f16 ees16 d16 g16 f16 ees16 d16 ees16 d16 c16 | % 48
  bes,16 bes,16 d16 f16 bes8 r8 r2 | % 49
  R1 | % 50
  r2 ees'16 ees'16 ees'16 ees'16 ees'16 d'16 c'16 bes16 | % 51
  c'16 c'16 c'16 c'16 c'16 bes16 a16 g16 d'16 d'16 d'16 d'16 d'16 c'16 bes16 a16 | % 52
  bes16 bes16 bes16 bes16 bes16 a16 g16 f16 c'16 c'16 c'16 c'16 c'16 bes16 a16 g16 | % 53
  a16 a16 a16 a16 a16 g16 f16 ees16 f4 r4 | % 54  the part adds an F4 in parentheses above the F: left out
  b,2 c8 r8 ees8 r8 | % 55
  f8 r8 d8 r8 ees8 r8 c8 r8 | % 56
  d8 r8 b,8 r8 c4 r4 | % 57
  r2 r8 g'16 f'16 g'16 bes16 aes16 g16 | % 58
  aes8 f'16 ees'16 f'16 aes16 g16 f16 g8 ees'16 d'16 ees'16 g16 f16 ees16 | % 59
  f8 d'16 c'16 d'16 f16 ees16 d16 ees16 g16 a16 b16 c'16 ees16 d16 c16 | % 60
  g,16 c'16 d'16 c'16 g,16 c'16 d'16 b16 c8 c8 c8 c8 | % 61
  c8 c8 c8 c8 c8 c8 c8 c8 | % 62
  bes,8 bes,8 bes,8 bes,8 bes,8 bes,8 bes,8 bes,8 | % 63
  a,8 a,8 a,8 a,8 aes,8 aes,8 aes,8 aes,8 | % 64
  g,16 ees16 ees16 ees16 g16 ees16 ees16 ees16 g16 e16 e16 e16 g16 e16 e16 e16 | % 65
  aes16 f16 f16 f16 aes16 f16 f16 f16 a16 fis16 fis16 fis16 a16 fis16 fis16 fis16 | % 66
  bes16 g16 g16 g16 bes16 g16 g16 g16 b16 g16 g16 g16 b16 g16 g16 g16 | % 67
  c'16 g16 g16 g16 c'16 g16 g16 g16 d'16 g16 g16 g16 d'16 g16 g16 g16 | % 68
  ees'16 c'16 c'16 c'16 ees'16 c'16 c'16 c'16 g,16 b16 b16 b16 d'16 b16 b16 b16 | % 69
  c,16 c'16 c'16 c'16 ees'16 c'16 c'16 c'16 g,16 b16 b16 b16 d'16 b16 b16 b16 | % 70
  c,4 r4 r16 aes16 aes16 aes16 c'16 aes16 aes16 aes16 | % 71
  d'8 d'8 d'8 c'8 bes16 g16 g16 g16 bes16 g16 g16 g16 | % 72
  c'8 c'8 c'8 bes8 aes16 f16 f16 f16 aes16 f16 f16 f16 | % 73
  bes16 aes16 g16 f16 ees16 d16 c16 bes,16 aes,8 g,8 c'16 bes16 aes16 g16 | % 74
  f8 ees8 c'16 bes16 aes16 g16 f8 ees8 c'16 bes16 aes16 g16 | % 75
  f8 ees8 f8 d8 ees8 ees8 ees8 ees8 | % 76
  e8 e8 e8 e8 f8 f8 f8 f8 | % 77
  d8 d8 d8 d8 ees8 ees8 ees8 ees8 | % 78
  c8 c8 c8 c8 d8 d8 d8 d8 | % 79
  g,4 r4 g16 f16 ees16 d16 c16 bes,16 a,16 g,16 | % 80
  g8 bes8 d'8 g'8 g16 f16 ees16 d16 c16 bes,16 a,16 g,16 | % 81
  d8 fis8 a8 d'8 d16 c16 bes,16 a,16 g,16 fis,16 e,16 d,16 | % 82
  d8 fis8 a8 d'8 d16 c16 bes,16 a,16 g,16 fis,16 e,16 d,16 | % 83
  g,4 r4 r2 | % 84
  c16 c'16 bes16 c'16 c16 c'16 bes16 c'16 c16 c'16 bes16 c'16 c16 c'16 bes16 c'16 | % 85
  a8 f8 a8 c'8 r8 f8 a8 c'8 | % 86
  bes,16 bes16 a16 bes16 bes,16 bes16 a16 bes16 bes,16 bes16 a16 bes16 bes,16 bes16 a16 bes16 | % 87
  g8 ees8 g8 bes8 r8 ees8 g8 bes8 | % 88
  a,16 a16 g16 a16 a,16 a16 g16 a16 a,16 a16 g16 a16 a,16 a16 g16 a16 | % 89
  fis8 d8 fis8 a8 r8 d8 fis8 a8 | % 90
  g16 a16 g16 a16 bes16 c'16 bes16 c'16 g16 a16 g16 a16 bes16 c'16 bes16 c'16 | % 91
  g16 a16 g16 a16 bes16 c'16 bes16 c'16 d8 bes8 d8 a8 | % 92
  g,16 g,16 g,16 g,16 bes,16 g,16 g,16 g,16 b,16 g,16 g,16 g,16 b,16 g,16 g,16 g,16 | % 93
  c16 g,16 g,16 g,16 c16 g,16 g,16 g,16 cis16 g,16 g,16 g,16 cis16 g,16 g,16 g,16 | % 94
  d4 r4 d4 r4 | % 95
  g,8 g,8 g,8 g,8 g,8 g,8 g,8 g,8 | % 96
  g,8 g,8 g,8 g,8 d4 r16 c16 bes,16 a,16 | % 97
  g,8 g8 c8 d8 g,2\fermata | % 98
}

%% ---------------------------------------------------------------------------
%% II. Largo — common time, 16 bars; the part prints ♪ = 60. Dotted-16th +
%% 32nd figures throughout; the grace notes are the part's (appoggiaturas,
%% written small); trills marked, not played.
%% ---------------------------------------------------------------------------

iiLargoSoloTwo = \absolute {
  % Solo Cello 2 — read by tools/midi/read_finale_pdf.py from Jawher Matmati's part, IMSLP #32858 (CC BY-NC 3.0), one-flat signature; checked bar by bar against the part
  \key g \dorian  % one flat, as the part prints it
  \time 4/4
  r2 g8 bes16. d'32 g'8 d'8 | % 1
  \grace { f'16 } ees'8\trill d'8 r8 bes8 c'16. bes32 bes16. a32 a16. g32 g16. fis32 | % 2
  fis4 r4 d8 g16. a32 bes8 a16. g32 | % 3
  cis'4 d'4~ d'4 cis'4 | % 4
  d'16 f'16 e'16 d'16 \grace { d'16 } cis'8.\trill d'16 d'2 | % 5
  r2 d8 f16. a32 d'8 a8 | % 6
  bes8\trill a8 r8 d'8 e'16. d'32 d'16. cis'32 cis'16. b32 b16. a32 | % 7
  a4 r8 a8 bes4. a16 g16 | % 8
  a4. g16 f16 g4. f16 e16 | % 9
  f4. e16 d16 e4. e8 | % 10
  f8 r8 r8 f16 g16 a8 bes16 c'16 bes16 a16 g16 fis16 | % 11
  g8 r8 r8 g'8 fis'4. fis'8 | % 12
  g'8 g8 r8 bes8 c'8\trill bes8 r8 d'8 | % 13
  ees'8\trill d'8 r8 bes8 c'8\trill \grace { d'16 c'16 } bes8 r8 d'8 | % 14
  ees'8\trill \grace { d'16 ees'16 } d'8 r4 r2 | % 15
  r16 bes16 a16 bes16 \grace { g16 } fis8.\trill g16 g2\fermata | % 16
}

%% ---------------------------------------------------------------------------
%% III. Allegro — 3/4, 130 bars, no metronome mark in the part. Multi-measure
%% rests at mm 16–22 (7), 27–28 (2) and 101–109 (9). Bars 23–25 are written
%% in two voices in the part, the lower holding G2 under the upper line's
%% first eighth: encoded as a double stop on the beat. Three printed
%% triplets in m 39.
%% ---------------------------------------------------------------------------

iiiAllegroSoloTwo = \absolute {
  % Solo Cello 2 — read by tools/midi/read_finale_pdf.py from Jawher Matmati's part, IMSLP #32858 (CC BY-NC 3.0), one-flat signature; checked bar by bar against the part
  \key g \dorian  % one flat, as the part prints it
  \time 3/4
  g8 f8 ees8 d8 c8 g8 | % 1
  fis8 e8 d8 c8 bes,8 d'8 | % 2
  c'8 bes8 a8 g8 fis8 e16 d16 | % 3
  g8 d8 bes,8 a,8 g,8 g8 | % 4
  bes8 a8 g8 f8 ees8 bes8 | % 5
  a8 g8 f8 ees8 d8 f8 | % 6
  ees8 d8 c8 bes,8 a,8 g,16 f,16 | % 7
  bes8 f8 d8 c8 bes,8 bes8 | % 8
  d'8 c'8 bes8 a8 g8 d'8 | % 9
  cis'8 b8 a8 g8 f8 a8 | % 10
  g8 f8 e8 d8 cis8 b,16 a,16 | % 11
  d'8 a8 f8 e8 d8 a8 | % 12
  d8 e8 f8 d8 a8 a,8 | % 13
  d8 e8 f8 d8 a8 a,8 | % 14
  f8 d'8 a8 f8 d8 r8 | % 15
  R2. | % 16
  R2. | % 17
  R2. | % 18
  R2. | % 19
  R2. | % 20
  R2. | % 21
  R2. | % 22
  <g g,>8 g16 fis16 g16 g,16 g16 g,16 g16 g,16 g16 g,16 | % 23
  <f g,>8 f16 ees16 f16 g,16 f16 g,16 f16 g,16 f16 g,16 | % 24
  <ees g,>8 ees16 d16 ees16 g,16 ees16 g,16 ees16 g,16 ees16 g,16 | % 25
  d4 r4 r4 | % 26
  R2. | % 27
  R2. | % 28
  r16 d16 d16 f16 f16 a16 a16 d'16 d'16 f'16 f'16 g16 | % 29
  g8 r8 r4 r4 | % 30
  r16 a,16 a,16 cis16 cis16 e16 e16 a16 a16 cis'16 cis'16 e'16 | % 31
  f8 r8 r4 r4 | % 32
  r4 r16 g'16 g'16 cis'16 cis'16 e'16 e'16 a16 | % 33
  a16 cis'16 cis'16 g16 g16 bes16 bes16 e16 e16 g16 g16 cis16 | % 34
  cis4 r16 a,16 b,16 cis16 d16 e16 f16 g16 | % 35
  a16 cis'16 a16 e16 a16 cis'16 a16 e16 a16 cis'16 a16 e16 | % 36
  a16 d'16 a16 f16 a16 d'16 a16 f16 a16 d'16 a16 f16 | % 37
  a16 cis'16 a16 e16 a16 cis'16 a16 e16 a16 cis'16 a16 e16 | % 38
  \tuplet 3/2 { f8. g16 a8 } \tuplet 3/2 { g8. a16 bes8 } \tuplet 3/2 { a,8. b,16 cis8 } | % 39
  d'8 c'8 bes8 a8 g8 d'8 | % 40
  cis'8 b8 a8 g8 f8 a8 | % 41
  g8 f8 e8 d8 cis8 b,16 a,16 | % 42
  d8 d'8 a8 f8 d8 d'8 | % 43
  f8 e8 d8 c8 bes,8 f8 | % 44
  e8 d8 c8 bes,8 a,8 c'8 | % 45
  bes8 a8 g8 f8 e8 d16 c16 | % 46
  f8 f'8 c'8 a8 f8 a8 | % 47
  a8 g8 f8 e8 d8 a8 | % 48
  gis8 fis8 e8 d8 c8 e8 | % 49
  d8 c8 b,8 a,8 gis,8 fis,16 e,16 | % 50
  a,8 e8 c8 b,8 a,8 a8 | % 51
  a8 b8 c'8 d'8 e'8 e8 | % 52
  a8 b8 c'8 d'8 e'8 e8 | % 53
  a,4 r4 r4 | % 54
  R2. | % 55
  a16 e16 f16 e16 a16 e16 f16 e16 a16 e16 f16 e16 | % 56
  b16 e16 f16 e16 b16 e16 f16 e16 b16 e16 f16 e16 | % 57
  c'8 a8 e8 c8 a,4 | % 58
  cis'16 d'16 cis'16 a16 cis'16 d'16 cis'16 a16 cis'16 d'16 cis'16 a16 | % 59
  g4 e'4 g'4 | % 60
  d'16 e'16 d'16 a16 d'16 e'16 d'16 a16 d'16 e'16 d'16 a16 | % 61
  f4 a4 d'4 | % 62
  d'16 e'16 d'16 g16 d'16 e'16 d'16 g16 d'16 e'16 d'16 g16 | % 63
  e4 g4 c'4 | % 64
  c'16 d'16 c'16 f16 c'16 d'16 c'16 f16 c'16 d'16 c'16 f16 | % 65
  d4 f4 bes4 | % 66
  bes16 c'16 bes16 f16 bes16 c'16 bes16 f16 bes16 c'16 bes16 f16 | % 67
  e4 g4 c'4 | % 68
  c'16 d'16 c'16 a16 c'16 d'16 c'16 a16 c'16 d'16 c'16 a16 | % 69
  f4 a4 c'4 | % 70
  bes4~ bes16 a16 bes16 c'16 d'16 ees'16 f'16 g'16 | % 71
  d'8 bes8 a4.\trill bes8 | % 72
  bes8 a8 g8 f8 ees8 bes8 | % 73
  a8 g8 f8 ees8 d8 f8 | % 74
  ees8 d8 c8 bes,8 a,8 g,16 f,16 | % 75
  bes,8 f8 d8 c8 bes,8 bes8 | % 76
  f'8 e'8 d'8 c'8 bes8 f'8 | % 77
  e'8 d'8 c'8 bes8 a8 c'8 | % 78
  bes8 a8 g8 f8 e8 d16 c16 | % 79
  f8 f'8 a8 g8 f8 b8 | % 80
  c'8 bes8 aes8 g8 f8 c'8 | % 81
  b8 a8 g8 f8 ees8 g8 | % 82
  f8 ees8 d8 c8 b,8 a,16 g,16 | % 83
  c8 g8 ees8 d8 c8 g8 | % 84
  c8 d8 ees8 c8 g8 g,8 | % 85
  c8 d8 ees8 c8 g8 g,8 | % 86
  c'16 g16 c'16 g16 c'16 g16 c'16 g16 c'16 g16 c'16 g16 | % 87
  g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 | % 88
  d'16 b16 d'16 b16 d'16 b16 d'16 b16 d'16 b16 d'16 b16 | % 89
  c16 c16 c16 c16 c16 c16 c16 c16 c16 c16 c16 c16 | % 90
  c'16 a16 c'16 a16 c'16 a16 c'16 a16 c'16 a16 c'16 a16 | % 91
  bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 bes,16 | % 92
  bes16 a16 bes16 g16 bes16 g16 bes16 g16 bes16 g16 bes16 g16 | % 93
  d16 d16 d16 d16 d16 d16 d16 d16 d16 d16 d16 d16 | % 94
  c'16 a16 c'16 a16 c'16 a16 c'16 a16 c'16 a16 c'16 a16 | % 95
  g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 g,16 | % 96
  g,8 g4 bes4 d'8 | % 97
  d8 fis4 a4 d'8 | % 98
  g,8 g4 bes4 d'8 | % 99
  d'8 d8 a,8 fis,8 d,8 r8 | % 100
  R2. | % 101
  R2. | % 102
  R2. | % 103
  R2. | % 104
  R2. | % 105
  R2. | % 106
  R2. | % 107
  R2. | % 108
  R2. | % 109
  d'8 c'16 bes16 a16 g16 f16 ees16 d8 f8 | % 110
  ees8 c8 ees8 g8 c'8 r8 | % 111
  ees'8 d'16 c'16 bes16 a16 g16 f16 ees8 g8 | % 112
  fis8 d8 fis8 a8 d'8 r8 | % 113
  fis'8 e'16 d'16 c'16 bes16 a16 g16 fis8 a8 | % 114
  g8 ees8 g8 bes8 ees'8 r8 | % 115
  g'8 f'16 ees'16 d'16 c'16 bes16 a16 g8 ees'8 | % 116
  fis8 d8 fis8 a8 c'8 r8 | % 117
  bes8 fis8 g8 bes,8 c8 d8 | % 118
  g,16 g16 g16 g16 bes,16 g16 g16 g16 bes,16 g16 g16 g16 | % 119
  a,16 g16 g16 g16 a,16 g16 g16 g16 a,16 g16 g16 g16 | % 120
  a,16 fis16 fis16 fis16 a,16 fis16 fis16 fis16 a,16 fis16 fis16 fis16 | % 121
  g8 f8 ees8 d8 c8 g8 | % 122
  fis8 e8 d8 c8 bes,8 d'8 | % 123
  c'8 bes8 a8 g8 fis8 e16 d16 | % 124
  g8 d8 bes,8 a,8 g,8 d8 | % 125
  g8 a8 bes8 g8 d'8 d8 | % 126
  g,8 a,8 bes,8 g,8 d8 d,8 | % 127
  g8 a8 bes8 g8 d'8 d8 | % 128
  g,8 a,8 bes,8 g,8 d8 d,8 | % 129
  g,2.\fermata | % 130
}

