# What transferred from the motion study

Two different kinds of evidence inform this kit.

**Visual study.** The external Short was available as 59 sampled storyboard images. They showed bold outlines, pale expressive faces, saturated clothes, layered environments, changing camera distance and lower captions. Sampling at roughly one second cannot establish easing, lip sync, exact cuts, camera speed or sound. Rea detected holds when those images were assembled. Those holds describe the sampling method. No external frames, protected artwork, audio or plot are part of this kit.

**Motion study.** A separate Rea Video 0.1.0 analysis used the finished original, procedurally drawn animation that the owner liked. [benchmark.json](benchmark.json) stores aggregate observations from that full 1080 × 1920, 30 fps file. The [adapter](rea.py) reports per-shot feature medians with sample counts. Missing features are omitted. It retains no raw text, paths, faces, titles or source media.

| Observation | Implication |
|---|---|
| 28 authored shots over 60 seconds, with lengths from 1.47 to 3.60 s and median 1.97 s at the frame grid | Try a new framing or visibly different action on the next thought. Never impose a 60-second template. |
| 27 detected intervals, median 1.97 s | One flash near 22.6 s shifted a detected boundary. Adjacent close-ups between 45.13 and 50.87 s merged. Manually verify flashes and same-angle cuts. |
| Median moving-pair ratio 1.0 and duplicate ratio 0.0 | Inspect deliberate action at half-second intervals. Image change can also be dust, captions or compression. |
| Pixel-only classification suggested AI and 3D despite known 2D drawing code | Do not infer authorship, production method, licensing or reuse rights from detector labels. |

The reusable implementation ports the original walk phases, floor contact, hand anchoring, eyebrow movement, blink rhythm, camera easing, active poses and lettering into the existing Node pipeline. The distinction matters. Rea supplied review evidence. The motion equations came from the original animation source. Each new episode supplies its own blocking, actions, costume designs, voice and beat times.
