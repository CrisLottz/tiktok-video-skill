# tiktok-video-skill

An agent skill that turns an explanation into a **vertical TikTok-style video**: a neural TTS narrator, word-by-word captions, and cards, numbers, bars and timelines that pop in on the exact word the narrator says. Everything renders locally with [Remotion](https://www.remotion.dev/), and you also get a copy small enough to send on WhatsApp.

You ask your agent ("explain our moving plan in a TikTok", "make a 1-minute video on what a VLAN is"). It writes the script, shows it to you, builds a `video.json`, checks a still of every scene and renders.

<p align="center">
  <img src="docs/scene1.jpg" width="200" alt="Hook scene with title and chip">
  <img src="docs/scene2.jpg" width="200" alt="Cards popping in as they are named">
  <img src="docs/scene3.jpg" width="200" alt="Timeline scene">
  <img src="docs/scene4.jpg" width="200" alt="Bars and closing question">
</p>

<p align="center"><sub>Stills from <code>examples/demo_vlan.json</code> (Spanish narration, 39 s).</sub></p>

## Why it holds attention

- **Hook in the first sentence**, and a progress bar at the top so viewers see it's short.
- **Captions in chunks of up to 4 words**, breaking at punctuation, with the spoken word highlighted. Many people watch on mute.
- **Visuals synced to the narration:** every element has an `at` word and appears the moment the voice says it. The engine checks that the word is actually spoken before rendering.
- **One idea per scene**, 6–10 scenes, 45–160 s in total.
- **Motion and sound:** content whips between scenes with motion blur, scenes slowly push in, and every element lands with a soft synthesized sound (pop, tick, thud, whoosh) mixed well below the voice.
- **Background music that fits the topic,** ducked under the voice and rising a little in the pauses. Real recordings, free to use: public-domain classical and CC0 lo-fi, plus a `meme` collection of the songs every reel uses for ironic videos. You choose the mood (or the agent picks it from the topic); the level is set by measuring the track and the voice.

## How it works

```
video.json ──► tts.py (edge-tts) ──► audio per scene + timing of every word
                                          │
                                          ▼
              Remotion engine (React) ──► one still per scene for review ──► full render
                                                                                  │
                                                                                  ▼
                                                  master MP4 (TikTok/IG/YouTube) + WhatsApp copy ≤ 16 MB
```

- **No code per video.** A video is a JSON file: what the narrator says in each scene, plus the elements to show. Available elements: heading, title, card, chip, stamp, big number, bar, progress, timeline step, CSS flag, booklet, emoji, image, note and row ([full catalog](skills/tiktok-video/reference/elements.md)).
- **Incremental.** Only scenes whose text, voice or speed changed are synthesized again.
- **Gentle on your machine.** It renders with 2 threads: about 3 minutes of render per minute of video on a 6-core desktop CPU.

```json
{
  "voice": "es-MX-DaliaNeural",
  "brand": "Redes en 30 s",
  "scenes": [
    {
      "say": "Sin VLANs harían falta tres switches. Con VLANs basta uno.",
      "items": [
        {"type": "bar", "label": "Sin VLANs", "value": "3 switches", "pct": 90, "color": "red", "at": "tres"},
        {"type": "bar", "label": "Con VLANs", "value": "1 switch", "pct": 32, "color": "green", "at": "uno"}
      ]
    }
  ]
}
```

## Install

Requirements:
- [Node.js](https://nodejs.org/) 18+ and Python 3.10+ on `PATH`.
- Internet, for the voices.
- Tested on Windows 11; Linux and macOS use the same code paths.

**As a Claude Code plugin:**

```
/plugin marketplace add CrisLottz/tiktok-video-skill
/plugin install tiktok-video@tiktok-video-skill
```

**Or by hand.** Clone the repo and link `skills/tiktok-video` into your agent's skills folder, e.g. `~/.claude/skills/tiktok-video` (a junction on Windows: `New-Item -ItemType Junction`).

**The first run sets itself up** (`make.py setup`, ~3 min):
- a Python venv with edge-tts;
- the Remotion engine and Chrome Headless Shell.

They go to `%LOCALAPPDATA%\tiktok-video` (Windows) or `~/.local/share/tiktok-video`, never into the repo.

## Use

Ask your agent for a TikTok-style video about anything. It will ask which voice to use (see the [voice catalog](skills/tiktok-video/reference/voices.md)) and show you the script before generating.

You can also drive it yourself:

```
python skills/tiktok-video/scripts/make.py new my_topic        # project folder + skeleton video.json
python skills/tiktok-video/scripts/make.py voices my_topic es-MX-DaliaNeural,es-ES-AlvaroNeural
python skills/tiktok-video/scripts/make.py preview my_topic    # audio + cue check + one still per scene
python skills/tiktok-video/scripts/make.py studio my_topic     # live preview in the browser while you edit
python skills/tiktok-video/scripts/make.py draft my_topic      # quick half-size video
python skills/tiktok-video/scripts/make.py render my_topic     # master + WhatsApp copy + cover
```

Preferences (`make.py config <key> <value>`):

| Key | What it does | Default |
|---|---|---|
| `projects_dir` | Where projects go | `~/Videos/tiktok-video` |
| `narrator` | Who the narrator is ("Alex's assistant") | neutral narrator |
| `voices` | Voices offered first | Dalia, Jorge, Álvaro |
| `music_dir` | The music library, one folder per mood or collection | `<data folder>/music` |

### Preview while you edit

- **`make.py studio my_topic`** opens [Remotion Studio](https://www.remotion.dev/docs/studio), a web app that runs on your computer, in your browser at `http://localhost:3000`.
  - Play, scrub frame by frame, and look at the video and the cover.
  - Each time you save `video.json`, only the changed scenes get a new voice, and the preview updates in place.
  - It also prints an address for a phone or tablet on the same Wi-Fi.
  - It's not a platform or an upload: nothing leaves your machine except the narration text sent to the TTS service.
- **`make.py draft my_topic`** renders a half-size video (540×960) in about a third of the time of a full render. Use it to check pacing and sound on the phone you'll watch it on.

### Narrator avatar (optional)

`"avatar": true` adds a small screen-faced robot under the captions.
- Its mouth follows the narration: each scene's audio is analyzed per frame and calibrated to that scene's loudness, so it closes between syllables and in pauses.
- It blinks and bobs, continuously across scene cuts.
- It's off by default: most explainers read better without it.
- On TikTok, the description text can cover the bottom of the screen where it sits.

### Thumbnail

Every render also writes `out/<slug>_cover.jpg` (and `.png`): scene 1 fully built, centered, with no captions. Upload it as the cover where the platform lets you (Instagram Reels lets you add a cover from your gallery).

Where there is no upload, the video's first frame does the job. The elements of scene 1 that have no `at` are already in place on frame 0, without animation. That frame is what WhatsApp shows in the chat before the video plays, and what a platform picks when you don't choose a cover.

### Background music

Real recordings that are free to use, by mood. No AI music, and no corporate stock tracks.

| Mood | What's in it | For |
|---|---|---|
| `chill` | calm lo-fi beats, Bach's Goldberg Aria, a gentle Chopin waltz | plans, how-tos (default) |
| `tech` | lo-fi with a steady pulse, Bach's running counterpoint | tech, science, tutorials |
| `emotional` | Chopin nocturnes, sad lo-fi | personal, farewells, health |
| `upbeat` | happy lo-fi, the Minute Waltz, Mendelssohn's *Italian* | motivation, goals, sport |
| `mystery` | Chopin preludes, Borodin's steppes, dark lo-fi | curious facts, history, space |
| `meme` | the songs every reel uses: *Monkeys Spinning Monkeys*, *Sneaky Snitch*, *Investigations*, the elevator music, *In the Hall of the Mountain King*, phonk… | ironic or parody videos, only when you ask |

```
python skills/tiktok-video/scripts/make.py music                 # moods and collections, track counts
python skills/tiktok-video/scripts/make.py music meme            # the tracks of one, with what each fits
python skills/tiktok-video/scripts/make.py music fetch           # download the whole catalog now (~90 MB)
python skills/tiktok-video/scripts/make.py music add chill ~/Downloads/track.mp3
python skills/tiktok-video/scripts/make.py music add my_game_ost ~/Music/ost/*.mp3 --copyrighted
```

- **Where the files are:** not in git. They're assets of the repo's [`music-v1` release](https://github.com/CrisLottz/tiktok-video-skill/releases/tag/music-v1), listed in [`music/catalog.json`](skills/tiktok-video/music/catalog.json). `make.py` downloads a track the first time a video uses it (2–3 MB, checked against its SHA-256).
- **Processing:** each track is trimmed to at most 150 s and loudness-normalized (-18 LUFS, loudness range 7 LU), so a crescendo doesn't drown the narrator. The level under the voice is then set per video.
- **Choosing a track:** the same project always gets the same track of its mood. Set `"track"` in `video.json` to an id or part of a name to choose one.
- **Your own tracks:** add them to a mood, or make a collection of your own that's used only when you ask for it by name. Mark it `--copyrighted` (e.g. a game soundtrack you own) and every render warns that the video can be muted or claimed if you post it.

**Licenses.** The composer being dead isn't enough: a Chopin piece is in the public domain, but each *recording* has its own rights, and a random recording can still get your video claimed. These recordings were released for free use:

| Source | Used for | License | Credit needed |
|---|---|---|---|
| [Musopen](https://musopen.org) recordings on [Internet Archive](https://archive.org/details/MusopenCollectionAsFlac) | classical | Public Domain Mark 1.0 / CC0 1.0 | no |
| [HoliznaCC0](https://freemusicarchive.org/music/holiznacc0/), *Public Domain Lofi* and phonk | lo-fi, phonk | CC0 1.0 | no |
| [Kevin MacLeod](https://incompetech.com) | most of `meme` | CC BY 4.0 | **yes** |

With a CC BY track, `render` writes the credit to `out/<slug>_credits.txt`; paste it into the post description. Per-track sources: [`music/CREDITS.md`](skills/tiktok-video/music/CREDITS.md).

## Good to know

- **Voices:** [edge-tts](https://github.com/rany2/edge-tts) uses Microsoft Edge's online read-aloud service. It's free and needs no key, but the narration text is sent to Microsoft, and it isn't an official API. For commercial work, consider a licensed TTS.
- **Remotion license:** Remotion is free for individuals, non-profits and companies with up to 3 employees. Larger companies need a [Remotion company license](https://www.remotion.dev/license).
- **Flag emojis** render as letters on Windows, so flags are drawn with CSS (`flag` element).
- **Roadmap:** see the [issues](https://github.com/CrisLottz/tiktok-video-skill/issues). Next: narrating with your own recorded voice.

## En español

Skill para agentes de IA que convierte una explicación en un **video vertical estilo TikTok**. Tiene:
- narradora con voz neural;
- subtítulos palabra por palabra;
- tarjetas, números y líneas de tiempo que aparecen justo cuando la voz los menciona.

Todo se renderiza en tu PC con Remotion, y además sale una copia de menos de 16 MB para mandarla por WhatsApp.

Le pides a tu agente «explícale el plan en un TikTok». Escribe el guion y te lo enseña, arma el `video.json`, revisa una foto de cada escena y renderiza. Te pregunta qué voz usar cada vez; las voces en español incluyen acentos de México, España, Nicaragua y más.

## License

MIT © CrisLottz
