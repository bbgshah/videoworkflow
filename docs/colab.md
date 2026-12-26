# Google Colab render (option 2 in 09-render-qa)

After you explicitly select **Google Colab** and Muse records the mandatory render choice, Muse uploads a ready notebook to your Drive and sends the link. Open it with the same Google account, choose Runtime > Run all, allow Drive, then tell Muse done. Outputs land in Drive `subhajit-workflow/<run>/`; Muse reads them from there. Steps: `roles/09-render-qa.md`.

Shorts and Videos only. Needs `runs/<run>/motion/motion.mjs` and a verified Drive narration.

Use a fresh exact immutable workflow commit and the owner-authorized run ID when preparing the notebook. Do not use a stale demo ID, default to a real run, or touch the private root key. Verify the recorded Colab backend choice, current revision, and valid Muse claim before executing.

For Pidailey Ink, use the same pinned checkout and include `python3 codevideo/assets/font.py` in the environment setup before the first frame. Keep the installed `skills/short` dependencies and logo at their repository paths. Do not substitute a different font or override notebook gate checks.
