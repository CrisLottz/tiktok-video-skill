"""Vertical TikTok-style explainer videos from a video.json (see SKILL.md). Standard library only.

  python make.py setup                        venv with edge-tts + Remotion engine (once per machine; idempotent)
  python make.py config [<key> <value>]       show the preferences, or set one (projects_dir, narrator, voices)
  python make.py new <slug>                   create <projects_dir>/<date>_<slug>/video.json from a skeleton
  python make.py voices <project> <v1,v2> [--text "..."] [--rate +18%]
                                              one sample per voice in <project>/voices/, to choose from
  python make.py preview <project>            voice (changed scenes only) + cue check + one still per scene
  python make.py render <project>             same + full video + a copy for WhatsApp (<= 15.5 MB)

<project> is a folder path, or part of a folder name inside projects_dir.
Rendering uses 2 threads so the machine stays usable: ~3 min of render per minute of video on a 6-core desktop CPU.
"""
import datetime
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
if os.name == "nt":
    BASE = Path(os.environ["LOCALAPPDATA"]) / "tiktok-video"
    VENV_PY = BASE / "venv" / "Scripts" / "python.exe"
else:
    BASE = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share")) / "tiktok-video"
    VENV_PY = BASE / "venv" / "bin" / "python"
ENGINE = BASE / "engine"
CONFIG = BASE / "config.json"
DEFAULTS = {
    "projects_dir": str(Path.home() / "Videos" / "tiktok-video"),
    "narrator": "",  # who the narrator is, e.g. "Alex's assistant"; empty = a neutral narrator
    "voices": "",  # comma-separated voices to offer first, e.g. "es-MX-DaliaNeural,es-ES-AlvaroNeural"
}

FPS = 30
PAD, TAIL = 0.35, 2.0  # copy of engine/src/Video.tsx
WHATSAPP_MB = 15.5
EDGE_TTS = "edge-tts==7.4.2"


def run(cmd, **kw):
    print("$", " ".join(str(c) for c in cmd), flush=True)
    subprocess.run([str(c) for c in cmd], check=True, **kw)


# ---------------------------------------------------------------- preferences
def load_config():
    cfg = dict(DEFAULTS)
    if CONFIG.exists():
        cfg.update(json.loads(CONFIG.read_text(encoding="utf-8")))
    if os.environ.get("TIKTOK_VIDEO_PROJECTS"):
        cfg["projects_dir"] = os.environ["TIKTOK_VIDEO_PROJECTS"]
    return cfg


def config(key=None, value=None):
    cfg = load_config()
    if key:
        if key not in DEFAULTS:
            sys.exit(f"Unknown key {key}; valid keys: {', '.join(DEFAULTS)}")
        stored = json.loads(CONFIG.read_text(encoding="utf-8")) if CONFIG.exists() else {}
        stored[key] = value
        BASE.mkdir(parents=True, exist_ok=True)
        CONFIG.write_text(json.dumps(stored, ensure_ascii=False, indent=1), encoding="utf-8")
        cfg[key] = value
    print(json.dumps(cfg, ensure_ascii=False, indent=1))


def projects():
    return Path(load_config()["projects_dir"]).expanduser()


# ---------------------------------------------------------------- install
def setup():
    BASE.mkdir(parents=True, exist_ok=True)
    if not VENV_PY.exists():
        run([sys.executable, "-m", "venv", BASE / "venv"])
        run([VENV_PY, "-m", "pip", "install", "-q", EDGE_TTS, "mutagen"])

    # The engine source lives in the skill (git); node_modules lives outside it.
    src = SKILL / "engine"
    (ENGINE / "src").mkdir(parents=True, exist_ok=True)
    for f in ["package.json", "render.mjs"]:
        shutil.copy2(src / f, ENGINE / f)
    wanted = {p.name for p in (src / "src").iterdir()}
    for p in (ENGINE / "src").iterdir():
        if p.name not in wanted:
            p.unlink()
    for name in wanted:
        shutil.copy2(src / "src" / name, ENGINE / "src" / name)

    stamp = ENGINE / ".installed_package.json"
    pkg = (ENGINE / "package.json").read_text(encoding="utf-8")
    if not (ENGINE / "node_modules").exists() or not stamp.exists() or stamp.read_text(encoding="utf-8") != pkg:
        npm = shutil.which("npm")
        if not npm:
            sys.exit("Node.js (npm) is not on PATH.")
        run([npm, "install", "--no-audit", "--no-fund", "--loglevel=error"], cwd=ENGINE)
        stamp.write_text(pkg, encoding="utf-8")
    sound_effects()


def sound_effects():
    """Synthesize the sound effects once (again only when scripts/sfx.py changes its VERSION)."""
    src = (SKILL / "scripts" / "sfx.py").read_text(encoding="utf-8")
    version = re.search(r'^VERSION = "([^"]+)"', src, re.M).group(1)
    stamp = BASE / "sfx" / "VERSION"
    if not stamp.exists() or stamp.read_text(encoding="utf-8") != version:
        run([sys.executable, SKILL / "scripts" / "sfx.py", BASE / "sfx"])


def stage(proj):
    """Copy the shared assets the engine loads with staticFile() into the project's public folder."""
    dst = proj / "public" / "sfx"
    dst.mkdir(parents=True, exist_ok=True)
    for f in (BASE / "sfx").glob("*.wav"):
        shutil.copy2(f, dst / f.name)


def ffmpeg():
    hits = glob.glob(str(ENGINE / "node_modules" / "@remotion" / "compositor-*" / "ffmpeg*"))
    hits = [h for h in hits if Path(h).stem == "ffmpeg"]
    if not hits:
        sys.exit("Remotion's ffmpeg not found; run `make.py setup`.")
    return hits[0]


# ---------------------------------------------------------------- project
def project_dir(arg):
    p = Path(arg).expanduser()
    if p.is_dir():
        return p.resolve()
    hits = sorted(d for d in projects().glob(f"*{arg}*") if d.is_dir())
    if len(hits) == 1:
        return hits[0]
    sys.exit(f"Project not found or ambiguous: {arg} -> {[h.name for h in hits]}")


def new(slug):
    slug = re.sub(r"[^a-z0-9]+", "_", slug.lower()).strip("_")
    d = projects() / f"{datetime.date.today():%Y-%m-%d}_{slug}"
    d.mkdir(parents=True, exist_ok=True)
    spec = d / "video.json"
    if not spec.exists():
        spec.write_text(json.dumps({
            "voice": "", "rate": "+18%", "brand": "", "display": {"equisde": "XD"},
            "scenes": [
                {"say": "First sentence: the hook.", "items": [{"type": "title", "text": "Title"}]},
                {"say": "Second scene.", "items": [{"type": "heading", "text": "Heading"},
                                                   {"type": "card", "emoji": "✅", "text": "One idea", "at": "scene"}]},
            ],
        }, ensure_ascii=False, indent=1), encoding="utf-8")
    print(d)


def tts(proj):
    run([VENV_PY, SKILL / "scripts" / "tts.py", "scenes", proj])
    return json.loads((proj / "props.json").read_text(encoding="utf-8"))


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def scene_frames(duration, last):
    return math.ceil((duration + (TAIL if last else PAD)) * FPS)


def check(props):
    """Check that every text `at` is spoken in its scene; return each scene's frame range and cue frames."""
    errors, ranges, acc = [], [], 0
    n = len(props["scenes"])
    for i, s in enumerate(props["scenes"], 1):
        words = [norm(w["text"]) for w in s["words"]]
        frames = scene_frames(s["duration"], i == n)
        cues = []
        items = s.get("items", [])
        for it in items + [sub for it in items if it.get("type") == "row" for sub in it.get("items", [])]:
            at = it.get("at")
            if isinstance(at, (int, float)):
                cues.append(round(at * FPS))
            elif isinstance(at, str) and at:
                key, _, nth = at.partition("#")
                hits = [k for k, w in enumerate(words) if w == norm(key)]
                if len(hits) < int(nth or 1):
                    errors.append(f"scene {i}: '{at}' is not spoken (words: {' '.join(w['text'] for w in s['words'])})")
                else:
                    cues.append(round(s["words"][hits[int(nth or 1) - 1]]["start"] * FPS))
        ranges.append((acc, frames, cues))
        print(f"scene {i}: frames {acc}-{acc + frames - 1} ({s['duration']:.1f}s, {len(cues)} cues)")
        acc += frames
    print(f"total: {acc} frames = {acc / FPS:.1f}s")
    if acc / FPS > 170:
        print("warning: longer than ~2:50; attention drops on short-video platforms, consider trimming.")
    if errors:
        print("\n".join(errors))
        sys.exit("Fix the `at` values above (they must be words the voice says in that scene).")
    return ranges


def node_render(proj, *extra):
    stage(proj)
    run(["node", ENGINE / "render.mjs", "--props", proj / "props.json", "--public", proj / "public", *extra], cwd=ENGINE)


def preview(proj):
    setup()
    props = tts(proj)
    ranges = check(props)
    frames, names = [], []
    for i, (start, length, cues) in enumerate(ranges, 1):
        local = min(max(cues) + 25, length - 2) if cues else int(length * 0.7)
        frames.append(start + max(local, 0))
        names.append(f"s{i}")
    out = proj / "out" / "stills"
    node_render(proj, "--outdir", out, "--stills", ",".join(map(str, frames)), "--names", ",".join(names))
    print(f"stills in {out}")


def render(proj, crf=20):
    setup()
    props = tts(proj)
    check(props)
    out = proj / "out"
    out.mkdir(exist_ok=True)
    slug = re.sub(r"^\d{4}-\d{2}-\d{2}_", "", proj.name)
    master = out / f"{slug}.mp4"
    t0 = time.time()
    node_render(proj, "--video", master, "--concurrency", "2", "--crf", str(crf))
    print(f"master: {master} ({master.stat().st_size / 2**20:.1f} MB) in {time.time() - t0:.0f}s")

    wa = out / f"{slug}_whatsapp.mp4"
    for q in (27, 30, 33, 36):
        run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y", "-i", master, "-c:v", "libx264", "-preset", "slow",
             "-crf", str(q), "-threads", "2", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
             "-c:a", "aac", "-b:a", "128k", wa])
        mb = wa.stat().st_size / 2**20
        print(f"whatsapp crf {q}: {mb:.1f} MB")
        if mb <= WHATSAPP_MB:
            break
    print(f"DONE\n  WhatsApp: {wa}\n  Full quality (TikTok/Instagram/YouTube): {master}")


def voices(proj, names, text=None, rate="+18%"):
    setup()
    if not text:
        spec = json.loads((proj / "video.json").read_text(encoding="utf-8"))
        text = spec["scenes"][0]["say"]
    run([VENV_PY, SKILL / "scripts" / "tts.py", "samples", proj / "voices", names, rate, text])


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv[1:]
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d  # noqa: E731
    if not a:
        sys.exit(__doc__)
    cmd = a[0]
    if cmd == "setup":
        setup()
        print(f"ready: {BASE}")
    elif cmd == "config":
        config(*a[1:3])
    elif cmd == "new":
        new(a[1])
    elif cmd == "voices":
        voices(project_dir(a[1]), a[2], opt("--text"), opt("--rate", "+18%"))
    elif cmd == "preview":
        preview(project_dir(a[1]))
    elif cmd == "render":
        render(project_dir(a[1]), int(opt("--crf", 20)))
    else:
        sys.exit(__doc__)


main()
