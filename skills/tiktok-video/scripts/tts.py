"""Narration for each scene with edge-tts (Microsoft neural voices, free, no key) plus the timing of every word.

Called by make.py with the skill's venv Python (needs edge-tts and mutagen):

  tts.py scenes <project>
      Reads <project>/video.json and writes:
        <project>/public/audio/sN.mp3        audio of scene N
        <project>/public/audio/manifest.json  which text, voice and rate produced each file
        <project>/props.json                  video.json + each scene's duration and words
      Only scenes whose text, voice or rate changed are synthesized again.

  tts.py samples <folder> <voice1,voice2,...> <rate> <text>
      One sample per voice, so the user can choose.

Note: the text is sent to Microsoft's online speech service.
"""
import asyncio
import hashlib
import json
import os
import re
import sys

import edge_tts
from mutagen.mp3 import MP3

DEFAULT_RATE = "+18%"


async def synth(text, voice, rate, path):
    """Write the MP3 and return [{text, start, end}] in seconds. Retries on network errors."""
    for attempt in range(3):
        try:
            words = []
            com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
            with open(path, "wb") as fh:
                async for chunk in com.stream():
                    if chunk["type"] == "audio":
                        fh.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        start = chunk["offset"] / 1e7  # 100 ns units
                        words.append({"text": chunk["text"], "start": round(start, 3),
                                      "end": round(start + chunk["duration"] / 1e7, 3)})
            return words
        except Exception as exc:  # noqa: BLE001 — network errors from the service
            if attempt == 2:
                raise
            print(f"  retrying ({exc})")
            await asyncio.sleep(2)


def mark_pauses(text, words):
    """The service returns words without punctuation: flag the ones followed by , . : ; ? ! so the captions
    break at natural pauses."""
    low = text.lower()
    cur = 0
    for w in words:
        k = low.find(w["text"].lower(), cur)
        if k < 0:
            continue
        cur = k + len(w["text"])
        w["pause"] = bool(re.match(r"\s*[,.:;?!…]", text[cur:cur + 2]))


async def scenes(project):
    with open(os.path.join(project, "video.json"), encoding="utf-8") as fh:
        spec = json.load(fh)
    audio = os.path.join(project, "public", "audio")
    os.makedirs(audio, exist_ok=True)
    man_path = os.path.join(audio, "manifest.json")
    manifest = {}
    if os.path.exists(man_path):
        with open(man_path, encoding="utf-8") as fh:
            manifest = json.load(fh)

    if not spec.get("voice"):
        sys.exit("video.json has no 'voice': ask the user which voice to use.")
    for i, scene in enumerate(spec["scenes"], 1):
        voice = scene.get("voice") or spec["voice"]
        rate = scene.get("rate") or spec.get("rate") or DEFAULT_RATE
        text = scene["say"].strip()
        key = hashlib.sha1(f"{voice}|{rate}|{text}".encode()).hexdigest()
        path = os.path.join(audio, f"s{i}.mp3")
        old = manifest.get(f"s{i}")
        if old and old["hash"] == key and os.path.exists(path):
            scene["duration"], scene["words"] = old["duration"], old["words"]
            print(f"scene {i}: unchanged ({old['duration']:.1f}s)")
            continue
        words = await synth(text, voice, rate, path)
        mark_pauses(text, words)
        duration = round(MP3(path).info.length, 3)
        manifest[f"s{i}"] = {"hash": key, "duration": duration, "words": words}
        scene["duration"], scene["words"] = duration, words
        print(f"scene {i}: {duration:.1f}s, {len(words)} words ({voice} {rate})")

    # Audio of scenes that no longer exist
    for name in list(manifest):
        if int(name[1:]) > len(spec["scenes"]):
            manifest.pop(name)
            try:
                os.remove(os.path.join(audio, f"{name}.mp3"))
            except FileNotFoundError:
                pass

    with open(man_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    with open(os.path.join(project, "props.json"), "w", encoding="utf-8") as fh:
        json.dump(spec, fh, ensure_ascii=False, indent=1)
    print(f"total {sum(s['duration'] for s in spec['scenes']):.1f}s")


async def samples(outdir, voices, rate, text):
    os.makedirs(outdir, exist_ok=True)
    for voice in voices.split(","):
        path = os.path.join(outdir, f"{voice.strip()}.mp3")
        await synth(text, voice.strip(), rate, path)
        print(f"sample {path}")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) >= 3 and sys.argv[1] == "scenes":
        asyncio.run(scenes(sys.argv[2]))
    elif len(sys.argv) >= 6 and sys.argv[1] == "samples":
        asyncio.run(samples(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]))
    else:
        sys.exit(__doc__)


main()
