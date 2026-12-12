#!/usr/bin/env python3
"""Record the narration for bramble.html with Piper (offline neural TTS).

Reads every <h2> and <p> inside <article id="story"> of bramble.html, in document
order (the same order the page's JavaScript uses), speaks each one, and writes:

  audio/bramble/scene-NN.mp3      one file per chapter
  audio/bramble/narration.json    per-unit start times and durations, so the page
                                  can highlight the paragraph being read and start
                                  from any paragraph

Usage:
  pip install piper-tts
  python3 -m piper.download_voices en_GB-cori-high   # into --voices-dir
  python3 tools/narrate/build_narration.py [--voice en_GB-cori-high] [--voices-dir DIR]

Needs ffmpeg on PATH for the mp3 encode.
"""
import argparse, hashlib, html, json, os, re, subprocess, sys, tempfile, wave
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "bramble.html"
OUT = ROOT / "audio" / "bramble"
GAP_P = 0.45      # seconds of silence after a paragraph
GAP_H = 0.8       # after a chapter heading
GAP_END = 0.6     # at the end of a chapter file


class StoryParser(HTMLParser):
    """Collect [(scene_index, text)] for every h2/p inside #story, in order."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_story = False
        self.depth = 0
        self.scene = -1
        self.units = []           # list of (scene, kind, text)
        self.cur = None           # dict while inside an h2/p
        self.in_small = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "article" and a.get("id") == "story":
            self.in_story = True
            self.depth = 0
            return
        if not self.in_story:
            return
        self.depth += 1
        if tag == "section" and "scene" in (a.get("class") or ""):
            self.scene += 1
        if tag in ("h2", "p") and self.cur is None:
            self.cur = {"kind": tag, "say": a.get("data-say"), "text": [], "small": []}
        elif tag == "small" and self.cur:
            self.in_small = True

    def handle_endtag(self, tag):
        if not self.in_story:
            return
        if tag == "article":
            self.in_story = False
            return
        self.depth -= 1
        if tag == "small":
            self.in_small = False
        if tag in ("h2", "p") and self.cur and self.cur["kind"] == tag:
            c = self.cur
            body = norm("".join(c["text"]))
            if c["say"]:
                text = c["say"]
            elif c["kind"] == "h2":
                num = norm("".join(c["small"]))
                text = f"Chapter {num}. {body}."
            else:
                text = body
            self.units.append((self.scene, c["kind"], text))
            self.cur = None

    def handle_data(self, data):
        if self.cur is None:
            return
        if self.in_small:
            self.cur["small"].append(data)
        else:
            self.cur["text"].append(data)


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def speakable(text):
    """Small tweaks so the engine reads things the way a narrator would."""
    t = text
    t = t.replace("...", ", ")              # ellipsis as a pause, not a dropped word
    t = t.replace("…", ", ")
    t = re.sub(r"\bTENDER\b", "Tender", t)
    t = re.sub(r"\bBRAMBLE'S MATCHES\b", "Bramble's Matches", t)
    t = t.replace("Hale-Bopp", "Hale Bopp")
    t = t.replace("Reykjavík", "Reykjavik")
    t = t.replace("11:40 pm", "eleven forty p m")
    return t


def wav_seconds(path):
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="en_GB-cori-high")
    ap.add_argument("--voices-dir", default=os.environ.get("PIPER_VOICES", str(Path.home() / ".piper")))
    ap.add_argument("--length-scale", type=float, default=1.08, help=">1 is slower, storybook pace")
    ap.add_argument("--bitrate", default="56k")
    args = ap.parse_args()

    from piper_tts import PiperVoice, SynthesisConfig  # noqa: import late so --help works without it

    model = Path(args.voices_dir) / f"{args.voice}.onnx"
    if not model.exists():
        sys.exit(f"voice model not found: {model}\n  python3 -m piper.download_voices {args.voice} --download-dir {args.voices_dir}")
    voice = PiperVoice.load(str(model))
    cfg = SynthesisConfig(length_scale=args.length_scale, sentence_silence=0.25)

    p = StoryParser()
    p.feed(PAGE.read_text(encoding="utf-8"))
    units = p.units
    if not units:
        sys.exit("no story units found in bramble.html")
    print(f"{len(units)} units across {units[-1][0] + 1} chapters")

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("scene-*.mp3"):
        old.unlink()

    manifest = {"voice": args.voice, "count": len(units), "scenes": []}
    digest = hashlib.sha1()
    tmp = Path(tempfile.mkdtemp(prefix="narr-"))
    scenes = {}
    for i, (sc, kind, text) in enumerate(units):
        digest.update(text.encode("utf-8"))
        wav = tmp / f"u{i:03d}.wav"
        with wave.open(str(wav), "wb") as wf:
            voice.synthesize_wav(speakable(text), wf, syn_config=cfg)
        scenes.setdefault(sc, []).append((i, kind, wav, wav_seconds(wav)))
        print(f"  [{i:3d}] ch{sc + 1:02d} {kind} {wav_seconds(wav):5.1f}s  {text[:60]}")

    rate = None
    for sc in sorted(scenes):
        items = scenes[sc]
        # build the concat list with silences between units
        parts = []
        t = 0.0
        unit_times = []
        for (i, kind, wav, dur) in items:
            unit_times.append({"i": i, "start": round(t, 3), "dur": round(dur, 3)})
            parts.append(("file", wav))
            gap = GAP_H if kind == "h2" else GAP_P
            parts.append(("gap", gap))
            t += dur + gap
        t += GAP_END - GAP_P
        if rate is None:
            with wave.open(str(items[0][2]), "rb") as w:
                rate = w.getframerate()
        # ffmpeg: concat wavs with generated silences
        inputs, filt = [], []
        n = 0
        for kind, val in parts:
            if kind == "file":
                inputs += ["-i", str(val)]
            else:
                inputs += ["-f", "lavfi", "-t", f"{val:.3f}", "-i", f"anullsrc=r={rate}:cl=mono"]
            filt.append(f"[{n}:a]")
            n += 1
        # trailing end silence
        inputs += ["-f", "lavfi", "-t", f"{GAP_END:.3f}", "-i", f"anullsrc=r={rate}:cl=mono"]
        filt.append(f"[{n}:a]")
        n += 1
        fc = "".join(filt) + f"concat=n={n}:v=0:a=1[a]"
        out = OUT / f"scene-{sc + 1:02d}.mp3"
        cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[a]",
               "-ar", "44100", "-ac", "1", "-b:a", args.bitrate, str(out)]
        subprocess.run(cmd, check=True)
        total = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                               "-of", "csv=p=0", str(out)]).strip())
        manifest["scenes"].append({"file": out.name, "duration": round(total, 3), "units": unit_times})
        print(f"chapter {sc + 1:02d}: {out.name} {total:6.1f}s  {out.stat().st_size // 1024} KB")

    manifest["hash"] = digest.hexdigest()[:12]
    (OUT / "narration.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    grand = sum(s["duration"] for s in manifest["scenes"])
    print(f"wrote {OUT / 'narration.json'}  total {grand / 60:.1f} min")


if __name__ == "__main__":
    main()
