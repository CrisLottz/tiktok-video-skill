---
name: tiktok-video
description: Make a short vertical TikTok-style explainer video (1080×1920, neural TTS narrator, word-by-word captions, cards and numbers that pop in when the voice says them) locally with Remotion + edge-tts, plus a copy under 16 MB for WhatsApp. Always asks which voice to use unless the user names one. Use when the user asks for "a TikTok-style video", "a reel", "a short", "un video tipo TikTok", "explícalo en un video con voz", or wants to turn a plan, guide or explanation into a vertical video for someone.
---

# TikTok-style video

> **Paths:** `make.py` below means `python <this skill's folder>/scripts/make.py`. Projects live in the user's `projects_dir` (`make.py config`; default `~/Videos/tiktok-video/<YYYY-MM-DD>_<slug>/`), outside every git repo.

The format:
- a hook in the first sentence and a progress bar at the top;
- 6–10 scenes with gradient backgrounds and an optional "brand" chip;
- captions in groups of up to 4 words, with the spoken word in yellow;
- elements that pop in on the exact word that mentions them.
- motion: a whip with motion blur between scenes, a slow push-in, and a punch when a big number or a stamp lands. Keep it on; use `"transition": "none"` only where a hard cut reads better (e.g. a dramatic reveal).
- subtle sound effects on every visual beat (pop, tick, thud, whoosh), synthesized locally and mixed far below the voice. Always on; silence one element with `"sfx": "none"` if it feels busy.
- background music that fits the topic: real recordings (public-domain classical, CC0 lo-fi), ducked under the voice and rising a little in pauses and at the end.

Everything is defined in one `video.json`: no code per video.

## 0. Setup (once per machine)

`make.py setup` creates the data folder:
- Windows: `%LOCALAPPDATA%\tiktok-video\`; elsewhere `~/.local/share/tiktok-video/`.
- Inside it: a `venv` with edge-tts and mutagen, and `engine`, a copy of `engine/` plus its Node dependencies (~2 min).

The first render also downloads Chrome Headless Shell (~131 MB). Every other command calls `setup` itself, which only re-copies the engine source.

Run `make.py config` at the start of every request to read the user's preferences:
- `projects_dir`: where projects go;
- `narrator`: who the narrator is, e.g. "Alex's assistant";
- `voices`: voices to offer first.

Set them with `make.py config <key> <value>` when the user states one.

## 1. Ask before writing

- **Voice:** if the user didn't name one, ask, offering their `voices` first.
  - Without preferences, offer `es-MX-DaliaNeural` (closest to the TikTok narrator), `es-MX-JorgeNeural`, `es-ES-AlvaroNeural`, or the English voices in `reference/voices.md`.
  - Catalog: `reference/voices.md`.
  - If they want to hear them, write the script first, then run `make.py voices <project> v1,v2,v3`. It reads the first scene in each voice into `<project>/voices/`; give the user the paths.
- **Speed:** `+18%` by default. Mention it only if the user asks for slower or faster.
- **Avatar:** never add one on your own. Only when the user explicitly asks for a narrator character or avatar, set `"avatar": true` (see `reference/elements.md`). By default the video has no avatar.
- **Music:** don't ask. It's on unless the user says no music (`"music": false`). Pick the mood that best fits the topic (see §3) and say which one, and the track, in the script table. Two collections are used only when the user asks for them: `meme`, for an ironic video that parodies the songs every reel uses, and the user's own collections (e.g. a game soundtrack), by name.
- **Audience, goal and length:** ask only what the request doesn't already make clear.

## 2. Write the script (show it before generating)

- **The narrator is a third person**, a spokesperson (the configured `narrator`, or a neutral one).
  - It talks about the user and the viewer as separate people and never pretends to be the user.
  - No terms of endearment from the TTS voice: they sound wrong from a synthetic voice.
- **Plain register.** In Spanish, use "tú", not voseo: TTS voices sound wrong with voseo.
- **Hook in the first sentence.** It says what this is and why to keep watching, e.g. «Te lo explico con un TikTok para retener tu atención, equisde» (`display` turns "equisde" into "XD").
- **One idea per scene.**
  - 6–10 scenes of 8–25 s each; 45–160 s in total. Past ~2:50, attention drops.
  - Turn complex things into concrete numbers, comparisons and a timeline.
- **Facts checked before they go in.**
  - Say estimates as estimates («unos ochocientos»).
  - Soften claims you can't prove.
  - Put legal or medical caveats in a final `note`.
- **Always: scene 1's first frame is the preview** (WhatsApp shows it in the chat) and the default cover. Put the hook visual there without `at` (a `title` with a `booklet`, `emoji` or `big`); it's on screen from frame 0. The chip and the rest can pop in with the voice. If you forget, the engine shows scene 1's first element from frame 0 and `make.py` warns: fix the script instead of relying on that.
- **End with a call to action or a question** for the viewer.
- **Write the narration the way it should be heard.** Digits are read as numbers; for something that must be read a special way, write it out.
- **Show the script before generating**, unless the user said to go straight: a table of scene, what the voice says and what appears on screen. Then apply their changes.

## 3. Build video.json

- `make.py new <slug>` creates the folder and a skeleton.
- Fill it in following `reference/elements.md`: format, the `at` rules and every element type.
- Start from `examples/demo_passwords_es.json` (Spanish) or `examples/demo_passwords_en.json` (English).
- Cue each element (`at`) to a word the voice says in that scene.
- **Scene effects (`fx`)**, only when the video should make the viewer feel something rather than read it (an experience, a symptom, a place): full-frame shaders and overlays such as closed-eye geometry, a dissolving figure, a red panic tunnel, darkness, a light switching on, an audible heartbeat with a `pulse` monitor. See "Scene effects" in `reference/elements.md`. Keep text short over them and check the stills.
- **Music mood** (`"music": {"mood": "..."}`), chosen from the topic:

  | Mood | What's in it | Topics |
  |---|---|---|
  | `chill` | calm lo-fi beats, Bach's Goldberg Aria, a gentle Chopin waltz | plans, how-tos, personal explainers (default) |
  | `tech` | lo-fi with a steady pulse, Bach's running counterpoint | tech, science, data, tutorials |
  | `emotional` | Chopin nocturnes, sad lo-fi | heartfelt, farewells, health, hard news |
  | `upbeat` | happy lo-fi, the Minute Waltz, Mendelssohn's *Italian* | motivation, goals, money, sport |
  | `mystery` | Chopin preludes, Borodin's steppes, dark lo-fi | curious facts, history, space, true stories |

  - The tracks are real recordings, listed in `music/catalog.json`: public-domain classical (Musopen) and CC0 lo-fi (HoliznaCC0). The first time a video uses one, `make.py` downloads it from the repo's release (2–3 MB); `make.py music fetch` gets them all ahead of time (~85 MB).
  - The same project always gets the same track of its mood. To choose one, `make.py music <mood>` lists them; set `"track"` to its id or part of its name. Prefer piano or lo-fi under a fast narrator; the orchestral pieces suit slower, more cinematic videos.
  - **`meme`**, only when the user asks for an ironic or parody video: the songs every reel uses (*Monkeys Spinning Monkeys*, *Sneaky Snitch*, *Investigations*, the elevator music, *In the Hall of the Mountain King*, phonk…). Run `make.py music meme`: each track says which joke it fits; pick it with `"track"`. Here the cliché is the point.
    Most are by Kevin MacLeod (CC BY 4.0), so the post needs a credit: `render` writes it to `out/<slug>_credits.txt`. Give it to the user to paste in the description.
  - **The user's own collections** (`make.py music` lists them; `make.py music add <name> <file...> [--copyrighted]` creates one), only when the user names one: `{"mood": "<name>"}`, plus `"track"` for a given song. If it's marked copyrighted, `make.py` warns; tell the user: fine to watch or send privately, but posted it can be muted or claimed and can't be monetized.
  - Outside `meme`, never use "corporate" stock music: ukulele, claps, "inspiring" build-ups, EDM drops or anything with vocals (it fights the narrator).
  - If a track can't be downloaded (offline), the next one of the mood is tried. With none, the render goes on without music and prints a warning: tell the user.

## 4. Preview: voice and one still per scene

```
make.py preview <project>
```

1. Generates the audio, only for scenes whose text, voice or speed changed.
2. Checks every `at`. If one isn't spoken, it stops and prints that scene's words; fix it and run again.
3. Writes `<project>/out/stills/sN.png`, each taken just after the scene's last element appears, plus `cover.png`, the thumbnail (~1–2 min in total).

**Look at every still** before rendering:
- Nothing overlaps the captions (y ≥ ~1400).
- No text runs off the screen.
- No ugly line breaks: use ` ` (non-breaking space) inside `text` for "EE. UU." and similar.
- Emojis render. **Never use flag emojis** (Windows draws letters); use the `flag` element.
- The cover reads at a glance: a few big words and one image, nothing cut by a 3:4 crop of the center (profile grids).

### Live preview and drafts (when the user wants to tweak)

- `make.py studio <project>`: long-running, so run it in the background.
  - Opens Remotion Studio, a local web app on this computer (`http://localhost:3000`): play, pause, scrub frame by frame, and see both compositions (the video and `Cover`).
  - Every save of `video.json` regenerates the voice of the changed scenes and updates the preview; no reload needed.
  - It also prints a `http://<LAN IP>:3000` address for a phone on the same Wi-Fi. Windows may ask to allow Node.js through the firewall.
  - Give the user both URLs. Stop it when they're done.
- `make.py draft <project>`: a half-size video (540×960, `out/<slug>_draft.mp4`) in about a third of the render time. It's the way to check pacing and sound on a phone, e.g. by sending it to yourself.

## 5. Render

```
make.py render <project>          # long-running: run it in the background
```

- Writes `out/<slug>.mp4`, the full-quality master (CRF 20, for TikTok/Instagram/YouTube), and `out/<slug>_whatsapp.mp4`.
- The WhatsApp copy is ≤ 15.5 MB: it tries CRF 27 → 30 at full size, then 720p at CRF 28 → 31 → 34 (long videos or grainy scene effects), until it fits.
- **CPU:** 2 render threads and 2 ffmpeg threads, so the machine stays usable.
- **GPU:** scene effects are WebGL shaders drawn on the GPU (ANGLE). On a machine without a usable GPU, set `TIKTOK_VIDEO_GL=swangle` (software).
- **Speed** on a 6-core desktop CPU:
  - 39 s demo: ~3 min in total;
  - 2.5 min video: ~7 min of render.
- Before reporting, extract 1–2 frames from the WhatsApp file with Remotion's ffmpeg (`<data folder>/engine/node_modules/@remotion/compositor-*/ffmpeg -ss 12 -i <mp4> -frames:v 1 x.png`) and look at them.
- Also writes `out/<slug>_cover.png` and `out/<slug>_cover.jpg`, the thumbnail to upload as the cover where the platform allows it.
- **Report:** the absolute path of the WhatsApp copy, its size and length, the master's path and the cover's path. If the music needs credit, also the path of `out/<slug>_credits.txt` and its text; if it's copyrighted, the warning.
- **Changes later:** edit `video.json` and run `preview`/`render` again. Only the changed scenes get a new voice.

## Rules

- **Privacy:** edge-tts sends the narration text to Microsoft's speech service (free, no key). Say so once when the content is personal.
- **No git:** projects, audio and videos stay in `projects_dir` and never go into a repo.
- **Engine changes:**
  - Add new elements to `engine/src/Video.tsx` and to `reference/elements.md`; scene effects and their elements live in `engine/src/fx.tsx`.
  - `PAD`/`TAIL` exist in both `Video.tsx` and `make.py`: change them together.
