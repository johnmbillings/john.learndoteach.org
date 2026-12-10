// The MIDI player for song.html — what plays when a song in songs.json has a
// `midi` field instead of a YouTube id or an audio file. song.js drives it
// through the same handful of calls it drives the other two with (play, pause,
// seek, time, rate) plus what only a MIDI file can offer: positions by bar
// number, a loop the sequencer itself holds, a voice switched off while the
// rest keep playing, and a count-in on the synth's own clock.
//
// The synthesizer is spessasynth_lib (vendor/spessasynth/, Apache-2.0): a
// SoundFont synth in an AudioWorklet with its own sequencer, which is what
// makes the speed slider change tempo and not pitch, and keeps time when the
// main thread is busy or the screen is off. It is fetched only by a page that
// needs it — `import()` below — so the YouTube pages never load it.
//
// A movement is a standard MIDI file plus a measure map built next to it by
// tools/midi/build_midi.py: where each bar starts in ticks and seconds, and
// which channel each named track took. Bar numbers on the page are the
// numbers in that map, which are the numbers in the IMSLP parts.
//
// Exposed as window.MidiPlayer = { create }.

const MidiPlayer = (() => {
  'use strict';

  const VENDOR = 'vendor/spessasynth/';

  // Loop points are given to the sequencer as "hard": every note is cut at the
  // seam and the controllers re-sent, so a bar that starts in silence starts
  // in silence the second time too.
  const LOOP_TYPE = 'hard';

  function url(path) {
    return new URL(path, document.baseURI).href;
  }

  // Fetch with a progress callback, for the "loading sounds… 40%" line: the
  // SoundFont is the one download big enough to be worth a number.
  async function fetchBytes(path, onProgress) {
    const r = await fetch(url(path));
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    const total = Number(r.headers.get('content-length')) || 0;
    if (!r.body || !onProgress || !total) return r.arrayBuffer();
    const reader = r.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(got / total);
    }
    const out = new Uint8Array(got);
    let at = 0;
    for (const c of chunks) { out.set(c, at); at += c.length; }
    return out.buffer;
  }

  // One bar of clicks on `ctx`, the first one bright. The same shape as the
  // click in audio.js, on this context rather than that one, so the clicks
  // and the first note share a clock.
  function scheduleClick(ctx, t, accent) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 2000 : 1500;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.3 : 0.2, t + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  // Build the player: the audio context, the synthesizer, its SoundFont. The
  // promise it returns settles once the sounds are loaded; `load()` then
  // brings in a movement. `voices` are the page's toggles — each names the
  // tracks it covers — and `onStatus` gets a line of text to show while
  // things load.
  async function create({ soundfont, voices, onStatus }) {
    const status = (s) => { if (onStatus) onStatus(s); };

    // iPhone: Web Audio is "ambient" by default, which the ring/silent
    // switch mutes. Asking for a playback session (Safari 17+) exempts the
    // page, like a music app. Older Safari ignores the property.
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) {}

    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx;
    try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { ctx = new AC(); }

    status('loading the player…');
    const lib = await import(url(VENDOR + 'spessasynth_lib.js'));
    await ctx.audioWorklet.addModule(url(VENDOR + 'spessasynth_processor.min.js'));
    const synth = new lib.WorkletSynthesizer(ctx);
    synth.connect(ctx.destination);
    await synth.isReady;
    // Dry: a practice track is clearer without the synth's hall, and the
    // reverb is the one part of the engine that costs a phone real CPU.
    try { synth.setMasterParameter('reverbGain', 0); } catch (e) {}

    status('loading sounds…');
    const sf = await fetchBytes(soundfont, (f) => status(`loading sounds… ${Math.round(f * 100)}%`));
    await synth.soundBankManager.addSoundBank(sf, 'strings');

    const seq = new lib.Sequencer(synth, { skipToFirstNoteOn: false });
    seq.autoNextSong = false;
    seq.loopCount = 0;

    let midi = null;        // the parsed file of the loaded movement
    let map = null;         // its measure map
    let rate = 1;
    let loopRange = null;   // { start, end } in ticks while a section loops
    let endedCb = null;
    let channelsOf = {};    // voice id -> [channel]
    let muted = {};         // voice id -> bool, reapplied after every load
    let countInTimer = null;

    // The screen stays on while it plays, as it would under a video; without
    // this a phone on a stand dims halfway through a movement.
    let wakeLock = null;
    function holdScreen(on) {
      if (!('wakeLock' in navigator)) return;
      if (on && !wakeLock) {
        navigator.wakeLock.request('screen').then((lock) => {
          wakeLock = lock;
          lock.addEventListener('release', () => { wakeLock = null; });
        }).catch(() => {});
      } else if (!on && wakeLock) {
        wakeLock.release().catch(() => {});
        wakeLock = null;
      }
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !seq.paused) holdScreen(true);
    });

    seq.eventHandler.addEvent('songEnded', 'song-page', () => {
      // A looping section never ends; a play-through does.
      holdScreen(false);
      if (!loopRange && endedCb) endedCb();
    });

    function songChange() {
      return new Promise((resolve) => {
        seq.eventHandler.addEvent('songChange', 'song-page-load', () => {
          seq.eventHandler.removeEvent('songChange', 'song-page-load');
          resolve();
        });
      });
    }

    function applyMutes() {
      Object.entries(channelsOf).forEach(([id, channels]) => {
        channels.forEach((ch) => {
          const channel = synth.midiChannels[ch];
          if (channel) channel.setSystemParameter('isMuted', !!muted[id]);
        });
      });
    }

    // Hand the sequencer the movement with the given loop points. The
    // sequencer takes a copy, so a change of loop is a reload; the position
    // is restored afterwards by whoever asked.
    async function reload(range) {
      midi.loop = range
        ? { start: range.start, end: range.end, type: LOOP_TYPE }
        : { start: 0, end: map.end.tick, type: LOOP_TYPE };
      loopRange = range;
      seq.loadNewSongList([midi]);
      await songChange();
      seq.loopCount = range ? Infinity : 0;
      seq.playbackRate = rate;
      applyMutes();
    }

    // --- bars <-> seconds, from the measure map ------------------------------

    function measure(n) {
      return map ? map.measures.find((m) => m.n === n) : null;
    }

    function firstMeasure() { return map ? map.measures[0].n : 1; }
    function lastMeasure() { return map ? map.measures[map.measures.length - 1].n : 1; }

    function clampMeasure(n) {
      const v = Math.round(Number(n));
      if (!Number.isFinite(v)) return firstMeasure();
      return Math.max(firstMeasure(), Math.min(lastMeasure(), v));
    }

    // Where bar n starts, and where it ends (the start of the next, or the
    // end of the movement).
    function startOf(n) { const m = measure(clampMeasure(n)); return m ? m.time : 0; }
    function endOf(n) {
      const next = measure(clampMeasure(n) + 1);
      return next ? next.time : (map ? map.end.time : 0);
    }
    function tickStartOf(n) { const m = measure(clampMeasure(n)); return m ? m.tick : 0; }
    function tickEndOf(n) {
      const next = measure(clampMeasure(n) + 1);
      return next ? next.tick : (map ? map.end.tick : 0);
    }

    // The bar and beat at a time: { n, beat } with beat counted from 1.
    function measureAt(seconds) {
      if (!map || !map.measures.length) return { n: 1, beat: 1 };
      let lo = 0;
      let hi = map.measures.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (map.measures[mid].time <= seconds) lo = mid; else hi = mid - 1;
      }
      const m = map.measures[lo];
      const length = (lo + 1 < map.measures.length ? map.measures[lo + 1].time : map.end.time) - m.time;
      const beatLength = length / (m.beats || map.beatsPerMeasure || 4);
      const beat = beatLength > 0 ? Math.floor((seconds - m.time) / beatLength) + 1 : 1;
      return { n: m.n, beat: Math.max(1, Math.min(m.beats || map.beatsPerMeasure || 4, beat)) };
    }

    // --- the interface song.js drives ---------------------------------------

    const player = {
      get ready() { return !!map; },
      get map() { return map; },
      get bpm() { return map ? map.bpm : 0; },
      get duration() { return map ? map.end.time : 0; },

      // Bring in a movement: its file and its measure map. Stops whatever was
      // playing. Resolves once the sequencer has it.
      async load(file) {
        this.stopCountIn();
        if (!seq.paused) seq.pause();
        status('loading the movement…');
        const mapPath = file.replace(/\.midi?$/, '') + '.json';
        const [bytes, mapJson] = await Promise.all([
          fetchBytes(file),
          fetch(url(mapPath)).then((r) => { if (!r.ok) throw new Error(`${mapPath}: ${r.status}`); return r.json(); }),
        ]);
        midi = lib.BasicMIDI.fromArrayBuffer(bytes, file);
        map = mapJson;
        // Which channels each voice toggle covers, by the track names the
        // builder wrote into the file.
        channelsOf = {};
        (voices || []).forEach((v) => {
          channelsOf[v.id] = (map.tracks || [])
            .filter((t) => (v.tracks || []).includes(t.name))
            .map((t) => t.channel);
        });
        await reload(null);
        status('');
      },

      // Must be called inside a tap, before anything async: iOS only opens
      // the audio output from a user gesture, and keeps it 'interrupted'
      // after a lock or a phone call until the next one.
      unlock() {
        if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
      },

      play() { this.unlock(); seq.play(); holdScreen(true); },
      pause() { this.stopCountIn(); if (!seq.paused) seq.pause(); holdScreen(false); },
      playing() { return !seq.paused; },
      time() { return seq.currentTime; },
      seek(seconds) { seq.currentTime = Math.max(0, seconds); },
      rate() { return rate; },
      setRate(r) {
        rate = Math.max(0.1, Math.min(4, Number(r) || 1));
        seq.playbackRate = rate;
      },

      measureAt, startOf, endOf, clampMeasure, firstMeasure, lastMeasure,

      // Loop bars a..b (inclusive, by number): the sequencer loops them on its
      // own clock, so the seam is exact. `keep` holds the current position if
      // it falls inside the range; otherwise playback starts at a.
      async loop(a, b, keep) {
        const was = seq.currentTime;
        const playing = !seq.paused;
        const start = tickStartOf(a);
        const end = Math.max(start + 1, tickEndOf(b));
        await reload({ start, end });
        const inside = keep && was >= startOf(a) && was < endOf(b);
        seq.currentTime = inside ? was : startOf(a);
        if (playing) seq.play();
      },

      // Back to playing straight through.
      async unloop() {
        if (!loopRange) return;
        const was = seq.currentTime;
        const playing = !seq.paused;
        await reload(null);
        seq.currentTime = was;
        if (playing) seq.play();
      },
      get looping() { return !!loopRange; },

      // Switch a voice on or off while playing. Nothing restarts: the
      // channel just stops answering note-ons.
      setVoice(id, on) {
        muted[id] = !on;
        applyMutes();
      },

      // One bar of clicks at the current tempo and speed, then the promise
      // resolves on the downbeat: the caller starts playback there. onBeat
      // is called as each click sounds, for the readout.
      countIn(onBeat) {
        this.unlock();
        this.stopCountIn();
        const beats = map ? (map.beatsPerMeasure || 4) : 4;
        const bpm = map ? map.bpm : 90;
        const beat = 60 / bpm / rate;
        const t0 = ctx.currentTime + 0.08;
        for (let b = 0; b < beats; b++) scheduleClick(ctx, t0 + b * beat, b === 0);
        return new Promise((resolve) => {
          const timers = [];
          for (let b = 0; b < beats; b++) {
            timers.push(setTimeout(() => { if (onBeat) onBeat(b + 1, beats); },
              Math.max(0, (t0 + b * beat - ctx.currentTime) * 1000)));
          }
          timers.push(setTimeout(() => { countInTimer = null; resolve(true); },
            Math.max(0, (t0 + beats * beat - ctx.currentTime) * 1000)));
          countInTimer = { timers, resolve };
        });
      },
      get countingIn() { return !!countInTimer; },
      stopCountIn() {
        if (!countInTimer) return;
        countInTimer.timers.forEach(clearTimeout);
        countInTimer.resolve(false);
        countInTimer = null;
      },

      onEnded(cb) { endedCb = cb; },
    };

    status('');
    return player;
  }

  return { create };
})();

window.MidiPlayer = MidiPlayer;
