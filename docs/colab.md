# Google Colab render (optional)

An alternative machine for `09-render-qa` when the agent cannot run Node or FFmpeg. Free runtime, no keys.

1. Open [the notebook](https://colab.research.google.com/github/bbgshah/videoworkflow/blob/main/notebooks/colab_render.ipynb), set `RUN`, choose Run all and allow Drive.
2. Output is in Drive: `videoworkflow/<run>/final.mp4` and `evidence.txt`.
3. Share `final.mp4` as "Anyone with the link: Viewer" and give the link and `evidence.txt` to Muse, who does QA, registers the artifacts and completes the step.

Limits: Shorts and Videos only (not Clips); needs `runs/<run>/motion/motion.mjs` and a verified Drive narration. It muxes narration and sets loudness; music, transcript and frame checks remain part of the step. Colab never writes to the repo.
