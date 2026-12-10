// Player + audio engine for song.html. Driven entirely by the song's entry in
// songs.json (looked up via the ?s=<slug> query param). See README.md.
//
// Three things can be behind the page: a YouTube video, an audio file, or —
// when the entry has a `midi` field — a MIDI file played by midi.js. The
// loops, the speed slider and the play button work the same over all three;
// the differences (where a position comes from, how a loop is held) are kept
// to the few functions that ask the engine something.

const params = new URLSearchParams(window.location.search);
const slug = params.get('s');

if (!slug) {
  document.getElementById('song-title').textContent = 'no song specified';
} else {
  init(slug);
}

// Scale-degree patterns (semitone offsets from the root, including the octave).
const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11, 12],
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
  lydian: [0, 2, 4, 6, 7, 9, 11, 12],
  mixolydian: [0, 2, 4, 5, 7, 9, 10, 12],
  aeolian: [0, 2, 3, 5, 7, 8, 10, 12],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  'natural minor': [0, 2, 3, 5, 7, 8, 10, 12],
  locrian: [0, 1, 3, 5, 6, 8, 10, 12],
};

const { pitchToMidi } = AudioKit;

function init(slug) {
  let player;
  let playerReady = false;
  let loopActive = false;
  let playActive = false;
  let currentLoopIndex = null;
  let loops = [];
  let isVideoMode = false;
  let isAudioMode = false;
  let isMidiMode = false;
  let fineTune = false;

  // MIDI mode: the player (midi.js), the song's `midi` entry, and which of
  // its movements is up. Loops in this mode are bar numbers, inclusive —
  // "1" to "12" plays bars 1 through 12 — and belong to a movement.
  let midi = null;
  let midiSong = null;
  let movementIdx = 0;
  let countInOn = true;
  let countInText = null;   // "in · 2" while the count-in runs

  const loopsContainer = document.getElementById('loops');
  const addLoopBtn = document.getElementById('add-loop');
  const playBtn = document.getElementById('play-btn');
  const speedInput = document.getElementById('speed');
  const speedDisplay = document.getElementById('speed-display');
  const audioElement = document.getElementById('audio');
  const videoWrapper = document.getElementById('video-wrapper');
  const audioWrapper = document.getElementById('audio-wrapper');
  const scoreWrapper = document.getElementById('score-wrapper');
  const scoreImg = document.getElementById('score-img');
  const timeDisplay = document.getElementById('time-display');
  const midiPanel = document.getElementById('midi-panel');

  // --- Scale buttons (data-driven via the song's "scales" field) ---
  function setupScales(scales) {
    const container = document.getElementById('scale-tools');
    const root = scales.root || 'A♭';
    const baseMidi = pitchToMidi(root, 4);
    if (baseMidi === null) return;
    (scales.items || []).forEach((item) => {
      const intervals = MODES[String(item.mode).toLowerCase()];
      if (!intervals) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label || `${root} ${item.mode}`;
      btn.addEventListener('click', () => AudioKit.playSequence(baseMidi, intervals));
      container.appendChild(btn);
    });
    if (container.children.length) container.style.display = 'flex';
  }

  // --- Drone — sustained root with optional perfect fifth (shared engine in
  // audio.js). Root pitch comes from the song's "drone" field (note name,
  // octave optional); a missing/null field leaves the drone off. ---
  const dronePanel = document.getElementById('drone-panel');
  const droneBtn = document.getElementById('drone-btn');
  const fifthToggle = document.getElementById('drone-fifth');
  const volumeInput = document.getElementById('drone-volume');
  let droneLabel = 'A♭';
  const drone = AudioKit.createDrone();
  drone.setRoot(56); // A♭3 default
  drone.setVolume(parseFloat(volumeInput.value));

  droneBtn.addEventListener('click', () => {
    if (drone.playing) {
      drone.stop();
      droneBtn.textContent = droneLabel;
      droneBtn.classList.remove('on');
    } else {
      drone.start();
      droneBtn.textContent = 'stop';
      droneBtn.classList.add('on');
    }
  });
  fifthToggle.addEventListener('change', () => drone.setFifth(fifthToggle.checked));
  volumeInput.addEventListener('input', () => drone.setVolume(parseFloat(volumeInput.value)));

  function showScore(src) {
    if (!src) { scoreWrapper.classList.remove('active'); return; }
    scoreImg.src = src;
    scoreWrapper.classList.add('active');
  }
  function hideScore() {
    scoreWrapper.classList.remove('active');
  }

  function parseTime(t) {
    const parts = t.split(':');
    if (parts.length === 1) return parseFloat(parts[0]) || 0;
    if (parts.length === 3) return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseFloat(parts[2]);
    return parseInt(parts[0], 10) * 60 + parseFloat(parts[1]);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function formatTimeFine(sec) {
    const tenths = Math.max(0, Math.round(sec * 10));
    const m = Math.floor(tenths / 600);
    const s = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
    return `${m}:${s}.${tenths % 10}`;
  }

  // Where playback currently is, whichever engine is driving it. Returns 0
  // rather than throwing while the YouTube player is still starting up.
  function currentTime() {
    try {
      if (isVideoMode) {
        return playerReady && player && player.getCurrentTime ? player.getCurrentTime() : 0;
      }
      if (isAudioMode) return audioElement.currentTime || 0;
      if (isMidiMode) return midi && midi.ready ? midi.time() : 0;
    } catch (e) {}
    return 0;
  }

  // Playback rate and state, for the synced metronome (beat.js): it follows
  // the speed slider through the rate, and falls silent while paused.
  function currentRate() {
    try {
      if (isVideoMode) return playerReady && player && player.getPlaybackRate ? player.getPlaybackRate() : 1;
      if (isAudioMode) return audioElement.playbackRate || 1;
      if (isMidiMode) return midi ? midi.rate() : 1;
    } catch (e) {}
    return 1;
  }

  function isPlaying() {
    try {
      if (isVideoMode) return !!(playerReady && player && player.getPlayerState && player.getPlayerState() === YT.PlayerState.PLAYING);
      if (isAudioMode) return !audioElement.paused && !audioElement.ended;
      if (isMidiMode) return !!(midi && midi.playing());
    } catch (e) {}
    return false;
  }

  // The readout: a time, or in MIDI mode the bar and the beat — "m 12 · 3" —
  // which is what a part is read by.
  function updateTimeDisplay() {
    if (isMidiMode) {
      if (countInText) { timeDisplay.textContent = countInText; return; }
      if (!midi || !midi.ready) { timeDisplay.textContent = '–'; return; }
      const { n, beat } = midi.measureAt(currentTime());
      timeDisplay.textContent = `m ${n} · ${beat}`;
      return;
    }
    timeDisplay.textContent = formatTimeFine(currentTime());
  }

  // A loop field's text for the current position: a time, or a bar number.
  function formatPos(sec) {
    if (isMidiMode) return midi && midi.ready ? String(midi.measureAt(sec).n) : '1';
    return (fineTune ? formatTimeFine : formatTime)(sec);
  }

  // A loop's bounds in seconds, whatever its fields are written in. A MIDI
  // loop's `end` is the last bar to play, so the bound is where that bar
  // ends.
  function loopBounds(i) {
    const a = loops[i].start.value;
    const b = loops[i].end.value;
    if (isMidiMode) {
      if (!midi || !midi.ready) return { start: 0, end: 0 };
      return { start: midi.startOf(midi.clampMeasure(a)), end: midi.endOf(midi.clampMeasure(b)) };
    }
    return { start: parseTime(a), end: parseTime(b) };
  }

  // Stamp the playing position into a loop field, so sections can be placed
  // by ear instead of by arithmetic.
  function makeSetButton(input) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'set-btn';
    b.textContent = 'set';
    b.title = 'set to the current playback position';
    b.setAttribute('aria-label', `set ${input.className} to the current playback position`);
    b.addEventListener('click', () => {
      input.value = formatPos(currentTime());
      input.dispatchEvent(new Event('change'));
    });
    return b;
  }

  function nudge(input, delta) {
    const cur = parseTime(input.value);
    const base = Number.isFinite(cur) ? cur : 0;
    input.value = formatTimeFine(base + delta);
  }

  function makeNudgeButtons(input) {
    const wrap = document.createElement('span');
    wrap.className = 'nudge';
    const target = input.className;
    const mk = (label, delta, action) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nudge-btn';
      b.textContent = label;
      b.title = `${label}0.1s`;
      b.setAttribute('aria-label', `${action} ${target} by 0.1 seconds`);
      b.addEventListener('click', () => nudge(input, delta));
      return b;
    };
    wrap.appendChild(mk('−', -0.1, 'decrease'));
    wrap.appendChild(mk('+', 0.1, 'increase'));
    return wrap;
  }

  function createLoopElement(startVal, endVal, label, scoreSrc) {
    if (label) {
      const labelDiv = document.createElement('div');
      labelDiv.className = 'loop-label';
      labelDiv.textContent = label;
      loopsContainer.appendChild(labelDiv);
    }

    const div = document.createElement('div');
    div.className = 'loop';

    const startLabel = document.createElement('label');
    startLabel.textContent = isMidiMode ? 'mm ' : 'start ';
    const startInput = document.createElement('input');
    startInput.type = 'text';
    startInput.className = 'start';
    startInput.value = startVal;
    if (isMidiMode) startInput.inputMode = 'numeric';
    startLabel.appendChild(startInput);
    startLabel.appendChild(makeSetButton(startInput));
    if (fineTune) startLabel.appendChild(makeNudgeButtons(startInput));

    const endLabel = document.createElement('label');
    endLabel.textContent = isMidiMode ? 'to ' : 'end ';
    const endInput = document.createElement('input');
    endInput.type = 'text';
    endInput.className = 'end';
    endInput.value = endVal;
    if (isMidiMode) endInput.inputMode = 'numeric';
    endLabel.appendChild(endInput);
    endLabel.appendChild(makeSetButton(endInput));
    if (fineTune) endLabel.appendChild(makeNudgeButtons(endInput));

    const btn = document.createElement('button');
    btn.textContent = 'loop section';
    btn.className = 'loop-btn';
    const index = loops.length;
    btn.addEventListener('click', () => handleLoopButton(index));

    div.appendChild(startLabel);
    div.appendChild(endLabel);
    div.appendChild(btn);
    loopsContainer.appendChild(div);

    loops.push({ start: startInput, end: endInput, button: btn, scoreSrc: scoreSrc || null });

    // A MIDI loop is held by the sequencer, so an edit to a looping section
    // has to be handed over; the position is kept if it still falls inside.
    if (isMidiMode) {
      [startInput, endInput].forEach((input) => input.addEventListener('change', () => {
        if (!midi || !midi.ready) return;
        const a = midi.clampMeasure(input === startInput ? input.value : startInput.value);
        const b = Math.max(a, midi.clampMeasure(endInput.value));
        startInput.value = a;
        endInput.value = b;
        if (loopActive && currentLoopIndex === index) midi.loop(a, b, true).catch(() => {});
      }));
    }
  }

  function stopLoop() {
    if (currentLoopIndex !== null) {
      loops[currentLoopIndex].button.textContent = 'loop section';
    }
    if (isVideoMode && player && loopActive) {
      player.pauseVideo();
    } else if (isAudioMode && loopActive) {
      audioElement.pause();
    } else if (isMidiMode && midi) {
      // Whether or not a loop was running: a count-in may be.
      midi.pause();
      endCountIn();
    }
    loopActive = false;
    currentLoopIndex = null;
  }

  // The count-in, shown in the readout as it ticks. Starting a loop or the
  // piece waits on it; stopping anything cuts it short.
  function runCountIn() {
    if (!countInOn) return Promise.resolve(true);
    return midi.countIn((beat) => { countInText = `in · ${beat}`; updateTimeDisplay(); })
      .then((done) => { endCountIn(); return done; });
  }
  function endCountIn() {
    countInText = null;
    updateTimeDisplay();
  }

  function startLoop(i) {
    if (isVideoMode && !playerReady) return;
    if (isAudioMode && !audioElement.src) return;
    if (isMidiMode && !(midi && midi.ready)) return;
    playActive = false;
    playBtn.textContent = 'play piece';
    if (isMidiMode) {
      // Unlock inside the tap, before anything waits.
      midi.unlock();
      const a = midi.clampMeasure(loops[i].start.value);
      const b = Math.max(a, midi.clampMeasure(loops[i].end.value));
      loops[i].start.value = a;
      loops[i].end.value = b;
      loops[i].button.textContent = 'stop';
      currentLoopIndex = i;
      loopActive = true;
      showScore(loops[i].scoreSrc);
      midi.loop(a, b, false)
        .then(() => runCountIn())
        .then((go) => { if (go && loopActive && currentLoopIndex === i) midi.play(); })
        .catch((err) => { console.error('loop failed to start:', err); stopLoop(); });
      return;
    }
    const start = parseTime(loops[i].start.value);
    if (isVideoMode) {
      player.seekTo(start, true);
      player.playVideo();
    } else {
      audioElement.currentTime = start;
      audioElement.play();
    }
    loops[i].button.textContent = 'stop';
    currentLoopIndex = i;
    loopActive = true;
    showScore(loops[i].scoreSrc);
  }

  // Only the YouTube and audio engines need the seam watched from here: the
  // MIDI sequencer holds its own loop points.
  function checkLoop() {
    if (!loopActive || currentLoopIndex === null || isMidiMode) return;
    try {
      const { start, end } = loopBounds(currentLoopIndex);
      if (end <= start) return;
      let currentTime;
      if (isVideoMode) {
        currentTime = player.getCurrentTime();
        if (currentTime >= end) {
          player.seekTo(start, true);
        }
      } else if (isAudioMode) {
        currentTime = audioElement.currentTime;
        if (currentTime >= end) {
          audioElement.currentTime = start;
        }
      }
    } catch (e) {}
  }

  function handleLoopButton(i) {
    if (loopActive && currentLoopIndex === i) {
      stopLoop();
    } else {
      stopLoop();
      startLoop(i);
    }
  }

  addLoopBtn.addEventListener('click', () => {
    const last = loops[loops.length - 1];
    if (isMidiMode) {
      // The next bars on from the last loop, four at a time.
      const a = last && midi ? midi.clampMeasure(Number(last.end.value) + 1) : (midi ? midi.firstMeasure() : 1);
      const b = midi ? midi.clampMeasure(a + 3) : a + 3;
      createLoopElement(String(a), String(b));
      return;
    }
    const fmt = fineTune ? formatTimeFine : formatTime;
    // A song with no loops yet still needs a first one to build from. Carry the
    // previous end through as typed — reformatting it would round away tenths
    // on a song that has them without "fineTune".
    const startVal = last ? last.end.value : fmt(0);
    createLoopElement(startVal, fmt(parseTime(startVal) + 10));
  });

  playBtn.addEventListener('click', () => {
    if (isVideoMode && !playerReady) return;
    if (isAudioMode && !audioElement.src) return;
    if (isMidiMode && !(midi && midi.ready)) return;
    if (!playActive) {
      stopLoop();
      if (isVideoMode) {
        player.seekTo(0, true);
        player.playVideo();
      } else if (isAudioMode) {
        audioElement.currentTime = 0;
        audioElement.play();
      } else {
        midi.unlock();
        midi.unloop()
          .then(() => { midi.seek(0); return runCountIn(); })
          .then((go) => { if (go && playActive) midi.play(); })
          .catch((err) => console.error('play failed to start:', err));
      }
      playBtn.textContent = 'stop';
      playActive = true;
    } else {
      if (isVideoMode) {
        player.pauseVideo();
      } else if (isAudioMode) {
        audioElement.pause();
      } else {
        midi.pause();
        endCountIn();
      }
      playBtn.textContent = 'play piece';
      playActive = false;
    }
  });

  speedInput.addEventListener('input', () => {
    const r = parseFloat(speedInput.value);
    if (isVideoMode && playerReady) {
      player.setPlaybackRate(r);
    } else if (isAudioMode && audioElement.src) {
      audioElement.playbackRate = r;
    } else if (isMidiMode && midi) {
      midi.setRate(r);
    }
    speedDisplay.textContent = r.toFixed(2) + 'x';
  });

  // --- MIDI mode: movements, voices, the player ------------------------------

  function midiMovement() {
    return (midiSong && midiSong.movements || [])[movementIdx] || null;
  }

  function buildLoops(list) {
    loopsContainer.innerHTML = '';
    loops = [];
    (list || []).forEach((loop) => {
      const start = Array.isArray(loop) ? loop[0] : loop.start;
      const end = Array.isArray(loop) ? loop[1] : loop.end;
      const label = Array.isArray(loop) ? null : loop.label;
      const scoreSrc = Array.isArray(loop) ? null : loop.score;
      createLoopElement(String(start), String(end), label, scoreSrc);
    });
  }

  function setMidiStatus(text) {
    const el = document.getElementById('midi-status');
    if (el) el.textContent = text || '';
  }

  // Bring a movement into the player and lay out its loops. A movement with
  // no file yet is listed, like the measure-practice pages list every
  // movement of a work, and says so.
  function selectMovement(index) {
    stopLoop();
    playActive = false;
    playBtn.textContent = 'play piece';
    movementIdx = Math.max(0, Math.min(index, (midiSong.movements || []).length - 1));
    const m = midiMovement();
    const state = document.getElementById('midi-state');
    const select = document.getElementById('midi-movement');
    if (select) select.value = movementIdx;
    buildLoops(m ? m.loops : []);
    addLoopBtn.disabled = !(m && m.file);
    playBtn.disabled = !(m && m.file);
    if (!m || !m.file) {
      if (state) state.textContent = 'not transcribed yet, so there is nothing to play here';
      updateTimeDisplay();
      return;
    }
    if (state) state.textContent = '';
    if (!midi) return;
    midi.load(m.file).then(() => {
      if (midiMovement() !== m) return;
      const map = midi.map;
      let text = `${map.meter}, ${map.tempoText || `♩ = ${map.bpm}`}, mm ${midi.firstMeasure()}–${midi.lastMeasure()}`;
      // A partial build: the voices whose tracks aren't in the file yet.
      const missing = (midiSong.voices || []).filter((v) => (v.tracks || []).every((t) => (map.missing || []).includes(t)));
      if (missing.length) text += ` — ${missing.map((v) => v.label || v.id).join(' and ')} not transcribed yet`;
      if (state) state.textContent = text;
      updateTimeDisplay();
    }).catch((err) => {
      console.error('movement failed to load:', err);
      setMidiStatus(`couldn't load ${m.file}`);
    });
  }

  function setupMidi(song) {
    isMidiMode = true;
    midiSong = song.midi;
    videoWrapper.style.display = 'none';
    audioWrapper.classList.remove('active');
    midiPanel.classList.add('active');
    // Any speed the synth can do, not just the steps a video player offers.
    speedInput.step = '0.05';

    const select = document.getElementById('midi-movement');
    (midiSong.movements || []).forEach((m, i) => {
      const option = document.createElement('option');
      option.value = i;
      option.textContent = m.file ? m.name : `${m.name} — not transcribed yet`;
      select.appendChild(option);
    });
    select.addEventListener('change', () => selectMovement(Number(select.value)));

    const voicesRow = document.getElementById('midi-voices');
    (midiSong.voices || []).forEach((v, i) => {
      const label = document.createElement('label');
      label.className = `switch voice-${i + 1} ${v.id}`;
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = true;
      input.addEventListener('change', () => { if (midi) midi.setVoice(v.id, input.checked); });
      const track = document.createElement('span');
      track.className = 'track';
      track.innerHTML = '<span class="thumb"></span>';
      label.appendChild(input);
      label.appendChild(track);
      label.appendChild(document.createTextNode(v.label || v.id));
      voicesRow.appendChild(label);
    });

    const countIn = document.getElementById('midi-count-in');
    if (countIn) countIn.addEventListener('change', () => { countInOn = countIn.checked; });

    // Start on the first movement that has music.
    const first = (midiSong.movements || []).findIndex((m) => m.file);
    movementIdx = Math.max(0, first);

    if (!window.MidiPlayer) {
      setMidiStatus('the MIDI player did not load — reload the page');
      selectMovement(movementIdx);
      return;
    }
    MidiPlayer.create({
      soundfont: midiSong.soundfont,
      voices: midiSong.voices || [],
      onStatus: setMidiStatus,
    }).then((p) => {
      midi = p;
      midi.setRate(parseFloat(speedInput.value) || 1);
      midi.onEnded(() => {
        playActive = false;
        playBtn.textContent = 'play piece';
      });
      selectMovement(movementIdx);
    }).catch((err) => {
      console.error('MIDI player failed to start:', err);
      setMidiStatus('the MIDI player could not start: ' + (err && err.message ? err.message : err));
      selectMovement(movementIdx);
    });
  }

  // Load song data and initialize
  fetch('songs.json')
    .then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(data => {
      const song = (data.songs || {})[slug];
      if (!song) {
        document.getElementById('song-title').textContent = 'song not found';
        return;
      }

      document.title = song.title;
      document.getElementById('song-title').textContent = song.title;

      // Determine mode
      if (song.videoId) {
        isVideoMode = true;
        audioWrapper.classList.remove('active');
        videoWrapper.style.display = 'block';
      } else if (song.audio) {
        isAudioMode = true;
        videoWrapper.style.display = 'none';
        audioWrapper.classList.add('active');
        audioElement.src = song.audio;
        audioElement.preservesPitch = true;
        audioElement.mozPreservesPitch = true;
        audioElement.webkitPreservesPitch = true;
      } else if (song.midi) {
        setupMidi(song);
      }

      // Speed slider min
      if (song.speedMin) {
        speedInput.min = song.speedMin;
      }

      fineTune = !!song.fineTune;

      if (song.scales) {
        setupScales(song.scales);
      }

      const droneMidi = song.drone != null ? pitchToMidi(song.drone) : null;
      if (droneMidi !== null) {
        drone.setRoot(droneMidi);
        droneLabel = String(song.drone);
        droneBtn.textContent = droneLabel;
        dronePanel.classList.add('active');
      }

      // Build loop elements from JSON. A MIDI song's loops belong to its
      // movements and were laid out when the movement was picked.
      if (!isMidiMode) buildLoops(song.loops);

      // Show the first loop's score by default
      const firstScore = loops.find(l => l.scoreSrc);
      if (firstScore) showScore(firstScore.scoreSrc);

      // Synced metronome, when the song carries a beat grid. Guarded so a
      // stale cached beat.js (or none) costs the panel, not the page.
      if (song.beat && window.Beat && typeof Beat.setup === 'function') {
        try {
          Beat.setup({
            root: document.getElementById('beat-panel'),
            slug, song,
            getTime: currentTime,
            getRate: currentRate,
            isPlaying,
          });
        } catch (e) {
          console.error('beat panel failed to start:', e);
        }
      }

      // Keep the readout live. Polling covers both engines: the YouTube API
      // has no time event at all, and audio "timeupdate" only fires ~4x/sec.
      setInterval(updateTimeDisplay, 100);

      // Initialize YouTube player if video mode
      if (isVideoMode) {
        window.onYouTubeIframeAPIReady = function () {
          player = new YT.Player('player', {
            width: '100%',
            height: '100%',
            videoId: song.videoId,
            playerVars: {
              origin: window.location.origin,
              rel: 0
            },
            events: {
              onReady: () => {
                playerReady = true;
              },
              onStateChange: (event) => {
                clearInterval(loopTimer);
                if (event.data === YT.PlayerState.PLAYING && loopActive) {
                  loopTimer = setInterval(checkLoop, 200);
                } else if (event.data === YT.PlayerState.ENDED) {
                  playActive = false;
                  playBtn.textContent = 'play piece';
                }
              },
              onError: () => {
                playerReady = false;
                stopLoop();
                playActive = false;
                playBtn.textContent = 'play piece';
              }
            }
          });
        };

        let loopTimer = null;

        // If the API already loaded before our callback was set
        if (window.YT && window.YT.Player) {
          window.onYouTubeIframeAPIReady();
        }
      } else if (isAudioMode) {
        // Audio mode: use timeupdate event for loop checking
        audioElement.addEventListener('timeupdate', checkLoop);
        audioElement.addEventListener('ended', () => {
          playActive = false;
          playBtn.textContent = 'play piece';
        });
      }

      // Footer
      if (song.footer) {
        const p = document.createElement('p');
        p.className = 'footer-note';
        p.innerHTML = song.footer;
        document.getElementById('footer-area').appendChild(p);
      }

      // Lyrics
      if (song.lyrics) {
        const pre = document.createElement('pre');
        pre.className = 'lyrics';
        pre.textContent = song.lyrics;
        document.getElementById('footer-area').appendChild(pre);
      }
    })
    .catch(err => {
      console.error('Failed to load songs.json:', err);
      document.getElementById('song-title').textContent = 'failed to load';
    });
}
