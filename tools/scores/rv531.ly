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
%% Each block is `name = \absolute { … }`: setup lines first (\key, \time, a
%% \tempo on the SoloOne block, \partial for a pickup), then ONE MEASURE PER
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
