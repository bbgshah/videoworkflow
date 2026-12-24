#!/usr/bin/env python3
"""Word-level timestamps for narration audio (faster-whisper).

Usage:
  python3 scripts/align_words.py voice.wav [words.json]

Prints/exports JSON: [{"word": ..., "start": ..., "end": ...}, ...]
Audio is passed to the model as a numpy float32 array (the file-path
decode path in some faster-whisper/PyAV combos is buggy).
Requires: pip install faster-whisper numpy, and ffmpeg on PATH.
"""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel


def load_pcm16k(path):
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ar", "16000", "-ac", "1",
         "-f", "s16le", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.int16).astype(np.float32) / 32768.0


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    audio = load_pcm16k(sys.argv[1])
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    segments, _info = model.transcribe(audio, word_timestamps=True)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"word": w.word.strip(),
                          "start": round(w.start, 3),
                          "end": round(w.end, 3)})
    text = json.dumps(words, indent=1)
    if len(sys.argv) > 2:
        open(sys.argv[2], "w").write(text)
        print(f"Wrote {len(words)} words to {sys.argv[2]}")
    else:
        print(text)


if __name__ == "__main__":
    main()
