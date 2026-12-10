#!/usr/bin/env python3
"""Read the notes of one part out of a Finale PDF (Maestro font), as the
Matmati parts on IMSLP are, and print a LilyPond block for tools/scores/rv531.ly.

No OCR: the PDF is vector. Noteheads, clefs, accidentals, rests, flags, dots
and trill signs are Maestro glyphs with positions; stems, beams, staff lines,
ledger lines and bar lines are hairline strokes that are merged back into
bars. A notehead's pitch is its glyph baseline against the staff lines under
the clef in force; its duration is the number of beams or flags on its stem.

    python3 tools/midi/read_finale_pdf.py PART.pdf BLOCK PAGES TIME [LABEL]

    PART.pdf   the downloaded part
    BLOCK      the LilyPond variable to emit, e.g. iAllegroSoloTwo
    PAGES      the pages of the movement, e.g. 1-3 or 4
    TIME       the meter, 4/4 or 3/4
    LABEL      a comment for the block's first line (the source and licence)

What it checks, and says so on stderr: every bar adds up to the meter, the
measure numbers the part prints at each system agree with the count (the
multi-measure rests included), and every accidental found a note. Ties are
taken from slurs that join two consecutive notes of one pitch; a second voice
at the same x is folded into a chord; a note in parentheses is left out;
triplets come from the printed 3s. Dynamics, slurs and articulations are
dropped; trills are kept as \trill (notation only). Anything it was unsure of
is a DIAG line on stderr: read them before trusting the block.

Needs pdfminer.six (pip install pdfminer.six). Written for the Matmati parts
(Finale 2007 via PDFCreator/Ghostscript); another engraver's PDF will need
its glyph table and offsets checked first.
"""
import sys, json, math, collections
from fractions import Fraction as Fr
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTCurve, LTLine, LTFigure


def extract(path, pageno):
    lines, chars, curves = [], [], []
    def walk(objs):
        for o in objs:
            if isinstance(o, LTLine):
                (x0,y0),(x1,y1) = o.pts
                if x1 < x0 or (x1 == x0 and y1 < y0): x0,y0,x1,y1 = x1,y1,x0,y0
                lines.append((x0,y0,x1,y1))
            elif isinstance(o, LTCurve):
                curves.append([(round(x,2),round(y,2)) for x,y in o.pts])
            elif isinstance(o, LTChar):
                chars.append(dict(c=o.get_text(), font=o.fontname.split('+')[-1], x0=round(o.x0,2), y0=round(o.y0,2),
                                  x1=round(o.x1,2), y1=round(o.y1,2), size=round(o.size,1)))
            elif hasattr(o, '_objs'):
                walk(o)
    for page in extract_pages(path, page_numbers=[pageno-1], laparams=None):
        walk(page)
    # merge hairlines into bars
    vert = [l for l in lines if abs(l[2]-l[0]) < 0.05]
    other = [l for l in lines if abs(l[2]-l[0]) >= 0.05]
    bars = []
    groups = collections.defaultdict(list)
    for x0,y0,x1,y1 in vert:
        groups[(round(y0,1), round(y1,1))].append(x0)
    for (y0,y1), xs in groups.items():
        xs.sort(); run = [xs[0]]
        for x in xs[1:]:
            if x - run[-1] <= 0.13: run.append(x)
            else:
                bars.append(dict(kind='V', x0=run[0], x1=run[-1], y0=y0, y1=y1, w=round(run[-1]-run[0]+0.12,2)))
                run = [x]
        bars.append(dict(kind='V', x0=run[0], x1=run[-1], y0=y0, y1=y1, w=round(run[-1]-run[0]+0.12,2)))
    groups = collections.defaultdict(list)
    for x0,y0,x1,y1 in other:
        groups[(round(x0,1), round(x1,1), round(y1-y0,1))].append(y0)
    for (x0,x1,dy), ys in groups.items():
        ys.sort(); run = [ys[0]]
        def flush(run):
            bars.append(dict(kind='H' if abs(dy) < 0.05 else 'D', x0=x0, x1=x1, y0=run[0], y1=run[0]+dy,
                             ytop0=run[-1], ytop1=run[-1]+dy, w=round(run[-1]-run[0]+0.12,2)))
        for y in ys[1:]:
            if y - run[-1] <= 0.13: run.append(y)
            else: flush(run); run = [y]
        flush(run)
    return dict(chars=chars, bars=bars, curves=curves)



STEP_NAMES = 'CDEFGAB'
# clef: diatonic step index (C0 = 0) of the bottom staff line
CLEF_BOTTOM = {'?': 2*7+4,   # bass: bottom line G2 -> octave 2 * 7 + G(4)
               'B': 3*7+1,   # tenor: bottom line D3
               '&': 4*7+2}   # treble: bottom line E4
BASE_OFF = {16.4: 9.6, 12.4: 9.6*12.4/16.4, 15.0: 9.6*15/16.4, 9.8: 9.6*9.8/16.4}
REST = {'∑': Fr(4), 'Ó': Fr(2), 'Œ': Fr(1), '‰': Fr(1,2), '≈': Fr(1,4)}

def load(base, page):
    return extract(base, page)

def staves(d):
    ls = sorted([b for b in d['bars'] if b['kind']=='H' and b['w'] < 1 and b['x1']-b['x0'] > 300], key=lambda b: b['y0'])
    out = []
    i = 0
    while i + 4 < len(ls):
        ys = [l['y0'] + l['w']/2 - 0.06 for l in ls[i:i+5]]
        gaps = [ys[k+1]-ys[k] for k in range(4)]
        if all(3.5 < g < 4.7 for g in gaps):
            out.append(dict(ys=ys, bottom=ys[0], top=ys[4], half=(ys[4]-ys[0])/8, x0=ls[i]['x0'], x1=ls[i]['x1']))
            i += 5
        else:
            i += 1
    return sorted(out, key=lambda s: -s['bottom'])  # top of page first

def baseline(c):
    return c['y0'] + BASE_OFF.get(c['size'], 9.5*c['size']/16.4)

def decode_page(d, pageno, diag):
    sts = staves(d)
    results = []
    for si, st in enumerate(sts):
        lo, hi = st['bottom'] - 40, st['top'] + 40
        centers = [(x['bottom']+x['top'])/2 for x in sts]
        mid = (st['bottom']+st['top'])/2
        def on_staff_y(y):
            return lo < y < hi and min(centers, key=lambda c: abs(c-y)) == mid
        chars = [c for c in d['chars'] if on_staff_y(baseline(c))]
        bars = [b for b in d['bars'] if on_staff_y((b['y0']+b['y1'])/2) or (b['kind']=='V' and b['y0'] < st['top'] and b['y1'] > st['bottom'])]
        # barlines
        heads = [c for c in chars if c['font']=='Maestro' and c['c'] in ('œ','˙')]
        def touches_head(b):
            return any(h['x0']-1.0 <= b['x0'] <= h['x1']+1.0 for h in heads)
        barlines = sorted(set(round(b['x0'],1) for b in bars if b['kind']=='V' and abs(b['y0']-st['bottom']) < 0.6 and abs(b['y1']-st['top']) < 0.6 and not touches_head(b)))
        # merge double barlines
        merged = []
        for x in barlines:
            if merged and x - merged[-1] < 4: continue
            merged.append(x)
        barlines = [st['x0']] + merged
        stems = [b for b in bars if b['kind']=='V' and b['w'] < 1 and round(b['x0'],1) not in [round(x,1) for x in barlines]]
        beams = [b for b in bars if b['kind'] in 'HD' and b['w'] > 1.5]
        ledgers = [b for b in bars if b['kind']=='H' and b['w'] < 1 and b['x1']-b['x0'] < 12]
        def step_of(c):
            s = (baseline(c) - st['bottom']) / st['half']
            return s
        clefs = sorted([c for c in chars if c['font']=='Maestro' and c['c'] in '?B&'], key=lambda c: c['x0'])
        # key signature: flats within 14pt after a 16.4 clef
        timesig = [c for c in chars if c['font']=='Maestro' and c['c'] in 'c34' and c['size']==16.4 and c['x0'] < st['x0']+60]
        notes = []
        for c in chars:
            if c['font']!='Maestro': continue
            if c['c'] in ('œ','˙') and c['size']==16.4:
                s = step_of(c); si_ = round(s)
                if abs(s-si_) > 0.25: diag.append(f'p{pageno} staff{si} unsnapped notehead x={c["x0"]} step={s:.2f}')
                cx = (c['x0']+c['x1'])/2; cy = baseline(c)
                stem = [b for b in stems if c['x0']-0.8 <= b['x0'] <= c['x1']+0.8 and b['y0']-2.5 <= cy <= b['y1']+2.5]
                notes.append(dict(kind='note', x=c['x0'], cx=cx, step=si_, head=c['c'], stem=stem[0] if stem else None, y=cy))
            elif c['c'] in REST and c['size']==16.4:
                notes.append(dict(kind='rest', x=c['x0'], cx=(c['x0']+c['x1'])/2, dur=REST[c['c']], y=baseline(c)))
            elif c['c']=='œ' and c['size']==9.8:
                notes.append(dict(kind='grace', x=c['x0'], cx=(c['x0']+c['x1'])/2, step=round(step_of(c)), y=baseline(c)))
        parens = [c for c in chars if c['font']=='Maestro' and c['c']=='(' and c['size']==16.4]
        for pc in parens:
            for n in notes:
                if n['kind']=='note' and 0 <= n['x'] - pc['x0'] < 4 and abs(n['y'] - (pc['y0']+9.6)) < 3:
                    n['paren'] = True
                    diag.append(f'p{pageno} staff{si} parenthesised note at x={n["x"]} step {n["step"]}: left out')
        notes = [n for n in notes if not n.get('paren')]
        accs = [c for c in chars if c['font']=='Maestro' and c['c'] in '#bn' and c['size']==16.4]
        dots = [c for c in chars if c['font']=='Maestro' and c['c']=='.' and c['size']==16.4]
        flags = [c for c in chars if c['font']=='Maestro' and c['c'] in 'jJrR' and c['size']==16.4]
        mrnums = [c for c in chars if c['font']=='Maestro' and c['c'] in '0123456789' and c['size']==16.4 and c not in timesig]
        tuplets = [c for c in chars if c['font']=='Times-BoldItalic' and c['c']=='3']
        mnums = [c for c in chars if c['font']=='Times-Italic' and c['size']==6.8]
        trills = [c for c in chars if c['font']=='Maestro' and c['c']=='Ÿ']
        # durations
        for n in notes:
            if n['kind']!='note': continue
            if n['head']=='˙': base = Fr(2)
            elif n['stem'] is None:
                base = Fr(4); diag.append(f'p{pageno} staff{si} note without stem x={n["x"]}')
            else:
                sx = n['stem']['x0']
                nb = sum(1 for b in beams if b['x0']-0.4 <= sx <= b['x1']+0.4)
                fl = [f for f in flags if abs(f['x0'] - sx) < 1.5]
                if fl:
                    nb = max(nb, 2 if fl[0]['c'] in 'rR' else 1)
                base = Fr(1, 2**nb)
            n['dur'] = base
            n['dots'] = 0
            for dt in dots:
                inside_other = any(h['x0'] - 0.3 <= dt['x0'] <= h['x1'] + 0.3 for h in heads if h['x0'] != n['x'])
                if n['x'] + 5.8 <= dt['x0'] < n['x'] + 11 and -0.3 < step_of(dt) - n['step'] < 1.6 and not inside_other:
                    n['dur'] = n['dur'] * Fr(3,2); n['dots'] = 1
        for n in notes:
            if n['kind']=='rest':
                for dt in dots:
                    if n['cx'] + 2 < dt['x0'] < n['cx'] + 9 and abs(dt['y0'] - n['y'] + 6) < 8:
                        n['dur'] = n['dur'] * Fr(3,2)
        # accidentals: nearest note to the right at the same step within 8pt
        for a in accs:
            s = round(step_of(a))
            cands = [n for n in notes if n['kind'] in ('note','grace') and n['step']==s and 0 < n['x'] - a['x1'] < 6]
            if a['x0'] < st['x0'] + 45 and not cands:  # key signature flat
                continue
            if not cands:
                cands = [n for n in notes if n['kind'] in ('note','grace') and abs(n['step']-s) <= 1 and 0 < n['x'] - a['x1'] < 6]
                diag.append(f'p{pageno} staff{si} accidental {a["c"]} x={a["x0"]} step {s} loose match -> {[n["step"] for n in cands]}')
            if cands:
                cands[0]['acc'] = a['c']
            else:
                diag.append(f'p{pageno} staff{si} accidental {a["c"]} x={a["x0"]} unattached')
        # chords: merge notes sharing a stem
        notes.sort(key=lambda n: n['cx'])
        merged = []
        for n in notes:
            if n['kind']=='note' and n['stem'] is not None and merged and merged[-1]['kind']=='note' and merged[-1]['stem'] is n['stem']:
                merged[-1].setdefault('chord', [merged[-1]['step']]).append(n['step'])
                merged[-1].setdefault('chord_acc', {})
                if 'acc' in n: merged[-1]['chord_acc'][n['step']] = n['acc']
                continue
            if n['kind']=='note' and merged and merged[-1]['kind']=='note' and abs(merged[-1]['x'] - n['x']) < 0.6:
                m0 = merged[-1]
                m0.setdefault('chord', [m0['step']]).append(n['step'])
                m0.setdefault('chord_acc', {})
                if 'acc' in n: m0['chord_acc'][n['step']] = n['acc']
                if n['dur'] != m0['dur']:
                    diag.append(f'p{pageno} staff{si} two voices at x={n["x"]} durations {m0["dur"]} and {n["dur"]}: kept the shorter')
                    m0['dur'] = min(m0['dur'], n['dur'])
                continue
            merged.append(n)
        notes = merged
        # measures
        xs = barlines
        measures = []
        for k in range(len(xs)-1):
            x0, x1 = xs[k], xs[k+1]
            ev = [n for n in notes if x0 < n['cx'] < x1]
            if k == 0:
                lead = [c['x1'] for c in chars if c['font']=='Maestro' and ((c['c'] in '?B&' and c['size']==16.4) or (c['c']=='b' and c['x0'] < x0 + 22) or (c['c'] in 'c34' and c['size']==16.4)) and c['x0'] < x0 + 60]
                ev = [n for n in ev if n['cx'] > max(lead or [x0]) + 1]
            mr = [b for b in beams if x0 < b['x0'] and b['x1'] < x1 and st['bottom'] < b['y0'] < st['top'] and b['kind']=='H']
            num = [c for c in mrnums if x0 < c['x0'] < x1]
            tup = [c for c in tuplets if x0 < c['x0'] < x1]
            tr = [c for c in trills if x0 < c['x0'] < x1]
            for t in tr:
                near = [n for n in ev if n['kind']=='note' and n['x'] - 3 < t['x0'] < n['x'] + 9]
                if near: near[0]['trill'] = True
            evn = [n for n in ev if n['kind'] != 'grace']
            for t in tup:
                tx = (t['x0'] + t['x1']) / 2
                best = None
                for i in range(len(evn) - 2):
                    c = (evn[i]['cx'] + evn[i+2]['cx']) / 2
                    if best is None or abs(c - tx) < best[0]: best = (abs(c - tx), i)
                if best:
                    for j in range(3): evn[best[1] + j]['tuplet'] = (j == 0 and 'start') or (j == 2 and 'end') or 'mid'
            measures.append(dict(x0=x0, x1=x1, events=ev, multirest=int(num[0]['c']) if (mr and num) else 0, tuplets=len(tup), trills=len(tr)))
        results.append(dict(staff=si, clefs=[(c['c'], c['x0'], c['size']) for c in clefs], measures=measures, mnums=[(c['c'], c['x0']) for c in mnums],
                            timesig=''.join(c['c'] for c in sorted(timesig, key=lambda c:-c['y0'])), bottom=st['bottom'], half=st['half'],
                            curves=[cv for cv in d['curves'] if on_staff_y(cv[0][1])]))
    return results

def pitch_name(step_abs, acc):
    # step_abs: diatonic index from C0
    octv, s = divmod(step_abs, 7)
    name = STEP_NAMES[s].lower()
    suffix = {'#': 'is', 'b': 'es', 'n': '', None: ''}[acc]
    if name == 'e' and acc == 'b': suffix = 'es'
    if name == 'a' and acc == 'b': suffix = 'es'
    ly = name + suffix
    o = octv - 3
    ly += ("'" * o) if o > 0 else ("," * (-o))
    return ly

def to_ly(measures_all, whole_rest='R1'):
    """measures_all: list of dicts with 'events' (resolved: pitches as ly names, dur Fraction) -> lines."""
    out = []
    for m in measures_all:
        toks = []
        for e in m['events']:
            d = e['dur']
            if d == Fr(3,2): ds = '4.'
            elif d == Fr(3): ds = '2.'
            elif d == Fr(3,4): ds = '8.'
            elif d == Fr(3,8): ds = '16.'
            elif d == Fr(6): ds = '1.'
            elif d.numerator == 1: ds = str(4 * d.denominator)
            elif d == Fr(2): ds = '2'
            elif d == Fr(4): ds = '1'
            else: ds = '?' + str(d)
            if e['kind']=='rest':
                tok = (whole_rest if e.get('whole') else 'r' + ds)
            elif e['kind']=='grace':
                tok = e['ly'] + '16'
                if toks and toks[-1].endswith('}') and toks[-1].startswith('\\grace'):
                    toks[-1] = toks[-1][:-1].rstrip() + ' ' + tok + ' }'
                else:
                    toks.append('\\grace { ' + tok + ' }')
                continue
            else:
                tok = e['ly'] + ds + ('~' if e.get('tie') else '') + ('\\trill' if e.get('trill') else '')
            if e.get('tuplet') == 'start': tok = '\\tuplet 3/2 { ' + tok
            if e.get('tuplet') == 'end': tok = tok + ' }'
            toks.append(tok)
        out.append(' '.join(toks))
    return out



def resolve(base, pages, beats, key_flats=('B',)):
    diag = []
    staves = []
    for p in pages:
        for r in decode_page(load(base, p), p, diag):
            r['page'] = p; staves.append(r)
    measures = []
    n = 1
    for r in staves:
        clefs = r['clefs']
        printed = ''.join(c for c, x in sorted(r['mnums'], key=lambda t: t[1]))
        if printed and int(printed) != n:
            diag.append(f'measure number mismatch: printed {printed} at p{r["page"]} staff {r["staff"]}, counted {n}')
        for m in r['measures']:
            if m['multirest']:
                for k in range(m['multirest']):
                    measures.append(dict(n=n, events=[dict(kind='rest', dur=Fr(beats), whole=True)], page=r['page'], note='multirest'))
                    n += 1
                continue
            acc_state = {}
            evs = []
            for e in m['events']:
                if e['kind'] == 'rest':
                    if e['dur'] == 4 and len(m['events']) == 1:
                        evs.append(dict(kind='rest', dur=Fr(beats), whole=True))
                    else:
                        evs.append(dict(kind='rest', dur=e['dur']))
                    continue
                clef = [c for c in clefs if c[1] < e['x'] + 1]
                clef = clef[-1][0] if clef else '?'
                step_abs = CLEF_BOTTOM[clef] + e['step']
                letter = STEP_NAMES[step_abs % 7]
                if 'acc' in e:
                    acc_state[step_abs] = e['acc']
                acc = acc_state.get(step_abs)
                if acc is None and letter in key_flats: acc = 'b'
                if acc == 'n': acc = None
                ly = pitch_name(step_abs, acc)
                if e.get('chord'):
                    names = []
                    for stp in e['chord']:
                        sa = CLEF_BOTTOM[clef] + stp
                        a2 = e['chord_acc'].get(stp) or e.get('acc') if stp == e['step'] else e['chord_acc'].get(stp)
                        if a2: acc_state[sa] = a2
                        a2 = acc_state.get(sa)
                        if a2 is None and STEP_NAMES[sa % 7] in key_flats: a2 = 'b'
                        if a2 == 'n': a2 = None
                        names.append(pitch_name(sa, a2))
                    ly = '<' + ' '.join(names) + '>'
                evs.append(dict(kind=e['kind'], dur=e.get('dur', Fr(0)), ly=ly, x=e['x'], step_abs=step_abs, trill=e.get('trill'), tuplet=e.get('tuplet')))
            total = sum(ev['dur'] * (Fr(2,3) if ev.get('tuplet') else 1) for ev in evs if ev['kind'] != 'grace')
            note = ''
            if total != beats:
                note = f'SUM {total} != {beats}'
                diag.append(f'm{n} p{r["page"]} x={m["x0"]:.0f}-{m["x1"]:.0f}: {note}')
            if m['tuplets']: note += f' tuplets:{m["tuplets"]}'; diag.append(f'm{n}: tuplets {m["tuplets"]}')
            if m['trills']: note += f' trills:{m["trills"]}'
            measures.append(dict(n=n, events=evs, page=r['page'], note=note, x0=m['x0'], x1=m['x1'], staff=r['staff']))
            n += 1
        # ties: curves whose endpoints are near two consecutive same-pitch notes
        for cv in r['curves']:
            (ax, ay), (bx, by) = cv[0], cv[1]
            if ax > bx: ax, ay, bx, by = bx, by, ax, ay
            ms = [mm for mm in measures if mm['page'] == r['page'] and mm.get('staff') == r['staff']]
            notes = [ev for mm in ms for ev in mm['events'] if ev['kind'] == 'note']
            left = [ev for ev in notes if abs(ev['x'] + 2 - ax) < 7]
            right = [ev for ev in notes if abs(ev['x'] + 2 - bx) < 7]
            if left and right and left[0]['ly'] == right[0]['ly']:
                idx = notes.index(left[0])
                if idx + 1 < len(notes) and notes[idx+1] is right[0]:
                    left[0]['tie'] = True
                    diag.append(f'tie {left[0]["ly"]} at x={ax:.0f} p{r["page"]}')
    return measures, diag, staves


def main(argv):
    if len(argv) < 4:
        sys.exit(__doc__)
    pdf, block, pages, time = argv[:4]
    label = argv[4] if len(argv) > 4 else ''
    a, _, b = pages.partition('-')
    pages = list(range(int(a), int(b or a) + 1))
    num, den = map(int, time.split('/'))
    if den != 4:
        sys.exit('only /4 meters')
    whole = {4: 'R1', 3: 'R2.', 2: 'R2'}[num]
    measures, diag, staves = resolve(pdf, pages, num)
    lines = to_ly(measures, whole)
    out = [f"{block} = \\absolute {{"]
    if label:
        out.append(f"  % {label}")
    out += ["  \\key g \\dorian  % one flat, as the part prints it", f"  \\time {time}"]
    for m, l in zip(measures, lines):
        note = m['note']
        out.append(f"  {l} | % {m['n']}" + (f"  {note}" if note and 'SUM' in note else ''))
    out.append('}')
    print('\n'.join(out))
    print(f'% {len(measures)} measures', file=sys.stderr)
    for d in diag:
        print('% DIAG', d, file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1:])
