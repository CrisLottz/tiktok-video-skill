"""Vertical TikTok-style explainer videos from a video.json (see SKILL.md). Standard library only.

  python make.py setup                        venv with edge-tts + Remotion engine (once per machine; idempotent)
  python make.py config [<key> <value>]       show the preferences, or set one (projects_dir, narrator, voices)
  python make.py new <slug>                   create <projects_dir>/<date>_<slug>/video.json from a skeleton
  python make.py voices <project> <v1,v2> [--text "..."] [--rate +18%]
                                              one sample per voice in <project>/voices/, to choose from
  python make.py music                        the music library: moods, how many tracks each has, where it is
  python make.py music add <mood> <file...>   copy tracks into a mood of the library
  python make.py preview <project>            voice (changed scenes only) + cue check + one still per scene + cover
  python make.py render <project>             same + full video + a copy for WhatsApp (<= 15.5 MB) + cover image
  python make.py draft <project>              same checks + a quick half-size video (out/<slug>_draft.mp4) to watch anywhere
  python make.py studio <project> [--port 3000] [--no-open]
                                              live preview in the browser (Remotion Studio); saving video.json
                                              regenerates the changed voices and updates the preview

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
    "music_dir": str(BASE / "music"),  # background music library: one folder per mood
}
# Moods of the music library. The skill picks one from the topic; tracks are never shipped with the repo.
MOODS = {
    "chill": "lo-fi / chill hop: warm keys, soft drums, 70-90 BPM. Default: plans, how-tos, personal explainers",
    "tech": "minimal electronic / study beats: clean synths, steady pulse. Tech, science, data, tutorials",
    "emotional": "soft piano or ambient pads. Personal, heartfelt, farewells, health",
    "upbeat": "lo-fi trap / light hip-hop beat with more drive. Motivation, goals, money, sport",
    "mystery": "dark ambient / cinematic texture, slow. Curious facts, history, space, true stories",
}
AUDIO_EXT = {".mp3", ".m4a", ".aac", ".wav", ".ogg", ".flac", ".opus"}
DUCK_DB, GAP_DB = 16, 8  # music level under the voice / in long pauses and the ending, in dB below the voice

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


# ---------------------------------------------------------------- music
def music_dir():
    return Path(load_config()["music_dir"]).expanduser()


def music_tracks(mood):
    d = music_dir() / mood
    return sorted(p for p in d.iterdir() if p.suffix.lower() in AUDIO_EXT) if d.is_dir() else []


def music(args):
    root = music_dir()
    if args[:1] == ["add"] and len(args) >= 3:
        mood, files = args[1], args[2:]
        if mood not in MOODS:
            sys.exit(f"unknown mood '{mood}'; moods: {', '.join(MOODS)}")
        (root / mood).mkdir(parents=True, exist_ok=True)
        for f in map(Path, files):
            if f.suffix.lower() not in AUDIO_EXT:
                sys.exit(f"not an audio file: {f}")
            shutil.copy2(f, root / mood / f.name)
            print(f"added {f.name} to {mood}")
        return
    print(f"music library: {root}")
    for mood, desc in MOODS.items():
        print(f"  {mood:9s} {len(music_tracks(mood)):2d} tracks   {desc}")


def loudness(path):
    """(seconds, median RMS in dBFS of the non-silent 50 ms windows) of any audio file, decoded by ffmpeg."""
    import array
    import tempfile
    import wave
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "a.wav"
        subprocess.run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y", "-i", str(path), "-vn", "-ac", "1",
                        "-ar", "16000", "-c:a", "pcm_s16le", str(wav)], check=True)
        with wave.open(str(wav)) as w:
            a = array.array("h", w.readframes(w.getnframes()))
    win = 800
    levels = []
    for k in range(0, len(a) - win, win):
        ms = sum(v * v for v in a[k:k + win]) / win
        db = 10 * math.log10(max(ms, 1e-9) / 32768 ** 2)
        if db > -50:
            levels.append(db)
    levels.sort()
    return len(a) / 16000, (levels[len(levels) // 2] if levels else -90.0)


def track_loudness(path):
    """loudness() with a cache in the library, so a 3-minute track is measured once."""
    cache_file = music_dir() / ".loudness.json"
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.exists() else {}
    st = path.stat()
    key = f"{path.resolve()}|{st.st_size}|{int(st.st_mtime)}"
    if key not in cache:
        cache[key] = loudness(path)
        if cache_file.parent.exists():
            cache_file.write_text(json.dumps(cache, indent=1), encoding="utf-8")
    return cache[key]


def pick_music(proj, props):
    """Resolve video.json's `music` into props["musicTrack"] (or None) and stage the file in public/music."""
    want = props.get("music", {})
    props["musicTrack"] = None
    dst = proj / "public" / "music"
    shutil.rmtree(dst, ignore_errors=True)
    if want is False:
        return
    want = want if isinstance(want, dict) else {"mood": want} if isinstance(want, str) else {}
    if want.get("file"):
        track = Path(want["file"]).expanduser()
        track = track if track.is_absolute() else proj / track
        if not track.exists():
            sys.exit(f"music file not found: {track}")
    else:
        mood = want.get("mood", "chill")
        if mood not in MOODS:
            sys.exit(f"unknown music mood '{mood}'; moods: {', '.join(MOODS)}")
        tracks = music_tracks(mood)
        if not tracks:
            print(f"warning: no tracks for mood '{mood}' in {music_dir() / mood}; rendering WITHOUT music. "
                  f"Add some with `make.py music add {mood} <file>`.")
            return
        # same project -> same track on every render; different projects spread over the library
        track = tracks[sum(map(ord, proj.name)) % len(tracks)]
    dst.mkdir(parents=True)
    staged = dst / ("track" + track.suffix.lower())
    shutil.copy2(track, staged)

    seconds, music_db = track_loudness(track)
    voice_db = sorted(loudness(f)[1] for f in sorted((proj / "public" / "audio").glob("s*.mp3")))
    voice_db = voice_db[len(voice_db) // 2] if voice_db else -19.0
    extra = float(want.get("volume_db", 0))
    gain = lambda below: min(1.0, 10 ** ((voice_db - below + extra - music_db) / 20))  # noqa: E731
    props["musicTrack"] = {"src": f"music/{staged.name}", "frames": int(seconds * FPS),
                           "duck": round(gain(DUCK_DB), 4), "gap": round(gain(GAP_DB), 4)}
    print(f"music: {track.name} ({seconds:.0f}s, {music_db:.1f} dBFS; voice {voice_db:.1f} dBFS) -> "
          f"{DUCK_DB} dB under the voice, {GAP_DB} dB in pauses{f', {extra:+g} dB' if extra else ''}")
    if gain(DUCK_DB) >= 1.0:
        print("warning: the track is too quiet to reach the target level; it plays at full volume.")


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


def tts(proj, live=False):
    """Voice (changed scenes only), then the music choice; writes and returns props.json."""
    run([VENV_PY, SKILL / "scripts" / "tts.py", "scenes", proj])
    props = json.loads((proj / "props.json").read_text(encoding="utf-8"))
    pick_music(proj, props)
    for i, s in enumerate(props["scenes"], 1):
        mp3 = proj / "public" / "audio" / f"s{i}.mp3"
        s["audioRev"] = int(mp3.stat().st_mtime) if mp3.exists() else 0
    props["live"] = live
    # Studio watches props.json: write a temp file and swap it in, so it never reads half a file.
    tmp = proj / "props.json.tmp"
    tmp.write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")
    for _ in range(20):
        try:
            os.replace(tmp, proj / "props.json")
            break
        except PermissionError:  # Windows: the watcher is reading it right now
            time.sleep(0.05)
    return props


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def scene_frames(duration, last):
    return math.ceil((duration + (TAIL if last else PAD)) * FPS)


def check(props, fatal=True):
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
        flat = [sub for it in items for sub in (it.get("items", []) if it.get("type") == "row" else [it])]
        if i == 1 and flat and not any(it.get("at") in (None, "", 0) for it in flat) and 0 not in cues:
            print("warning: scene 1 has nothing on screen at frame 0 (the WhatsApp preview and default cover), so its first "
                  "element is shown from frame 0. Better: open scene 1 with the hook visual (title + booklet/emoji/big) without `at`.")
        ranges.append((acc, frames, cues))
        print(f"scene {i}: frames {acc}-{acc + frames - 1} ({s['duration']:.1f}s, {len(cues)} cues)")
        acc += frames
    print(f"total: {acc} frames = {acc / FPS:.1f}s")
    if acc / FPS > 170:
        print("warning: longer than ~2:50; attention drops on short-video platforms, consider trimming.")
    if errors:
        print("\n".join(errors))
        msg = "Fix the `at` values above (they must be words the voice says in that scene)."
        if fatal:
            sys.exit(msg)
        print(msg)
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
    node_render(proj, "--outdir", out, "--stills", ",".join(map(str, frames)), "--names", ",".join(names),
                "--cover", out / "cover.png")
    print(f"stills in {out} (cover.png = the thumbnail)")


def render(proj, crf=20):
    setup()
    props = tts(proj)
    check(props)
    out = proj / "out"
    out.mkdir(exist_ok=True)
    slug = re.sub(r"^\d{4}-\d{2}-\d{2}_", "", proj.name)
    master = out / f"{slug}.mp4"
    t0 = time.time()
    cover = out / f"{slug}_cover.png"
    node_render(proj, "--video", master, "--concurrency", "2", "--crf", str(crf), "--cover", cover)
    print(f"master: {master} ({master.stat().st_size / 2**20:.1f} MB) in {time.time() - t0:.0f}s")
    cover_jpg = cover.with_suffix(".jpg")  # smaller, accepted by every uploader
    run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y", "-i", cover, "-q:v", "3", cover_jpg])

    wa = out / f"{slug}_whatsapp.mp4"
    for q in (27, 30, 33, 36):
        run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y", "-i", master, "-c:v", "libx264", "-preset", "slow",
             "-crf", str(q), "-threads", "2", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
             "-c:a", "aac", "-b:a", "128k", wa])
        mb = wa.stat().st_size / 2**20
        print(f"whatsapp crf {q}: {mb:.1f} MB")
        if mb <= WHATSAPP_MB:
            break
    print(f"DONE\n  WhatsApp: {wa}\n  Full quality (TikTok/Instagram/YouTube): {master}\n  Cover: {cover_jpg}")


def draft(proj):
    """Half-size quick render to check pacing and sound on any device (no WhatsApp pass)."""
    setup()
    check(tts(proj))
    out = proj / "out"
    out.mkdir(exist_ok=True)
    slug = re.sub(r"^\d{4}-\d{2}-\d{2}_", "", proj.name)
    video = out / f"{slug}_draft.mp4"
    t0 = time.time()
    node_render(proj, "--video", video, "--concurrency", "2", "--crf", "30", "--scale", "0.5")
    print(f"DONE\n  Draft (540x960): {video} ({video.stat().st_size / 2**20:.1f} MB) in {time.time() - t0:.0f}s")


def lan_ip():
    """This machine's address on the local network (no packet is sent)."""
    import socket
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 9))
            return s.getsockname()[0]
    except OSError:
        return None


def studio(proj, port=3000, open_browser=True):
    """Remotion Studio on this video, kept in sync with video.json until Ctrl+C."""
    setup()
    check(tts(proj, live=True), fatal=False)
    stage(proj)
    spec = proj / "video.json"
    cli = ENGINE / "node_modules" / "@remotion" / "cli" / "remotion-cli.js"
    proc = subprocess.Popen(["node", str(cli), "studio", "src/index.ts", f"--props={proj / 'props.json'}",
                             f"--public-dir={proj / 'public'}", f"--port={port}",
                             *([] if open_browser else ["--no-open"])], cwd=ENGINE)
    ip = lan_ip()
    print(f"\nStudio: http://localhost:{port}  (opens in your browser; play, scrub, check each frame)")
    if ip:
        print(f"Phone on the same Wi-Fi: http://{ip}:{port}  (Windows may ask to allow Node.js through the firewall)")
    print(f"Edit and save {spec}: changed voices are regenerated and the preview updates. Ctrl+C to stop.\n")
    last = spec.stat().st_mtime
    try:
        while proc.poll() is None:
            time.sleep(1)
            m = spec.stat().st_mtime
            if m == last:
                continue
            last = m
            try:
                check(tts(proj, live=True), fatal=False)
                print("preview updated")
            except (subprocess.CalledProcessError, json.JSONDecodeError, SystemExit, KeyError) as e:
                print(f"not updated: {e}")
    except KeyboardInterrupt:
        pass
    finally:
        proc.terminate()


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
    elif cmd == "music":
        music(a[1:])
    elif cmd == "preview":
        preview(project_dir(a[1]))
    elif cmd == "render":
        render(project_dir(a[1]), int(opt("--crf", 20)))
    elif cmd == "draft":
        draft(project_dir(a[1]))
    elif cmd == "studio":
        studio(project_dir(a[1]), int(opt("--port", 3000)), "--no-open" not in a)
    else:
        sys.exit(__doc__)


main()
