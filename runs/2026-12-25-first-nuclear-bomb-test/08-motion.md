# 08-motion (Claude)
Code: `motion/motion.mjs`. Run from repo root after `bash scripts/setup-claude.sh`: `node runs/2026-12-25-first-nuclear-bomb-test/motion/motion.mjs out.mp4 narration.wav`
1080x1920, 30 fps, 10.41 s. Beats: opening hand, blast flash and scraps thrown, Fermi slides in, return to the opening pose.

Checked: silent test render and still frames only.
Not checked: motion playback, audio mux, caption sync (cue times are estimates, not aligned to the audio).

## Handoff
- Muse: align CUES to the narration and register timestamps before the final render.
- Watch the loop seam and the hand overlapping Fermi.
- No music or SFX in this code.
