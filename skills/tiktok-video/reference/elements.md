# video.json: format and element catalog

One file per video, in the project folder (`<projects_dir>/<YYYY-MM-DD>_<slug>/video.json`). Working examples: `examples/demo_passwords_en.json` and `examples/demo_passwords_es.json` (the same 6-scene video in English and Spanish, with most elements).

## Top level

| Key | Required | What it does |
|---|---|---|
| `voice` | yes | edge-tts voice, e.g. `es-MX-DaliaNeural` (see `voices.md`). **Ask the user; never pick one silently.** |
| `rate` | no | Speed, default `+18%` (TikTok pace). `+0%` normal, `+25%` fast. |
| `brand` | no | Text of the chip in the header, e.g. `"El plan de Alex"`. Without it only `N/total` shows. |
| `brandFlag` | no | Flag in that chip: `{"stripes": ["#c60b1e", "#ffc400", "#c60b1e"], "weights": [1, 2, 1]}`. |
| `display` | no | How a spoken word is shown in the captions: `{"equisde": "XD"}`. Keys are matched without accents or case. |
| `palettes` | no | List of `[top, bottom]` gradient colors, cycled per scene. Default: 9 dark purple/blue/teal/red palettes. |
| `captions` | no | `false` hides the word-by-word captions. |
| `motion` | no | `false` turns off all motion: transitions, slow push-in and the punch on `big`/`stamp`. On by default. |
| `sfx` | no | `false` turns off the sound effects. On by default. |
| `music` | no | Background music. `{"mood": "chill"}` picks a track of that mood (`chill`, `tech`, `emotional`, `upbeat`, `mystery`), of `meme`, or of one of the user's own collections. Add `"track": "sneaky"` to choose one by id or part of its name (without `mood`, it searches the whole library). `{"file": "path"}` uses a given file (relative to the project); `false` turns it off. Add `"volume_db": -3` (or `+3`) to adjust. Default: `chill`. |
| `cover` | no | A custom thumbnail: `{"items": [...], "palette": ["#111", "#333"]}`. Without it, the thumbnail is scene 1 with every element in place. |
| `avatar` | no | **Only when the user asks for it.** `true` adds a small robot narrator under the captions whose mouth follows the voice; `{"color": "pink"}` changes its accent color (default yellow). A scene with `"avatar": false` hides it. |
| `scenes` | yes | List of scenes, in order. |

## Scene

```json
{"say": "Lo que dice la voz.", "items": [ ... ], "fx": [ ... ], "voice": "optional override", "rate": "optional", "palette": ["#111", "#333"], "transition": "none"}
```

- One audio file per scene, so a scene lasts exactly as long as its narration (+0.35 s; the last one +2 s).
- `voice` per scene allows a dialogue between two voices.
- **Motion (on by default):** the content whips in with motion blur while the background crossfades, the whole scene slowly pushes in, and `big`/`stamp` elements land with a short punch (the stamp also shakes). `"transition": "none"` on a scene makes a hard cut into it. Scene lengths and cue timing are the same with or without motion.
- `fx` (optional): full-frame effects that put the viewer inside the experience: see [Scene effects](#scene-effects-fx).
- The visual area runs from y=230 to y=1400; captions sit at y≈1450. About 5 cards or 4 steps fit; more overflows into the captions (check the stills).

## `at`: when an element appears

- Omitted → at the start of the scene.
- `"palabra"` → the moment the voice says that word in this scene. Accent- and case-insensitive, punctuation ignored.
- `"palabra#2"` → the second time it's said.
- A number → seconds from the start of the scene.
- Use words the voice really says, as it says them: numbers come back as written in `say` (`"2027"`, `"800"`), while words like `ochocientos` stay words. `make.py` stops with the scene's word list if an `at` isn't spoken.

## Elements

**Sound effects (on by default):** each element that appears gets a soft sound, synthesized by `scripts/sfx.py` (no samples, no licenses) and mixed far below the voice:
- a pop (three variants that alternate) for cards, chips, steps, bars, flags, emojis, booklets and images;
- a glassy tick for `big`;
- a low thud for `stamp`;
- a whoosh on every whip transition;
- a soft "lub-dub" on every beat of a `heartbeat` effect (never dropped; see below).

Headings, titles and notes are silent. Two effects never sound closer than ~130 ms, and nothing sounds right around a scene change, so elements that appear together make one sound. Any element can override its sound with `"sfx": "pop" | "tick" | "thud" | "whoosh" | "none"`.

**First frame and thumbnail:** the elements of **scene 1** with no `at` (or `at: 0`) are already in place on frame 0, without the entrance animation or sound. That frame is what WhatsApp shows in the chat before the video plays, and what platforms use when nobody picks a cover. So open scene 1 with the hook visual (`title` plus `booklet`/`emoji`/`big`) and no `at`; let the rest pop in with the voice. If every element of scene 1 has an `at`, the first one is shown from frame 0 anyway (without its entrance or sound) and `make.py` prints a warning. The separate thumbnail (`out/<slug>_cover.png`/`.jpg`) shows scene 1 fully built (or `cover`), centered, without captions, progress bar or scene counter.

**Background music:** `make.py` measures the loudness of the track and of the voice and sets the music 17.5 dB under the voice while it speaks and 9.5 dB under it in pauses longer than ~0.6 s and in the ending. It ducks fast before the voice comes in and rises slowly; it fades in over 0.5 s and out over 1.5 s. A track shorter than the video loops with a 1 s crossfade. The same project always gets the same track of its mood.

Colors accept short names (`yellow`, `pink`, `red`, `green`, `blue`, `white`) or any CSS color. `size` overrides the font size in px wherever it appears.

| `type` | Fields | Looks like |
|---|---|---|
| `heading` | `text`, `color?` | Big yellow title at the top of the content (left-aligned). |
| `title` | `text`, `size?` (104) | Huge white centered title; for the opening scene. |
| `card` | `text`, `emoji?`, `accent?` (tint name or CSS), `big?` | Rounded translucent card with emoji. The workhorse. |
| `chip` | `text`, `color?` (pink), `tilt?` (-3) | Tilted pill; for a punchline ("explicado en TikTok XD"). |
| `stamp` | `text`, `color?` (pink), `tilt?` (-4) | Outlined rotated stamp; for "❌ the myth". |
| `big` | `text`, `color?` (yellow), `size?` (140) | One huge number or phrase: `−€800/mes`, `≈ €2.850`. |
| `bar` | `label`, `value`, `pct`, `color?` | Horizontal bar that grows to `pct`; use two for a comparison. |
| `progress` | `label`, `pct` | Green→yellow progress bar ("a muy poco de la meta"). |
| `step` | `year`, `text`, `gold?` | Timeline node; consecutive steps join with a line, the last one closes it. |
| `flag` | `stripes`, `weights?`, `vertical?`, `size?` (220) | Flag drawn with CSS. **Use it instead of flag emojis**: Windows draws those as letters. |
| `booklet` | `top`, `emoji`, `name`, `sub`, `color?`, `ink?` | Passport/booklet cover (Spanish passport red: `color: "#7a1424"`). |
| `emoji` | `char`, `size?` (200) | One huge emoji. |
| `image` | `src` (path inside `<project>/public/`), `width?`, `radius?` | A picture or screenshot; copy the file into `public/` first. |
| `note` | `text`, `size?` (34) | Small grey centered line: disclaimers, sources ("Se confirmará con un abogado"). |
| `row` | `items` (list of elements), `center?` | Puts several small cards/chips side by side, wrapping; each child has its own `at`. |
| `spacer` | `h` (40) | Vertical gap. |
| `pulse` | `bpm?`, `skips?`, `label?` (ECG), `unit?` (BPM), `width?` (900), `height?` (300), `window?` (3) | A heart monitor: an ECG trace scrolling in real time and the beats per minute, turning red above 100. Without `bpm` it follows the scene's `heartbeat` effect, so the trace, the sound and the thump share one rhythm. A skipped beat draws as an early beat (no P wave, wide QRS) followed by a pause. |
| `clock` | `size?` (300), `slow?` (0.15), `over?` (6), `speedup?` (8) | An analog clock whose second hand starts fast and slows to `slow`× its speed over `over` seconds: time stretching. |

## Scene effects (`fx`)

Effects are not elements: they cover the whole frame and set a mood, for videos that should let the viewer feel something (an experience, a symptom, a place) rather than only read about it. A scene can stack several.

```json
"fx": [
  {"type": "kluver", "form": 0, "at": "figuras", "until": "gusanos", "fadeOut": 1.5},
  {"type": "kluver", "form": 1, "at": "gusanos"},
  {"type": "heartbeat", "bpm": [90, 130], "skips": [12]}
]
```

Common fields:

| Field | Default | What it does |
|---|---|---|
| `type` | | One of the types below. |
| `at` | start of the scene | When it starts: a spoken word, `"word#2"` or seconds, as for elements. |
| `until` | end of the scene | When it ends; it fades out from there. |
| `fade` | 1 s | Fade-in in seconds; `0` cuts in. An effect with no `at` has no fade, so it is there from the scene's first frame. |
| `fadeOut` | 0.6 s | Fade-out after `until`; `0` cuts (e.g. darkness ending when a light turns on). |
| `intensity` | 1 | 0–1, scales the whole effect. |
| `layer` | `back` for shaders, `front` for the rest | `back` draws over the gradient and under the content; `front` draws over the content and under the captions. |

| `type` | Own fields | What it shows |
|---|---|---|
| `kluver` | `form` (0), `brightness` (1) | Closed-eye geometry in the dark: the Klüver form constants (spirals, tunnels, lattices) that come from the retina-to-cortex map. `form` 0 = soft spirals and rings, 1 = chains of glowing polygons crawling along a spiral. Dim and patchy on purpose: "there and not there". |
| `dissolve` | | A glowing head-and-shoulders figure whose edges erode into sparks over the effect's length, over faint geometry: losing the sense of where the body ends. Leave room for it (a `spacer` of ~650 px under the heading). |
| `panic` | `speed` (0.5) | A red tunnel rushing toward the viewer, with a vignette that tightens on each beat of a `heartbeat` effect in the same scene. |
| `snow` | | A dark room: near-black grey with moving visual snow. |
| `dark` | `amount` (0.96) | Darkness closing in over the content from the edges. |
| `flash` | `color` (`#fffbe8`), `decay` (9 frames) | A light switching on: a full-frame flash that decays. Pair it with `"fadeOut": 0` on the effects that should vanish at the same word. |
| `heartbeat` | `bpm` (75, or `[from, to]` to ramp), `skips` (beat indexes), `volume` (1), `sound`, `vignette`, `thump` | A heartbeat the viewer hears and feels: a "lub-dub" on every beat, a red vignette pulse and a small thump of the content. Each index in `skips` becomes an early, weak beat, then a pause and a strong beat (an extrasystole). `"sound": false`, `"vignette": false` or `"thump": false` turn a part off. |
| `hop` | `rate` (1.8 hops/s) | The content bounces in small jumps and sways, as if the viewer were walking in circles. |

- Shaders (`kluver`, `dissolve`, `panic`, `snow`) are drawn with WebGL on the GPU. If the render fails with a WebGL error on a machine without a usable GPU, set the environment variable `TIKTOK_VIDEO_GL=swangle` (software, slower).
- Every effect is computed from the frame number, so stills, drafts and renders all show the same image at the same moment.
- Scene 1's effects without `at` are on in frame 0 and in the cover.
- Effects compete with text: keep cards short in an effect scene, give them a dark `accent` (`"rgba(0,0,0,0.55)"`) and check the stills.

## Recipes that work

- **Hook scene:** `flag` + `title` + `chip` at "TikTok" + `note` "🤖 narrado por la asistente de Alex".
- **Goals list:** `heading` + 5 `card`s at "uno", "dos", "tres"…; the key one with `accent: "pink"`.
- **Myth vs fact:** `stamp` "❌ «the myth»" + two `bar`s (typical value vs the real one) + `card` with the conclusion.
- **Cost shock:** `card`s for the cause, `big` in red for the number, `card` with `accent: "red"` for the consequence.
- **Timeline:** `heading` + 3–4 `step`s, the goal with `gold: true`.
- **Pros/cons:** `card`s with ✅/❌ emojis; the recommended option with `accent: "green"`.
- **Closing:** a call to action as `big` (size ~84) + `note` with the caveat.
- **An experience from the inside:** `snow` + `dark` for the room, `kluver` for what is seen with the eyes closed, `panic` + `heartbeat` + a `pulse` monitor for fear, then `flash` at "luz" with a bright palette for the relief.
