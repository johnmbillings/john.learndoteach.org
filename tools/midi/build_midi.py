#!/usr/bin/env python3
"""Build the MIDI files the Vivaldi practice page plays, from the LilyPond
source in tools/scores/rv531.ly.

One movement, one MIDI file: for each movement in MOVEMENTS the script gathers
the six parts' blocks out of the source, writes a throwaway .ly that stacks
them as six staves (one MIDI channel each, named and panned), runs LilyPond
for the MIDI, then names the tracks the way the page expects and writes a
measure map beside the file:

    midi/rv531/i-allegro.mid     the standard MIDI file (type 1, six tracks)
    midi/rv531/i-allegro.json    { ppq, bpm, measures: [{ n, tick, time, beats }], end, tracks, missing? }

The map is what turns a measure number into a position: the page loops and
seeks by bar, and the readout counts bars, so the boundaries are written down
once here rather than worked out twice. A pickup bar (\\partial) is measure 0.

It also renders each movement's full score to PDF (tools/midi/out/, not
committed) so the encoding can be read back against the IMSLP edition.

Checks, and the build fails on any of them:
  * every part of a movement has the same number of measures (a line ending
    in `|` is a measure — the same one-measure-per-line rule as the other
    sources here);
  * LilyPond reports no failed bar check (a bar that doesn't add up to the
    meter) and no warning at all, in fact — a missing accidental or an octave
    check that fails is a warning too;
  * no track sounds a note past the end of the last measure.

Requires: lilypond on PATH, and the mido package (pip install mido).

Run from the repo root:
    python3 tools/midi/build_midi.py              # every movement with all six parts
    python3 tools/midi/build_midi.py i-allegro    # one movement
    python3 tools/midi/build_midi.py --partial i-allegro
                                                  # with the parts that exist so far;
                                                  # the map lists the missing ones
"""
import json, re, subprocess, sys, tempfile
from fractions import Fraction
from pathlib import Path

try:
    import mido
except ImportError:
    sys.exit('needs mido: pip install mido')

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
SOURCE = REPO / 'tools' / 'scores' / 'rv531.ly'
OUT_DIR = REPO / 'midi' / 'rv531'
RENDER_DIR = HERE / 'out'

# The six parts, in score order: the LilyPond variable suffix, the track name
# the page's voice toggles look for, the General MIDI program, the clef, and
# where the part sits in the stereo field (−1 left … 1 right). The solo
# cellos are pulled a little apart so the ear can tell them from each other;
# the orchestra sits between and around them.
PARTS = [
    ('SoloOne',  'Solo Cello 1',   'cello',      'bass',   -0.35),
    ('SoloTwo',  'Solo Cello 2',   'cello',      'bass',    0.35),
    ('ViolinI',  'Violin I',       'violin',     'treble', -0.6),
    ('ViolinII', 'Violin II',      'violin',     'treble',  0.6),
    ('Viola',    'Viola',          'viola',      'alto',   -0.15),
    ('Continuo', 'Basso continuo', 'contrabass', 'bass',    0.15),
]

# Movement id (the file name and the id in songs.json), the LilyPond variable
# prefix its parts share (iAllegroSoloOne, iAllegroViolinI, …) and the tempo
# the file is written at, which the page's speed slider scales. The parts
# print no tempo beyond Matmati's "Allegro (moderato) ♩ = (84–96)" for I and
# "Largo ♪ = 60" for II; III has none, and ♩ = 112 is a practice speed for a
# 3/4 Allegro, not an edition's.
MOVEMENTS = [
    ('i-allegro',   'iAllegro',   '\\tempo 4 = 88'),
    ('ii-largo',    'iiLargo',    '\\tempo 8 = 60'),
    ('iii-allegro', 'iiiAllegro', '\\tempo 4 = 112'),
]


def block(source, name):
    """A `name = \\absolute { … }` block as (setup lines, measure lines), or
    None if the source has no such block yet."""
    m = re.search(r'(?m)^' + re.escape(name) + r'\s*=\s*\\absolute\s*\{(.*?)^\}', source, re.DOTALL)
    if not m:
        return None
    lines = []
    for raw in m.group(1).splitlines():
        line = raw.split('%')[0].strip()
        if line:
            lines.append(line)
    return ([l for l in lines if not l.endswith('|')], [l for l in lines if l.endswith('|')])


def meter_of(setup):
    for line in setup:
        m = re.search(r'\\time\s+(\d+)/(\d+)', line)
        if m:
            return int(m.group(1)), int(m.group(2))
    sys.exit('no \\time in the setup lines')


def partial_of(setup):
    """Length of a pickup bar as a fraction of a whole note, or 0."""
    for line in setup:
        m = re.search(r'\\partial\s+(\d+)(\.*)(?:\*(\d+))?', line)
        if m:
            length = Fraction(1, int(m.group(1)))
            for _ in m.group(2):
                length = length * Fraction(3, 2)
            if m.group(3):
                length *= int(m.group(3))
            return length
    return Fraction(0)


def staff(part, setup, measures, tempo=''):
    suffix, name, instrument, clef, pan = part
    body = '\n'.join('      ' + l for l in ([tempo] if tempo else []) + setup + measures)
    return f'''    \\new Staff \\with {{
      instrumentName = "{name}"
      midiInstrument = "{instrument}"
      midiPanPosition = #{pan}
    }} \\absolute {{
      \\clef "{clef}"
{body}
    }}'''


def movement_ly(parts, tempo):
    staves = '\n'.join(staff(part, setup, measures, tempo if i == 0 else '')
                       for i, (part, (setup, measures)) in enumerate(parts))
    return f'''\\version "2.24.0"
\\paper {{ print-page-number = ##f }}
\\header {{ tagline = "" }}
\\score {{
  <<
{staves}
  >>
  \\midi {{ }}
  \\layout {{ }}
}}
'''


def run_lilypond(ly_text, tmp, stem):
    ly_path = tmp / f'{stem}.ly'
    ly_path.write_text(ly_text)
    r = subprocess.run(
        ['lilypond', '-dno-point-and-click', '-o', str(tmp / stem), str(ly_path)],
        capture_output=True, text=True)
    noise = [l for l in r.stderr.splitlines()
             if 'warning' in l.lower() or 'error' in l.lower() or 'barcheck' in l.lower()]
    if r.returncode != 0 or noise:
        print(f'lilypond on {stem}:')
        for l in (noise or r.stderr.splitlines()[-20:]):
            print('   ', l)
        return None
    return tmp / f'{stem}.midi', tmp / f'{stem}.pdf'


def measure_map(setup, measures, mid):
    """Where every bar starts, in ticks and seconds, from the meter, the pickup
    and the MIDI's own tempo."""
    num, den = meter_of(setup)
    bar = Fraction(num, den)            # whole notes per bar
    pickup = partial_of(setup)
    ppq = mid.ticks_per_beat
    whole = 4 * ppq                      # ticks per whole note
    tempos = [m.tempo for t in mid.tracks for m in t if m.type == 'set_tempo']
    if len(set(tempos)) != 1:
        sys.exit(f'expected one tempo, found {sorted(set(tempos))}')
    tempo = tempos[0]                    # microseconds per quarter
    seconds_per_tick = tempo / 1e6 / ppq

    out = []
    tick = Fraction(0)
    if pickup:
        out.append({'n': 0, 'tick': 0, 'beats': float(pickup / Fraction(1, den))})
        tick = pickup * whole
    for i in range(len(measures)):
        out.append({'n': i + 1, 'tick': int(tick), 'beats': num})
        tick += bar * whole
    for m in out:
        m['time'] = round(m['tick'] * seconds_per_tick, 6)
    end = {'tick': int(tick), 'time': round(int(tick) * seconds_per_tick, 6)}
    return {
        'ppq': ppq,
        'bpm': round(60e6 / tempo, 3),
        'meter': f'{num}/{den}',
        'beatsPerMeasure': num,
        'measures': out,
        'end': end,
    }


def finish_midi(midi_path, out_path, parts, info, missing):
    """Name the tracks (LilyPond only stamps the instrument), check nothing
    sounds past the end, and record which channel each part took."""
    mid = mido.MidiFile(midi_path)
    # A marker at every bar line, in the conductor track: the page's player
    # loops between two events on the file's timeline, so a bar line that has
    # an event of its own is a bar line a loop can land on exactly, even
    # under a tied note. They also let any MIDI editor show where the bars
    # are, which the page's own measure map (the .json) doesn't do.
    conductor = mid.tracks[0]
    marks = [(m['tick'], f"m {m['n']}") for m in info['measures']] + [(info['end']['tick'], 'end')]
    events = []
    at = 0
    for m in conductor:
        at += m.time
        events.append((at, 0, m))
    for tick, text in marks:
        events.append((tick, -1, mido.MetaMessage('marker', text=text, time=0)))
    end_of_track = [e for e in events if e[2].type == 'end_of_track']
    events = [e for e in events if e[2].type != 'end_of_track']
    events.sort(key=lambda e: (e[0], e[1]))
    last_tick = max(e[0] for e in events)
    events.append((max(last_tick, end_of_track[0][0] if end_of_track else 0), 1,
                   mido.MetaMessage('end_of_track', time=0)))
    conductor.clear()
    at = 0
    for tick, _, m in events:
        m.time = tick - at
        at = tick
        conductor.append(m)
    tracks = []
    music = [t for t in mid.tracks if any(m.type == 'note_on' for m in t)]
    if len(music) != len(parts):
        sys.exit(f'{out_path.name}: {len(music)} tracks with notes, expected {len(parts)}')
    for (part, _), track in zip(parts, music):
        name = part[1]
        track.insert(0, mido.MetaMessage('track_name', name=name, time=0))
        channels = {m.channel for m in track if m.type == 'note_on'}
        if len(channels) != 1:
            sys.exit(f'{out_path.name}: track {name} spans channels {sorted(channels)}')
        at = 0
        last_off = 0
        for m in track:
            at += m.time
            if m.type == 'note_on':
                last_off = max(last_off, at)
        if last_off > info['end']['tick']:
            sys.exit(f'{out_path.name}: {name} sounds past the last bar '
                     f'(tick {last_off} > {info["end"]["tick"]})')
        tracks.append({'name': name, 'channel': channels.pop()})
    info['tracks'] = tracks
    if missing:
        info['missing'] = missing
    out_path.parent.mkdir(parents=True, exist_ok=True)
    mid.save(out_path)


def build(movement_id, prefix, tempo, source, tmp, partial=False):
    parts = []
    counts = {}
    missing = []
    for part in PARTS:
        b = block(source, prefix + part[0])
        if b is None:
            if not partial:
                print(f'{movement_id}: no block {prefix + part[0]} yet — skipped')
                return False
            missing.append(part[1])
            continue
        parts.append((part, b))
        counts[part[1]] = len(b[1])
    if not parts:
        print(f'{movement_id}: no blocks yet — skipped')
        return False
    if missing:
        print(f'{movement_id}: partial build without {", ".join(missing)}')
    if len(set(counts.values())) != 1:
        sys.exit(f'{movement_id}: the parts have different bar counts: {counts}')
    bars = next(iter(counts.values()))

    result = run_lilypond(movement_ly(parts, tempo), tmp, movement_id)
    if not result:
        sys.exit(f'{movement_id}: lilypond failed')
    midi_path, pdf_path = result

    setup, measures = parts[0][1]
    info = measure_map(setup, measures, mido.MidiFile(midi_path))
    unit, bpm = re.match(r'\\tempo\s+(\d+)\s*=\s*(\d+)', tempo).groups()
    info['tempoText'] = f"{ {'2': '𝅗𝅥', '4': '♩', '8': '♪'}[unit] } = {bpm}".replace(' = ', ' = ')
    out_mid = OUT_DIR / f'{movement_id}.mid'
    finish_midi(midi_path, out_mid, parts, info, missing)
    (OUT_DIR / f'{movement_id}.json').write_text(json.dumps(info, indent=1) + '\n')

    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    (RENDER_DIR / f'{movement_id}.pdf').write_bytes(pdf_path.read_bytes())
    print(f'{movement_id}: {bars} bars, {info["meter"]}, ♩ = {info["bpm"]:g}, '
          f'{info["end"]["time"]:.1f} s -> {out_mid.relative_to(REPO)} '
          f'(+ .json, {RENDER_DIR.name}/{movement_id}.pdf)')
    return True


def main(argv):
    if not SOURCE.exists():
        sys.exit(f'no source at {SOURCE}')
    source = SOURCE.read_text()
    partial = '--partial' in argv
    argv = [a for a in argv if a != '--partial']
    wanted = set(argv) or {m for m, _, _ in MOVEMENTS}
    unknown = wanted - {m for m, _, _ in MOVEMENTS}
    if unknown:
        sys.exit(f'unknown movement(s): {sorted(unknown)}')
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        built = [build(m, p, t, source, tmp, partial) for m, p, t in MOVEMENTS if m in wanted]
    if not any(built):
        sys.exit('nothing built')


if __name__ == '__main__':
    main(sys.argv[1:])
