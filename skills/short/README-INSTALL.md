# Stickman Shorts — portable install

Self-contained skill: vertical story Shorts on any topic in the B2 colorful
hand-drawn watercolor style, at the quality of the approved Two Moons Short.
Everything the skill needs is inside this folder — style board, reference
clips, motion-kit code, fonts, curated BGM set with credits, watermark logo,
and a complete worked example. All asset files are byte-for-byte copies of
the originals (no recompression), so quality is unchanged.

## Folder layout

```
stickman-shorts/
  SKILL.md                  <- the skill (read this first; authoritative)
  skill.yaml                <- metadata for skill systems that use it
  README-INSTALL.md         <- this file
  package.json              <- Node dependencies, exact versions
  references/               <- B2 style docs + measured production parameters
  scripts/
    b-code-motion-kit.mjs   <- stickman, headings, fonts, easing
    b-audio-mixer.mjs       <- imported by the motion kit
    b-word-cues.mjs         <- imported by the motion kit
    gemini_tts.py           <- Gemini Charon narration helper
    align_words.py          <- faster-whisper word timestamps
  assets/
    b2/                     <- style board + approved reference clips
    b1/, b3/                <- portrait reference clips linked by the docs
    fonts/                  <- bundled OFL fonts + license texts
    audio/music/            <- curated BGM set (original files)
    audio/CREDITS.md        <- required attribution for tracks used
    audio/licenses/         <- CC license texts
    Pidailey-logo.png       <- watermark
  examples/two-moons/       <- worked example: render.mjs, plates, sprites,
                               words.json, tts.txt (starting template)
```

Note: a few reference docs mention other styles (B1/B3–B10) from the full
stickman bundle; those are not included and not needed. `SKILL.md` is the
authoritative workflow for this skill.

## Requirements

- Node.js >= 20 and npm
- FFmpeg + ffprobe on PATH (libx264, AAC)
- Python 3.10+ with `faster-whisper` and `numpy` (word alignment)
- A Gemini API key for Charon narration (free tier works; main TTS model
  allows 10 requests/day). Create one at https://aistudio.google.com/apikey
- An image-generation tool in the host agent (for painted plates/sprites),
  able to accept a reference image input (the style board)

## Install

### Claude Code / Codex-style skill folders
Copy the whole `stickman-shorts/` folder into your skills directory, e.g.
`~/.claude/skills/stickman-shorts/` (Claude Code) or the equivalent skills
folder for your agent, keeping the internal layout unchanged. The skill is
discovered from `SKILL.md` frontmatter (`name: stickman-shorts`).

### Generic agent / manual use
Keep the folder anywhere and point the agent at `SKILL.md`. All paths in
the skill are relative to the skill root.

### Dependencies
```bash
cd stickman-shorts
npm install                 # @napi-rs/canvas 0.1.100, sharp 0.35.5
pip install faster-whisper numpy
export GEMINI_API_KEY=...   # your key; never commit or hardcode it
```

## Quick test

1. Voice check (1 TTS request):
   ```bash
   printf 'Two moons hang over the hill tonight. But one of them... is fake. Which one?' > /tmp/line.txt
   python3 scripts/gemini_tts.py speak --text-file /tmp/line.txt --voice Charon \
     --model gemini-3.8-flash-tts --output /tmp/line.wav
   ```
2. Alignment check:
   ```bash
   python3 scripts/align_words.py /tmp/line.wav
   ```
3. Worked example render (needs a narration file first — generate the full
   script in `examples/two-moons/tts.txt` the same way, clean it per
   SKILL.md voice-artifact rules, save as
   `examples/two-moons/voice-fixed.wav`, then):
   ```bash
   node examples/two-moons/render.mjs
   ```
   Output lands in `examples/two-moons/out/`.

## Test prompt for the agent

> Use the stickman-shorts skill. Make a vertical Short about the
> Hinterkaifeck mystery: hook-first, Charon narration at natural pace
> (duration follows the voice), painted B2 plates and sprites in one style
> pass, continuous stickman animation, visuals synced to spoken words,
> single lower captions with no background, small transparent watermark
> top-right with no circle. Deliver MP4, thumbnail, SRT, and upload kit.
> Do not publish anything.

## Rules that protect quality (from SKILL.md)

- Never force an exact duration or squeeze the voice; duration follows
  natural narration.
- Painted assets only — never code-drawn shapes over painted plates.
- Single caption, no background, lower frame; watermark with no disc.
- Full-bleed plates (crop baked-in paper borders); highlights clipped
  inside their subjects; smooth pulses, no blinking.
- Check every Charon take for read-aloud direction notes and the
  static-burst tail; verify the final mix ending.
- Copy the BGM credit from `assets/audio/CREDITS.md` into any upload
  description for the track actually used.
- Never publish/post or use paid credits without the user's explicit
  approval.
