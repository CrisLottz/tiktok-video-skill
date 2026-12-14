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
{"say": "Lo que dice la voz.", "items": [ ... ], "voice": "optional override", "rate": "optional", "palette": ["#111", "#333"], "transition": "none"}
```

- One audio file per scene, so a scene lasts exactly as long as its narration (+0.35 s; the last one +2 s).
- `voice` per scene allows a dialogue between two voices.
- **Motion (on by default):** the content whips in with motion blur while the background crossfades, the whole scene slowly pushes in, and `big`/`stamp` elements land with a short punch (the stamp also shakes). `"transition": "none"` on a scene makes a hard cut into it. Scene lengths and cue timing are the same with or without motion.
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
- a whoosh on every whip transition.

Headings, titles and notes are silent. Two effects never sound closer than ~130 ms, and nothing sounds right around a scene change, so elements that appear together make one sound. Any element can override its sound with `"sfx": "pop" | "tick" | "thud" | "whoosh" | "none"`.

**First frame and thumbnail:** the elements of **scene 1** with no `at` (or `at: 0`) are already in place on frame 0, without the entrance animation or sound. That frame is what WhatsApp shows in the chat before the video plays, and what platforms use when nobody picks a cover. So open scene 1 with the hook visual (`title` plus `booklet`/`emoji`/`big`) and no `at`; let the rest pop in with the voice. If every element of scene 1 has an `at`, the first one is shown from frame 0 anyway (without its entrance or sound) and `make.py` prints a warning. The separate thumbnail (`out/<slug>_cover.png`/`.jpg`) shows scene 1 fully built (or `cover`), centered, without captions, progress bar or scene counter.

**Background music:** `make.py` measures the loudness of the track and of the voice and sets the music 16 dB under the voice while it speaks and 8 dB under it in pauses longer than ~0.6 s and in the ending. It ducks fast before the voice comes in and rises slowly; it fades in over 0.5 s and out over 1.5 s. A track shorter than the video loops with a 1 s crossfade. The same project always gets the same track of its mood.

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

## Recipes that work

- **Hook scene:** `flag` + `title` + `chip` at "TikTok" + `note` "🤖 narrado por la asistente de Alex".
- **Goals list:** `heading` + 5 `card`s at "uno", "dos", "tres"…; the key one with `accent: "pink"`.
- **Myth vs fact:** `stamp` "❌ «the myth»" + two `bar`s (typical value vs the real one) + `card` with the conclusion.
- **Cost shock:** `card`s for the cause, `big` in red for the number, `card` with `accent: "red"` for the consequence.
- **Timeline:** `heading` + 3–4 `step`s, the goal with `gold: true`.
- **Pros/cons:** `card`s with ✅/❌ emojis; the recommended option with `accent: "green"`.
- **Closing:** a call to action as `big` (size ~84) + `note` with the caveat.
