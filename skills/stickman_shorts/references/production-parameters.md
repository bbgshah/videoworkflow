# Stickman Shorts — measured production parameters

Extracted from the approved Two Moons render (`examples/two-moons/render.mjs`).
Reuse these numbers; change only with a reason.

## Frame
- 1080×1920, 30 fps, every frame rendered individually → FFmpeg image2pipe,
  libx264 crf ~21, yuv420p, faststart, AAC 160k.
- Voice offset in timeline: account explicitly (example used VOFF = 0.25 s).

## Plates
- Native 9:16 person-free painted plates, style board as generation reference.
- Baked-in cream paper border ≈ 20 px → source crop 26 px on affected plates.
- Cover-fit: `zoom = max(zoom, 1 + 2|panX|/W, 1 + 2|panY|/H) × 1.004`,
  guaranteeing full-bleed at any pan. Camera zoom typically 1.03 → 1.10 eased
  (cubic ease-in-out) with gentle pan per scene.
- Subject geometry measured in plate image coordinates (example plate
  1088×1920: amber Moon center (792.5, 431.5) r 144.5; pale Moon (303, 428)
  r 147), mapped to screen through the same crop/camera transform each frame.
- Glow/highlight: radial gradient clipped to the subject disc; pulse =
  sine-squared envelope over ~1.4 s, max alpha ~0.20.

## Character
- Motion-kit `drawB2Stickman`, scale ~1.6, pose keyframes
  (idle/point/shock/climbA/climbB/pull/shrug/hold) interpolated cubic
  ease-in-out; breathing bob `sin(t·2.1)·3.2`, blink when `(t mod 3.7) > 3.55`,
  walk bob from leg-cycle phase, gaze toward the line's subject.

## Atmosphere
- ~130 twinkling stars (alpha `.25 + .55|sin|`, slow drift), ~26 fireflies
  (Lissajous drift, warm `#FFD97A` glow) where the scene allows; parallax
  foreground/background drift.

## Transitions
- 0.9 s crossfade-zoom morph between scenes; verify mid-transition frames.

## Captions
- Single, no background/pill. Font `700 56px Chalk, ComicNeueBold`,
  fill `#FFF8E7`, stroke `#2B2622` lineWidth 9 round joins,
  shadow `rgba(15,12,8,0.6)` blur 10 offsetY 3, centered x = W/2,
  baseline y ≈ 1762, fade/slide-in 0.16 s (16 px rise), cue start =
  phrase's first spoken word (+ voice offset).

## Watermark
- Pidailey logo `drawImage(logo, W-86, 26, 56, 63)`, alpha 0.95,
  shadow `rgba(10,14,24,0.45)` blur 6 offsetY 2. No disc/circle/background.
  No top-left stamp.

## Audio
- Charon ~125 wpm directed; natural duration; loudnorm ≈ −14 LUFS,
  true peak ≤ −0.5 dBTP; BGM ducked under voice.
- Static-tail repair: trim voice to last-word end + ~0.04 s, 90 ms cosine
  fade; verify final mix RMS/jumps after speech (clean ≈ RMS 0.005,
  jumps ≤ 0.003).

## QA numbers
- Edge check: 0% cream pixels on left/right edges of opening frames/thumbnail.
- Motion check: frame-diff every 0.5 s, mean ≈ 6, minimum > 0.8 (no static holds).
- ffprobe: 1080×1920, r_frame_rate 30/1, frames = duration × 30.
