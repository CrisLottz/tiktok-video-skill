<p align="center">
  <img src="docs/brand/tiktok-video-skill_logo_512.png" alt="The tiktok-video-skill logo: a striped phone with a voice on both sides and an eye on its screen" width="140">
</p>

<h1 align="center">tiktok-video-skill</h1>

<p align="center">
  <b>An agent skill for vertical explainer videos.</b><br>
  Your agent writes the script; the video comes out with a narrator, word-by-word captions<br>
  and visuals that appear on the word that names them.
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCrisLottz%2Ftiktok-video-skill%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&prefix=v&label=version&style=flat-square&color=8C1D33"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/CrisLottz/tiktok-video-skill?label=license&style=flat-square&color=8C1D33"></a>
  <img alt="renders: on your PC, free" src="https://img.shields.io/badge/renders-on%20your%20PC%2C%20free-8C1D33?style=flat-square">
</p>

<p align="center">
  <a href="https://www.agensi.io/skills/tiktok-style-explainer-video-maker"><img alt="Agensi: listed" src="https://img.shields.io/badge/Agensi-listed-8C1D33?style=flat-square"></a>
  <a href="https://www.skills.sh/crislottz/tiktok-video-skill/tiktok-video"><img alt="skills.sh: listed" src="https://img.shields.io/badge/skills.sh-listed-8C1D33?style=flat-square"></a>
  <a href="https://www.aitmpl.com/component/skills/video/tiktok-video"><img alt="aitmpl: listed" src="https://img.shields.io/badge/aitmpl-listed-8C1D33?style=flat-square"></a>
  <a href="https://www.skillsdirectory.com/skills/crislottz-tiktok-video"><img alt="Skills Directory: listed" src="https://img.shields.io/badge/Skills%20Directory-listed-8C1D33?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://www.remotion.dev"><img alt="Remotion" src="https://img.shields.io/badge/Remotion-2A2E35?style=for-the-badge"></a>
  <a href="https://react.dev"><img alt="React" src="https://img.shields.io/badge/React-2A2E35?style=for-the-badge&logo=react&logoColor=ECE7DC"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-2A2E35?style=for-the-badge&logo=typescript&logoColor=ECE7DC"></a>
  <img alt="WebGL" src="https://img.shields.io/badge/WebGL-2A2E35?style=for-the-badge&logo=webgl&logoColor=ECE7DC">
  <br>
  <a href="https://github.com/rany2/edge-tts"><img alt="edge-tts" src="https://img.shields.io/badge/edge--tts-2A2E35?style=for-the-badge"></a>
  <a href="https://www.python.org"><img alt="Python" src="https://img.shields.io/badge/Python-2A2E35?style=for-the-badge&logo=python&logoColor=ECE7DC"></a>
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-2A2E35?style=for-the-badge&logo=nodedotjs&logoColor=ECE7DC"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#use">Use</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#good-to-know">Good to know</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <b>English</b> · <a href="README.es.md">Español</a>
</p>

An agent skill that turns an explanation into a **vertical TikTok-style video**: a neural TTS narrator, word-by-word captions, and cards, numbers, bars and timelines that pop in on the exact word the narrator says. Everything renders locally with [Remotion](https://www.remotion.dev/), and you also get a copy small enough to send on WhatsApp.

You ask your agent ("explain our moving plan in a TikTok", "make a 1-minute video on why P@ssw0rd! is a bad password"). It writes the script, shows it to you, builds a `video.json`, checks a still of every scene and renders.

<p align="center">
  <a href="https://github.com/CrisLottz/tiktok-video-skill/releases/download/demo-v1/demo_passwords_en.mp4"><img src="docs/en/demo.gif" width="200" alt="Animated preview: the hook and the leaked-password count popping in"></a>
  <img src="docs/en/scene3.jpg" width="200" alt="Cards popping in as the narrator names them">
  <img src="docs/en/scene4.jpg" width="200" alt="Two bars comparing the time to crack each password">
  <img src="docs/en/scene5.jpg" width="200" alt="Timeline with the three steps">
</p>

<p align="center"><b><a href="https://github.com/CrisLottz/tiktok-video-skill/releases/download/demo-v1/demo_passwords_en.mp4">▶ Watch the demo with sound</a></b> (44 s, MP4)<br><sub>Made from <a href="skills/tiktok-video/examples/demo_passwords_en.json"><code>examples/demo_passwords_en.json</code></a>: voice <code>en-US-AvaMultilingualNeural</code>, music from the <code>tech</code> mood.</sub></p>

## Why it holds attention

- **Hook in the first sentence**, and a progress bar at the top so viewers see it's short.
- **Captions in chunks of up to 4 words**, breaking at punctuation, with the spoken word highlighted. Many people watch on mute.
- **Visuals synced to the narration:** every element has an `at` word and appears the moment the voice says it. The engine checks that the word is actually spoken before rendering.
- **One idea per scene**, 6–10 scenes, 45–160 s in total.
- **Motion and sound:** content whips between scenes with motion blur, scenes slowly push in, and every element lands with a soft synthesized sound (pop, tick, thud, whoosh) mixed well below the voice.
- **Scene effects for videos that should be felt, not just read:** WebGL shaders and overlays drawn on the GPU (closed-eye geometry, a dissolving figure, a red panic tunnel, darkness, a light switching on) and a heartbeat you hear, with an ECG monitor that shows every beat, early ones included.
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

- **No code per video.** A video is a JSON file: what the narrator says in each scene, plus the elements to show. Available elements: heading, title, card, chip, stamp, big number, bar, progress, timeline step, CSS flag, booklet, emoji, image, note, row, heart monitor and clock, plus scene effects ([full catalog](skills/tiktok-video/reference/elements.md)).
- **Incremental.** Only scenes whose text, voice or speed changed are synthesized again.
- **Gentle on your machine.** It renders with 2 threads: about 3 minutes of render per minute of video on a 6-core desktop CPU.

```json
{
  "voice": "en-US-AvaMultilingualNeural",
  "brand": "Security, explained",
  "music": {"mood": "tech"},
  "scenes": [
    {
      "say": "Eight random characters fall in about seventeen hours. Five random words hold out for about nine years.",
      "items": [
        {"type": "heading", "text": "Length wins"},
        {"type": "bar", "label": "8 random characters", "value": "≈ 17 hours", "pct": 30, "color": "red", "at": "eight"},
        {"type": "bar", "label": "5 random words", "value": "≈ 9 years", "pct": 96, "color": "green", "at": "five"}
      ]
    }
  ]
}
```

## Install

Requirements:
- [Node.js](https://nodejs.org/) 18+ and Python 3.10+ on `PATH`.
- Internet, for the voices and the first download of each music track.
- Tested on Windows 11; Linux and macOS use the same code paths.

**As a Claude Code plugin:**

```
/plugin marketplace add CrisLottz/tiktok-video-skill
/plugin install tiktok-video@tiktok-video-skill
```

**With the [skills CLI](https://skills.sh)**, for other agents that read `SKILL.md` skills:

```
npx skills add CrisLottz/tiktok-video-skill
```

**Or by hand.** Clone the repo and link `skills/tiktok-video` into your agent's skills folder, e.g. `~/.claude/skills/tiktok-video` (a junction on Windows: `New-Item -ItemType Junction`).

**The first run sets itself up** (`make.py setup`, ~3 min). Everything goes to `%LOCALAPPDATA%\tiktok-video` (Windows) or `~/.local/share/tiktok-video`, never into the repo.

### What it installs, sends and downloads

- **Installs, once:**
  - a Python venv with `edge-tts` 7.4.2 and `mutagen` 1.48.1, from PyPI;
  - the Remotion engine from npm, with `npm ci`, so exactly the versions in [`engine/package-lock.json`](skills/tiktok-video/engine/package-lock.json);
  - Chrome Headless Shell, which Remotion downloads the first time it renders.
- **Sends:** the narration text, to Microsoft's online read-aloud service (edge-tts), to make the voice. `make.py` sends nothing else: it has no telemetry and needs no API keys or accounts.
- **Downloads:** each music track from this repo's [`music-v1` release](https://github.com/CrisLottz/tiktok-video-skill/releases/tag/music-v1) the first time a video uses it (or all at once with `make.py music fetch`), checked against the SHA-256 in [`music/catalog.json`](skills/tiktok-video/music/catalog.json).
- **Writes:** your videos to `projects_dir` (default `~/Videos/tiktok-video/`), outside the repo.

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
python skills/tiktok-video/scripts/make.py music fetch           # download the whole catalog now (~85 MB)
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

## More projects

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/app-walkthrough-skill"><img src="https://raw.githubusercontent.com/CrisLottz/app-walkthrough-skill/main/docs/brand/app-walkthrough-skill_social_preview.jpg" alt="App Walkthrough Skill"></a><br>
      <a href="https://github.com/CrisLottz/app-walkthrough-skill"><b>App Walkthrough Skill</b></a><br>
      Your AI agent records a narrated demo video of your web app.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/homo-discens"><img src="https://raw.githubusercontent.com/CrisLottz/homo-discens/main/docs/brand/homo-discens_social_preview.jpg" alt="Homo Discens"></a><br>
      <a href="https://github.com/CrisLottz/homo-discens"><b>Homo Discens</b></a><br>
      Answer about twenty questions and see everything you know grow out of a human body.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/vaultscapes"><img src="https://raw.githubusercontent.com/CrisLottz/vaultscapes/main/docs/brand/vaultscapes_social_preview.jpg" alt="Vaultscapes"></a><br>
      <a href="https://github.com/CrisLottz/vaultscapes"><b>Vaultscapes</b></a><br>
      Your Obsidian vault as a galaxy, a brain or a synoptic chart.
    </td>
  </tr>
</table>

## License

MIT © CrisLottz
