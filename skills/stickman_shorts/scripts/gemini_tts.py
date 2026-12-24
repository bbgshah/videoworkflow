#!/usr/bin/env python3
"""Gemini TTS helper for Stickman Shorts (Charon narration).

Usage:
  GEMINI_API_KEY=... python3 scripts/gemini_tts.py speak \
      --text-file direction.txt --voice Charon \
      --model gemini-3.8-flash-tts --output voice.wav
  GEMINI_API_KEY=... python3 scripts/gemini_tts.py models

The text file should use the direction format from SKILL.md
(AUDIO PROFILE / THE SCENE / DIRECTOR'S NOTES / TRANSCRIPT).
Output is 24 kHz mono WAV. The API key is read only from the
GEMINI_API_KEY environment variable; never hardcode it.
Free-tier quota on the main TTS model is 10 requests/day:
on HTTP 429, stop and report instead of retrying in a loop.
"""
import argparse
import base64
import json
import os
import struct
import sys
import urllib.request
import wave

API = "https://generativelanguage.googleapis.com/v1beta"


def api_key():
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        sys.exit("GEMINI_API_KEY environment variable is not set. "
                 "Create a key at https://aistudio.google.com/apikey")
    return key


def request(path, payload=None):
    req = urllib.request.Request(
        API + path,
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={"x-goog-api-key": api_key(),
                 "Content-Type": "application/json"},
        method="POST" if payload is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")[:500]
        if e.code == 429:
            sys.exit("HTTP 429: Gemini free-tier quota exhausted for this "
                     "model today. Wait for the daily reset; do not retry "
                     f"in a loop.\n{body}")
        sys.exit(f"HTTP {e.code}: {body}")


def cmd_models(_args):
    data = request("/models?pageSize=200")
    for m in data.get("models", []):
        if "tts" in m.get("name", ""):
            print(m["name"])


def cmd_speak(args):
    text = open(args.text_file, encoding="utf-8").read()
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {
                "voiceName": args.voice}}},
        },
    }
    data = request(f"/models/{args.model}:generateContent", payload)
    try:
        parts = data["candidates"][0]["content"]["parts"]
        pcm = b"".join(base64.b64decode(p["inlineData"]["data"])
                       for p in parts if "inlineData" in p)
    except (KeyError, IndexError) as e:
        sys.exit(f"No audio in response ({e}): {json.dumps(data)[:500]}")
    if not pcm:
        sys.exit(f"No audio in response: {json.dumps(data)[:500]}")
    # Gemini TTS returns raw 24 kHz 16-bit mono PCM; wrap as WAV.
    with wave.open(args.output, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(pcm)
    print(f"Wrote {args.output} ({len(pcm) / 48000:.2f}s, 24kHz mono)")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("models").set_defaults(fn=cmd_models)
    sp = sub.add_parser("speak")
    sp.add_argument("--text-file", required=True)
    sp.add_argument("--voice", default="Charon")
    sp.add_argument("--model", default="gemini-3.8-flash-tts")
    sp.add_argument("--output", required=True)
    sp.set_defaults(fn=cmd_speak)
    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
