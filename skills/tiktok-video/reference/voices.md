# Voices (edge-tts, Microsoft neural, free, no key)

Full list: `<data folder>/venv/Scripts/edge-tts --list-voices` (Linux/macOS: `<data folder>/venv/bin/edge-tts --list-voices`). Checked December 2026.

## Offer these first (unless the user configured `voices`)

| Voice | Accent | Notes |
|---|---|---|
| `es-MX-DaliaNeural` | Mexico, female | Closest to the TikTok narrator voice. Works well at `+18%`. |
| `es-MX-JorgeNeural` | Mexico, male | Clear and neutral. |
| `es-ES-AlvaroNeural` | Spain, male | Castilian; good when the viewer is in Spain. |
| `es-ES-ElviraNeural` | Spain, female | Castilian. |
| `es-NI-YolandaNeural` / `es-NI-FedericoNeural` | Nicaragua, female / male | Central American accent. Still write the script with "tú": TTS voices sound odd with voseo. |
| `es-US-PalomaNeural` / `es-US-AlonsoNeural` | US Spanish, female / male | Neutral Latin American. |

Other Spanish voices exist for AR, BO, CL, CO, CR, CU, DO, EC, GQ, GT, HN, PA, PE, PR, PY, SV, UY and VE, one female and one male each (e.g. `es-AR-ElenaNeural`, `es-CO-SalomeNeural`).

## English

| Voice | Notes |
|---|---|
| `en-US-AvaMultilingualNeural` / `en-US-AndrewMultilingualNeural` | Most natural; also read Spanish with an English accent. |
| `en-US-EmmaMultilingualNeural` / `en-US-BrianMultilingualNeural` | Same family. |
| `en-US-JennyNeural` / `en-US-GuyNeural` / `en-US-AriaNeural` / `en-US-ChristopherNeural` | Classic assistant voices. |

## Not available

- **Loquendo:** discontinued proprietary software that only exists as pirated copies. Don't download or use it. The funny effect comes better from the script than from the voice.
- **The exact TikTok voice** (the one in the app's text-to-speech) belongs to TikTok and has no official API.
- Windows' built-in SAPI voices usually lack Spanish unless a language pack adds one, and sound far more robotic.
