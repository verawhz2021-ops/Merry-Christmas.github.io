"""Make a looping music box recording of the traditional English carol."""

from array import array
from io import BytesIO
from math import exp, sin, tau
from pathlib import Path
import subprocess
import wave


RATE = 44100
SECONDS_PER_BEAT = 60 / 108

# Three beats per measure, with the opening pickup placed before the first bar.
PICKUP = (67, 1)
MELODY = (
    ((72, 1), (72, .5), (74, .5), (72, .5), (71, .5)),
    ((69, 1), (65, 1), (69, 1)),
    ((74, 1), (74, .5), (76, .5), (74, .5), (72, .5)),
    ((71, 1), (67, 1), (67, 1)),
    ((76, 1), (76, .5), (77, .5), (76, .5), (74, .5)),
    ((72, 1), (69, 1), (67, .5), (67, .5)),
    ((69, 1), (74, 1), (71, 1)),
    ((72, 2),),
)
CHORDS = (
    (48, 60, 64, 67), (41, 60, 65, 69), (50, 57, 60, 66),
    (43, 59, 62, 67), (52, 56, 62, 67), (45, 57, 60, 64),
    (43, 59, 62, 65), (48, 55, 60, 64),
)
LENGTH = round(48 * SECONDS_PER_BEAT * RATE)
mix = array("f", [0]) * LENGTH


def pluck(beat, pitch, level, bright=False):
    start = round(beat * SECONDS_PER_BEAT * RATE)
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    for index in range(round(1.25 * RATE)):
        time = index / RATE
        phase = tau * frequency * time
        envelope = (1 - exp(-110 * time)) * exp(-4.8 * time)
        envelope *= min(1, (1.25 - time) / .10)
        harmonic = .23 if bright else .12
        tone = sin(phase) + harmonic * sin(2 * phase)
        if bright:
            tone += .09 * sin(3.01 * phase) * exp(-6 * time)
        mix[(start + index) % LENGTH] += tone * envelope * level


for phrase in range(2):
    start = 24 * phrase
    pluck(start, PICKUP[0], .15, bright=True)
    for bar, (notes, chord) in enumerate(zip(MELODY, CHORDS)):
        bar_start = start + PICKUP[1] + 3 * bar
        beat = bar_start
        for pitch, duration in notes:
            pluck(beat, pitch, .16, bright=True)
            beat += duration
        pluck(bar_start, chord[0], .085)
        for offset, pitch in zip((.5, 1, 1.5), chord[1:]):
            pluck(bar_start + offset, pitch, .034)
        if bar < len(MELODY) - 1:
            pluck(bar_start + 2, chord[1 if phrase == 0 else 3], .027)

peak = max(abs(value) for value in mix)
pcm = array("h", (round(value / peak * .74 * 32767) for value in mix))
buffer = BytesIO()
with wave.open(buffer, "wb") as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(RATE)
    output.writeframes(pcm.tobytes())

target = Path(__file__).resolve().parents[1] / "assets" / "we-wish-you-a-merry-christmas.mp3"
subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-y", "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "96k", str(target)],
    input=buffer.getvalue(), check=True,
)
print(target)
