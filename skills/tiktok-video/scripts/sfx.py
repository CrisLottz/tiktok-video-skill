"""Sound effects for the videos, synthesized from scratch (standard library only): no samples, no licenses.

  python sfx.py <folder>    writes pop1-3.wav, tick.wav, thud.wav, whoosh.wav and heart.wav (48 kHz mono)

They are deliberately soft and short: the engine mixes them well below the narration.
"""
import math
import random
import struct
import sys
import wave
from pathlib import Path

SR = 48000
VERSION = "2"  # bump when a sound changes, so make.py regenerates them


def write(path, x, peak=0.5):
    top = max(1e-9, max(abs(v) for v in x))
    fade = int(0.005 * SR)  # 5 ms fade-out to avoid a click
    for i in range(1, fade + 1):
        x[-i] *= i / fade
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1.0, min(1.0, v * peak / top)) * 32767)) for v in x))


def lowpass(x, cutoff):
    """One-pole low-pass; `cutoff` is a number or a function of the sample index."""
    y, out = 0.0, []
    for i, v in enumerate(x):
        fc = cutoff(i) if callable(cutoff) else cutoff
        y += (1 - math.exp(-2 * math.pi * fc / SR)) * (v - y)
        out.append(y)
    return out


def pop(f0, f1, dur=0.09):
    """Soft bubble pop: a sine that glides down fast, with a tiny filtered click on top."""
    n, ph, x = int(dur * SR), 0.0, []
    rnd = random.Random(int(f0))
    click = lowpass([rnd.uniform(-1, 1) if i < 0.002 * SR else 0.0 for i in range(n)], 3000)
    for i in range(n):
        t = i / SR
        f = f1 + (f0 - f1) * math.exp(-t / 0.012)
        ph += 2 * math.pi * f / SR
        env = min(1.0, t / 0.003) * math.exp(-t / 0.022)
        x.append(math.sin(ph) * env + 0.25 * click[i])
    return x


def tick(dur=0.32):
    """Gentle glassy tick for numbers: two partials with short decays."""
    x = []
    for i in range(int(dur * SR)):
        t = i / SR
        a = min(1.0, t / 0.001)
        x.append(a * (math.sin(2 * math.pi * 1175 * t) * math.exp(-t / 0.08)
                      + 0.3 * math.sin(2 * math.pi * 2940 * t) * math.exp(-t / 0.025)))
    return x


def thud(dur=0.32):
    """Low stamp thud: a pitch-dropping sine plus a short muffled noise burst."""
    rnd = random.Random(7)
    noise = lowpass([rnd.uniform(-1, 1) for _ in range(int(dur * SR))], 900)
    ph, x = 0.0, []
    for i in range(int(dur * SR)):
        t = i / SR
        ph += 2 * math.pi * (55 + 85 * math.exp(-t / 0.05)) / SR
        x.append(math.sin(ph) * min(1.0, t / 0.002) * math.exp(-t / 0.07) + 1.6 * noise[i] * math.exp(-t / 0.018))
    return x


def whoosh(dur=0.42):
    """Airy swish for scene changes: noise through a sweeping low-pass, swelling and fading."""
    n = int(dur * SR)
    rnd = random.Random(11)
    peak = 0.55

    def sweep(i):
        p = i / n
        return 350 + 3200 * (math.sin(math.pi * min(1.0, p / (2 * peak))) if p < peak else math.cos(math.pi / 2 * (p - peak) / (1 - peak)))

    x = lowpass(lowpass([rnd.uniform(-1, 1) for _ in range(n)], sweep), sweep)
    return [v * math.sin(math.pi * min(1.0, (i / n) / (2 * peak) if i / n < peak else 0.5 + (i / n - peak) / (2 * (1 - peak)))) ** 2
            for i, v in enumerate(x)]


def heart(dur=0.42):
    """One heartbeat, "lub-dub": two low knocks 0.15 s apart, the first one stronger. A little body around
    135 Hz keeps it audible on phone speakers, which can't play the lowest notes."""
    rnd = random.Random(5)
    noise = lowpass([rnd.uniform(-1, 1) for _ in range(int(dur * SR))], 400)
    x = []
    for i in range(int(dur * SR)):
        t = i / SR
        v = 0.0
        for start, amp in ((0.0, 1.0), (0.15, 0.62)):
            d = t - start
            if d >= 0:
                env = min(1.0, d / 0.004) * math.exp(-d / 0.045)
                v += amp * env * (math.sin(2 * math.pi * (48 + 30 * math.exp(-d / 0.03)) * d)
                                  + 0.45 * math.sin(2 * math.pi * 135 * d) + 0.6 * noise[i] * math.exp(-d / 0.012))
        x.append(v)
    return x


def main(folder):
    out = Path(folder)
    out.mkdir(parents=True, exist_ok=True)
    write(out / "pop1.wav", pop(980, 420))
    write(out / "pop2.wav", pop(860, 380))
    write(out / "pop3.wav", pop(1100, 470))
    write(out / "tick.wav", tick())
    write(out / "thud.wav", thud())
    write(out / "whoosh.wav", whoosh())
    write(out / "heart.wav", heart(), peak=0.8)
    (out / "VERSION").write_text(VERSION, encoding="utf-8")
    print(f"sound effects in {out}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
