// Entry point for the vendored player bundle (see vendor-player.sh): all of
// spessasynth_lib, plus the MIDI parser from spessasynth_core so midi.js can
// read a file once, set its loop points and hand the parsed object to the
// sequencer.
export * from 'spessasynth_lib';
export { BasicMIDI } from 'spessasynth_core';
