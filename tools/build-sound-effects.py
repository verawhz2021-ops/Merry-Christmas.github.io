"""Create the card's non-vocal chimes and paper sounds."""

from array import array
from io import BytesIO
from math import exp, sin, tau
from pathlib import Path
from random import Random
import subprocess
import wave


RATE = 44100
ASSETS = Path(__file__).resolve().parents[1] / "assets"
PAPER_SOUNDS = {
    "wax": (0.15, 165, 0.18),
    "flap": (0.21, 105, 0.16),
    "slide": (0.54, 90, 0.12),
    "turn": (0.32, 126, 0.16),
    "fold": (0.17, 105, 0.17),
    "touch": (0.09, 255, 0.12),
    "close": (0.36, 86, 0.17),
    "settle": (0.11, 152, 0.10),
}


def write_mp3(name, samples):
    pcm = array("h", (round(sample * 32767) for sample in samples))
    buffer = BytesIO()
    with wave.open(buffer, "wb") as stream:
        stream.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        stream.writeframes(pcm.tobytes())
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", "pipe:0", "-map_metadata", "-1",
         "-c:a", "libmp3lame", "-b:a", "96k", str(ASSETS / f"sound-{name}.mp3")],
        input=buffer.getvalue(), check=True,
    )


def paper(duration, frequency, amplitude):
    noise = Random(frequency)
    previous = 0.0
    for index in range(round(duration * RATE)):
        t = index / RATE
        previous = 0.68 * previous + 0.32 * noise.uniform(-1, 1)
        envelope = min(1.0, t * 280) * max(0.0, 1 - t / duration) ** 2
        tone = sin(tau * frequency * t) * exp(-t * 40)
        yield amplitude * envelope * (0.65 * previous + 0.35 * tone)


def chimes(duration, notes):
    for index in range(round(duration * RATE)):
        moment = index / RATE
        sample = 0.0
        for start, frequency in notes:
            t = moment - start
            if t >= 0:
                envelope = min(1.0, t * 380) * exp(-t * 9)
                sample += 0.12 * envelope * (
                    sin(tau * frequency * t) + 0.25 * sin(tau * frequency * 2.01 * t)
                )
        yield sample * min(1.0, (duration - moment) * 20)


if __name__ == "__main__":
    for name, parameters in PAPER_SOUNDS.items():
        write_mp3(name, paper(*parameters))
    write_mp3("lamp", chimes(0.72, [(0, 783.99), (0.12, 1046.5)]))
    write_mp3("sleigh", chimes(1.75, [(0, 880), (0.20, 1174.66), (0.42, 987.77),
                                      (0.67, 1318.51), (0.92, 1046.5)]))
