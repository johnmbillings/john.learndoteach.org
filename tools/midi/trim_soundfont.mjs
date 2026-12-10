// Cut a General MIDI SoundFont down to the string presets the Vivaldi page
// needs, and compress the samples, so a phone on cellular loads about a
// megabyte instead of a hundred and fifty.
//
//   node tools/midi/trim_soundfont.mjs /path/to/FluidR3_GM.sf2 midi/strings.sf3 [vorbis-quality]
//
// Keeps bank 0 programs 40–43 (Violin, Viola, Cello, Contrabass) — the four
// LilyPond assigns to the six staves of the concerto — drops every instrument
// and sample nothing left refers to, and re-encodes each sample as Ogg Vorbis
// (SoundFont 3, which the vendored synthesizer decodes). Vorbis quality 0 is
// about 64 kbit/s and leaves the strings indistinguishable from the original
// on a phone speaker; the number is ffmpeg's -q:a scale (-1 … 10).
//
// Source: FluidR3_GM.sf2 by Frank Wen, MIT licence — the Debian/Ubuntu package
// fluid-soundfont-gm, or https://member.keymusician.com/Member/FluidR3_GM/
// (also mirrored at musescore.org). The licence travels with the output as
// midi/strings.sf3.LICENSE; keep the two together.
//
// Needs the spessasynth_core package (run `npm install spessasynth_core@4.4`
// in a scratch directory and point NODE_PATH at it, or run from such a
// directory) and ffmpeg with libvorbis on PATH.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { SoundBankLoader } from 'spessasynth_core';

const [, , inPath, outPath, quality = '0'] = process.argv;
if (!inPath || !outPath) {
  console.error('usage: node tools/midi/trim_soundfont.mjs <GM.sf2> <out.sf3> [vorbis-quality]');
  process.exit(1);
}

const KEEP = new Map([[40, 'Violin'], [41, 'Viola'], [42, 'Cello'], [43, 'Contrabass']]);

const buf = readFileSync(inPath);
const bank = SoundBankLoader.fromArrayBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
console.log(`read ${inPath}: ${bank.presets.length} presets, ${bank.samples.length} samples`);

for (const preset of [...bank.presets]) {
  const wanted = preset.bankMSB === 0 && preset.bankLSB === 0 && !preset.isDrum && KEEP.has(preset.program);
  if (!wanted) bank.deletePreset(preset);
}
bank.removeUnusedElements();
const kept = bank.presets.map(p => `${p.program} ${p.name}`).sort();
console.log('kept presets:', kept.join(', '));
if (bank.presets.length !== KEEP.size) {
  console.error(`expected ${KEEP.size} presets, found ${bank.presets.length} — is this a GM bank?`);
  process.exit(1);
}

let points = 0;
for (const sample of bank.samples) {
  const audio = sample.getAudioData();
  points += audio.length;
  const pcm = Buffer.from(new Float32Array(audio).buffer);
  const r = spawnSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error',
    '-f', 'f32le', '-ar', String(sample.sampleRate), '-ac', '1', '-i', 'pipe:0',
    '-c:a', 'libvorbis', '-q:a', quality, '-f', 'ogg', 'pipe:1',
  ], { input: pcm, maxBuffer: 1 << 26 });
  if (r.status !== 0) {
    console.error(`ffmpeg failed on ${sample.name}: ${r.stderr}`);
    process.exit(1);
  }
  // The length is passed through so the loop points still land where the
  // original sample had them.
  sample.setRawData(new Uint8Array(r.stdout), audio.length);
}

const out = bank.writeSF3();
writeFileSync(outPath, Buffer.from(out));
console.log(`wrote ${outPath}: ${bank.samples.length} samples (${(points / 44100).toFixed(0)} s of audio), ${(out.byteLength / 1024).toFixed(0)} KB`);
