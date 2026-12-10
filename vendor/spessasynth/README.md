# spessasynth_lib (vendored)

The SoundFont MIDI synthesizer and sequencer behind the MIDI practice pages
(`midi.js`). Two files, both built from npm packages, both Apache-2.0
(see `LICENSE`):

| file | what | from |
|---|---|---|
| `spessasynth_lib.js` | the main-thread API (`WorkletSynthesizer`, `Sequencer`, `SoundBankManager`), bundled as one ES module with its `spessasynth_core` dependency inlined | `spessasynth_lib@4.4.13` + `spessasynth_core@4.4.16` |
| `spessasynth_processor.min.js` | the AudioWorklet processor that renders the audio, loaded by URL with `audioWorklet.addModule` | `spessasynth_lib@4.4.13`, copied as shipped |

Vendored rather than loaded from a CDN because the worklet has to be fetched
by URL at runtime and the page should keep working when a CDN doesn't; and
pinned, because the library's API moved between 3.x and 4.x and `midi.js`
is written against 4.4.

To update: bump the versions in `tools/midi/package.json` and run
`tools/midi/vendor-player.sh`; it installs the packages there, bundles with
esbuild and copies the three files here. Then bump `?v=` on `midi.js` in
`song.html` if `midi.js` had to change with it.

Project: https://github.com/spessasus/spessasynth_lib
