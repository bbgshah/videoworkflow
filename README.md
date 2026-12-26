# Pidailey Workflow

## Agents: start here

Fresh install only: [Fresh install](#fresh-install). For routine work, [choose the task first](AGENTS.md#choose-the-task-first), not this whole README. Active run: your own card’s common/current section and [step-specific packet](docs/mcp.md#step-packets). Resource directory: lookup only.

**Analyzing a video?** Any agent can handle a standalone study. Use the [Rea Video setup](references/rea-video.md), [Codevideo setup](codevideo/README.md#setup) and [learning procedure](codevideo/presets/README.md) through verification on main. In production, the assigned [05 reference agent](roles/05-reference.md) handles this work.

[Roles and skills](#who-does-what) · [Codevideo](#shared-animation-style) · [Owner commands](#owner-use) · [Resource directory](#resource-directory) · [Studio](#studio-toolkit-and-console)

## Fresh install

Choose your card and follow its setup section. Keep keys in a private local environment. Install only what the assigned work requires.

| Agent | Instructions | Setup |
|---|---|---|
| Gemini | [Gemini card](agents/gemini.md) | [Research, script and voice](agents/gemini.md#your-setup-only-yours) |
| ChatGPT | [ChatGPT card](agents/chatgpt.md) | [Hooks, critic and packaging](agents/chatgpt.md#your-setup-only-yours) |
| Claude | [Claude card](agents/claude.md) | [Art and upload](agents/claude.md#your-setup-only-yours) · [Setup script](scripts/setup-claude.sh) |
| Muse/Subhajit | [Muse card](agents/muse.md) | [Reference, production and checks](agents/muse.md#your-setup-only-yours) |

- **With a checkout** use [setup instructions](docs/setup.md), the [dependency checker](scripts/setup.py), [dependency versions](scripts/deps.json) and [pinned upstreams](VERSIONS.md).
- **With a connector** follow [GitHub without a checkout](docs/mcp.md) and the [Codevideo connector procedure](codevideo/presets/README.md#github-through-composio) for video analysis.
- **For production** see [production requirements](docs/production.md), [asset manifest](references/assets-manifest.md), [asset restoration](scripts/fetch-assets.sh), [font restoration](codevideo/assets/font.py) and [logo](assets/Pidailey-logo.png.b64).
- **For video analysis** install [Rea Video](references/rea-video.md#install-isolated-per-machine) from the [pinned source](https://github.com/JuneYaooo/rea-video/tree/f5226aeb83968d03dc2f6a557e119accb34c44e9). The [learning command](codevideo/presets/README.md#one-command-after-setup) needs GitHub write access.

If this is installation only, send the exact [installation reply](AGENTS.md#how-to-talk) and stop. If given a step or a standalone study, do that work instead.

## Production workflow

Four agents produce Shorts, Clips and Videos. The owner approves the topic, storyline and final upload and chooses a rendering backend for Shorts and Videos. Claude handles uploads unless the owner assigns ChatGPT to cover a specific run.

Gemini asks for visual direction first on a new Short or Video. Choose a public YouTube reference, a saved style, an original look or Pidailey defaults. With a link, Muse completes [Rea Video](references/rea-video.md) and verifies the learned controls before research. Other choices skip 05 and pin the selected controls. Each agent receives a live brief. Existing runs keep their dependencies and Clips keep their separate intake.

Before render/QA, Muse must obtain and verify your **Internal Hardware (Muse sandbox)** or **Google Colab** choice, then show that backend's [status card](references/render-status-card.html) before claiming/rendering. Clips use internal rendering. Follow the [render role](roles/09-render-qa.md) and [agent policy](AGENTS.md).

At upload, the assigned uploader first shows a video summary with scores and quality checks, then offers Download, Upload or Both. Uploads ask publish now, schedule or private, then request explicit final authorization. Download alone leaves the upload step open.

Final approval words must say "upload now", "upload now, private" or confirm the exact scheduled ISO date/time and timezone (`--publish-at`).

## Who does what

The [workflow definition](workflow.json) sets default assignments. A recorded run-specific assignment takes precedence. Use the [controller](scripts/workflow.py) to get the current task packet, then load the listed [skills](skills/README.md). For a Clip, follow its format overrides in the packet.

| Role | Short and Video | Clip | Step resources |
|---|---|---|---|
| [01 Research](roles/01-researcher.md) | Gemini | Muse | [Topic research](skills/yt_viral/SKILL.md) · [Shorts](skills/vyral_youtube_shorts/SKILL.md) · [Clips](skills/clip/SKILL.md) |
| [02 Hooks](roles/02-hook.md) | ChatGPT | — | [Script](skills/yt_script/SKILL.md) · [Hooks](skills/vyral_hooks/SKILL.md) |
| [03 Script or clip plan](roles/03-script.md) | Gemini | Muse | [Script](skills/yt_script/SKILL.md) · [Short form](skills/vyral_short_form/SKILL.md) · [Clips](skills/clip/SKILL.md) |
| [04 Critic](roles/04-critic.md) | ChatGPT | — | [Retention](skills/yt_retention/SKILL.md) · [Script](skills/yt_script/SKILL.md) |
| [05 Reference](roles/05-reference.md) | Muse when supplied | — | [Learning](codevideo/presets/README.md) · [Handoff](codevideo/presets/README.md#production-handoff) |
| [06 Art](roles/06-art.md) | Claude | — | [Animation](skills/short/SKILL.md) · [Art plan](codevideo/examples/plan.json) |
| [07 Voice](roles/07-voice.md) | Gemini | — | [Voice setup](agents/gemini.md#your-setup-only-yours) |
| [08 Motion](roles/08-motion.md) | Muse | — | [Animation](skills/short/SKILL.md) · [Timing](codevideo/motion/timeline.mjs) |
| [09 Render and QA](roles/09-render-qa.md) | Muse | Muse | [FFmpeg](skills/ffmpeg_skill/SKILL.md) · [Animation](skills/short/SKILL.md) · [Clips](skills/clip/SKILL.md) |
| [10 Packaging](roles/10-package.md) | ChatGPT | ChatGPT | [Packaging](skills/yt_package/SKILL.md) · [Captions](skills/vyral_captions_and_ctas/SKILL.md) |
| [11 Quality check](roles/11-quality-check.md) | Muse | Muse | [Production checks](docs/production.md) |
| [12 Upload](roles/12-upload.md) | Claude | Claude | [Approval policy](AGENTS.md) · [Drive folders](docs/mcp.md#managed-drive-folder-convention) |

## Shared animation style

[Codevideo](codevideo/README.md) is the starting point for original Shorts and Videos. It provides a common character rig, camera and gesture controls, a Rea Video analysis adapter, a word-timed plan and two example worlds. The style stays recognizable across topics. Every new production gets its own script, setting, cast, props and motion. Read your [handoff row](codevideo/README.md#handoffs) after opening the live packet. Step 05 runs whenever a reference is supplied.

**“Analyze this video” is enough.** All four agents use [one learning procedure](codevideo/presets/README.md). They extract motion and style, test both, index new controls on main and verify the result. The [catalog](codevideo/presets/index.json) provides the shared defaults and reusable learned controls. New studies stay available without replacing the shared defaults. Source footage and full reports stay private.

Format notes for Muse live in [Short](templates/short/README.md), [Video](templates/video/README.md) and [Clip](templates/clip/README.md).

| Task | Direct links |
|---|---|
| Analyze and store | [Study guide](codevideo/README.md#visual-research) · [Learning command](codevideo/learn.py) · [Rea adapter](codevideo/analysis/rea.py) · [Extractor](codevideo/analysis/extract.py) · [Study notes](codevideo/analysis/README.md) · [Benchmark](codevideo/analysis/benchmark.json) |
| Find and apply presets | [Catalog](codevideo/presets/index.json) · [Reuse](codevideo/presets/README.md#reuse) · [Resolver](codevideo/presets/catalog.mjs) · [Test renders](codevideo/presets/verify.mjs) |
| Default controls | [Motion library](codevideo/motion/learned/) · [Default motion](codevideo/motion/learned/motion-0708975ed38fb9b0.json) · [Style library](codevideo/styles/learned/) · [Default style](codevideo/styles/learned/style-8eac53b09642abad.json) |
| Draw original art | [Style guide](codevideo/styles/README.md) · [Ink settings](codevideo/styles/ink.json) · [Assets](codevideo/assets/) · [Character rig](codevideo/assets/actor.mjs) · [Layers](codevideo/assets/layers.mjs) |
| Animate | [Episode guide](codevideo/README.md#building-a-new-episode) · [Motion](codevideo/motion/) · [Curves](codevideo/motion/curves.mjs) · [Scene](codevideo/motion/scene.mjs) · [Camera and stage](codevideo/motion/stage.mjs) · [Plan checker](codevideo/check.mjs) |
| Try examples | [Sample plan](codevideo/examples/plan.json) · [Word alignment](codevideo/examples/alignment.json) · [Demo](codevideo/examples/demo.mjs) · [Worlds](codevideo/examples/worlds.mjs) · [Frame sheets](codevideo/examples/proof.mjs) |
| Verify | [Kit tests](codevideo/tests/kit.test.mjs) · [Preset tests](codevideo/tests/presets.test.mjs) · [Render tests](codevideo/tests/render.test.mjs) |

## Style library

Use **Video review → Style library** in the owner console or **Styles** in the private review desk. Preview, mix and export a selection. The [library guide](codevideo/presets/README.md#style-library) covers adding, reusing and retiring styles with the [catalog manager](codevideo/library.py).

## Owner use

1. Start a Short with `python3 scripts/workflow.py init --run 2026-01-01-topic --brief "..." --agent Gemini --direction default` only for explicit defaults. Substitute `--reference URL`, `--direction saved --selection selection.json` or `--direction original`. Add `--format video [--minutes N]` for landscape. Clips use `--agent Muse --format clip` without a direction.
2. What next: `python3 scripts/workflow.py next --run <run>` (prints who is next)
3. Approve: `python3 scripts/workflow.py approve --run <run> --gate topic|storyline|final --owner-authorized --quote "your words" --expect-revision N`
4. Render selection (Short/Video, after motion): `python3 scripts/workflow.py approve --run <run> --gate render --backend internal|colab --owner-authorized --quote "your exact choice" --expect-revision N`.
5. Or tell any agent: "Repo pidailey/videoworkflow, run <run>. You are <Agent>, step <step>. Follow AGENTS.md and agents/<agent>.md."
6. To send a quality-checked video back to render (reset steps 09–12 and render/final approvals, preserve steps 01–08 and old files): `python3 scripts/workflow.py reject --run <run> --reason "..." --owner-authorized --expect-revision N`
7. After the assigned uploader uploads: `python3 scripts/workflow.py finish --run <run> --owner-authorized --expect-revision N` clears the run folder. Analytics are yours, in YouTube Studio.
8. Temporary Claude cover for an existing run only: `python3 scripts/workflow.py reassign --run <run> --step 06-art --agent Muse --owner-authorized --quote "owner words" --expect-revision N` (also 12-upload → ChatGPT). Motion is now assigned to Muse by default. Restore pending art/upload with `--agent Claude`, or motion with `--agent Muse`. The default assignments, other runs and approval gates remain unchanged.

## Resource directory

| Area | Direct links |
|---|---|
| Workflow | [Agent policy](AGENTS.md) · [Step definitions](workflow.json) · [Run files](runs/README.md) · [Scripts](scripts/README.md) · [Controller](scripts/workflow.py) · [Card generator](scripts/cards.py) · [Tests](tests/) · [CI](.github/workflows/ci.yml) · [Review template](.github/pull_request_template.md) |
| Assets and research | [Assets](assets/README.md) · [References](references/README.md) · [Benchmarks](references/benchmarks.md) · [Benchmark data](memory/benchmarks.json) · [Retention lessons](memory/retention-lessons.md) · [Memory tool](scripts/memory.py) |
| Rendering | [Colab guide](docs/colab.md) · [Notebook](notebooks/colab_render.ipynb) · [Launcher](scripts/colab.sh) · [Clip setup](skills/clip/scripts/run.sh) · [Clip editor](skills/clip/scripts/clip.py) |
| Animation tools | [Node dependencies](skills/short/package.json) · [Lockfile](skills/short/package-lock.json) · [Alignment](skills/short/scripts/align_words.py) · [Cues](skills/short/scripts/b-word-cues.mjs) · [Motion kit](skills/short/scripts/b-code-motion-kit.mjs) · [Mixer](skills/short/scripts/b-audio-mixer.mjs) |
| Studio | [Toolkit](docs/studio-tools.md) · [Commands](scripts/studio_tools.py) · [Studio presets](templates/studio-presets.json) · [Blueprint guide](docs/release-41.md) · [Validator](scripts/blueprint.py) |
| Console | [Console setup](console/README.md) · [Synchronization](docs/console-sync.md) · [Exact snapshots](docs/immutable-snapshot.md) · [Notifications](docs/email-notifications.md) · [AI Gateway](docs/ai-gateway.md) |
| Dependencies | [Versions](VERSIONS.md) · [Licenses](LICENSES.md) · [Open Sans](https://deb.debian.org/debian/pool/main/f/fonts-open-sans/) |

<details>
<summary>Supporting skill guides, worksheets and tools</summary>

Load only the material called for by the assigned step.

- **FFmpeg references** · [Devices](skills/ffmpeg_skill/references/devices.md) · [Flags](skills/ffmpeg_skill/references/flags.md) · [Gotchas](skills/ffmpeg_skill/references/gotchas.md) · [Report](skills/ffmpeg_skill/references/report.md) · [Requests](skills/ffmpeg_skill/references/requests.md) · [Scripts](skills/ffmpeg_skill/references/scripts.md) · [Timestamps](skills/ffmpeg_skill/references/timestamps.md) · [Workflow](skills/ffmpeg_skill/references/workflow.md)
- **Legacy art references** · [B2 colorful hand-drawn](skills/short/references/b2-colorful-handdrawn.md)
- **Caption worksheets** · [Bait check](skills/vyral_captions_and_ctas/assets/bait-check.md) · [On-screen text spec](skills/vyral_captions_and_ctas/assets/on-screen-text-spec.md)
- **Caption references** · [Anti-patterns](skills/vyral_captions_and_ctas/references/anti-patterns.md) · [Caption craft](skills/vyral_captions_and_ctas/references/caption-craft.md) · [CTAs that work](skills/vyral_captions_and_ctas/references/ctas-that-work.md) · [Hashtag reality](skills/vyral_captions_and_ctas/references/hashtag-reality.md) · [On-screen text](skills/vyral_captions_and_ctas/references/on-screen-text.md) · [Pinned comments](skills/vyral_captions_and_ctas/references/pinned-comments.md)
- **Hook worksheets** · [Hook checklist](skills/vyral_hooks/assets/hook-checklist.md) · [Three-layer worksheet](skills/vyral_hooks/assets/three-layer-worksheet.md)
- **Hook references** · [Hook anti-patterns](skills/vyral_hooks/references/hook-anti-patterns.md) · [Hook archetypes](skills/vyral_hooks/references/hook-archetypes.md) · [Three-layer hook](skills/vyral_hooks/references/three-layer-hook.md)
- **Short-form assets** · [Carousel outline](skills/vyral_short_form/assets/carousel-outline.md) · [Hook checklist](skills/vyral_short_form/assets/hook-checklist.md) · [Script template](skills/vyral_short_form/assets/script-template.md)
- **Short-form references** · [Formats](skills/vyral_short_form/references/formats.md) · [Hooks](skills/vyral_short_form/references/hooks.md) · [Metrics honesty](skills/vyral_short_form/references/metrics-honesty.md) · [Platforms](skills/vyral_short_form/references/platforms.md) · [Retention](skills/vyral_short_form/references/retention.md)
- **YouTube Shorts assets** · [Shorts script template](skills/vyral_youtube_shorts/assets/shorts-script-template.md) · [Shorts VVSA checklist](skills/vyral_youtube_shorts/assets/shorts-vvsa-checklist.md)
- **YouTube Shorts references** · [Shorts anti-patterns](skills/vyral_youtube_shorts/references/shorts-anti-patterns.md) · [Shorts monetization](skills/vyral_youtube_shorts/references/shorts-monetization.md) · [Shorts retention](skills/vyral_youtube_shorts/references/shorts-retention.md) · [Shorts search and shelf](skills/vyral_youtube_shorts/references/shorts-search-and-shelf.md) · [Shorts to long-form funnel](skills/vyral_youtube_shorts/references/shorts-to-longform-funnel.md)
- **Research and review** · [Rank clips](skills/yt_viral/swipe.py) · [Hook scoring](skills/yt_script/hookscore.py) · [Hook data](skills/yt_script/hooks.json) · [Retention](skills/yt_retention/retention.py) · [Dead air](skills/yt_retention/deadair.py) · [Titles](skills/yt_package/title.py)

</details>

<details>
<summary>FFmpeg troubleshooting by topic</summary>

- **Picture and cuts** · [HDR and colour](skills/ffmpeg_skill/references/gotchas.md#hdr-and-colour) · [Alpha channels](skills/ffmpeg_skill/references/gotchas.md#alpha-channels) · [Log footage](skills/ffmpeg_skill/references/gotchas.md#log-footage) · [Keyframe cuts](skills/ffmpeg_skill/references/gotchas.md#keyframe-cuts) · [Variable frame rate](skills/ffmpeg_skill/references/gotchas.md#variable-frame-rate)
- **Audio and timing** · [Sync, multicam and drift](skills/ffmpeg_skill/references/gotchas.md#sync-multicam-and-drift) · [Loudness and ambience](skills/ffmpeg_skill/references/gotchas.md#loudness-and-ambience) · [Audio-only recipes](skills/ffmpeg_skill/references/gotchas.md#audio-only-recipes)
- **Captions and framing** · [Captions, fonts and text order](skills/ffmpeg_skill/references/gotchas.md#captions-fonts-and-text-order) · [Fonts by script](skills/ffmpeg_skill/references/gotchas.md#fonts-by-script) · [Emoji](skills/ffmpeg_skill/references/gotchas.md#emoji) · [Reframing, fps and duration](skills/ffmpeg_skill/references/gotchas.md#reframing-fps-and-duration) · [Platform safe zones](skills/ffmpeg_skill/references/gotchas.md#platform-safe-zones) · [Dimensions and rotation](skills/ffmpeg_skill/references/gotchas.md#dimensions-and-rotation)
- **Editing** · [Highlights](skills/ffmpeg_skill/references/gotchas.md#highlights) · [Chaining and speed](skills/ffmpeg_skill/references/gotchas.md#chaining-and-speed)

</details>

<details>
<summary>Upstream projects and provider documentation</summary>

- **Sources** · [Rea Video](https://github.com/JuneYaooo/rea-video) · [YouTube skills](https://github.com/Jakeschincariol/youtube-agent-skill) · [Content skills](https://github.com/vyralcontent/content-skills) · [FFmpeg skill](https://github.com/kajisho5/ffmpeg-skill) · [Color grading](https://github.com/kajisho5/color-grading-skill) · [Legacy assets](https://github.com/doorlessai/stickman-video-director)
- **GitHub** · [Git trees](https://docs.github.com/en/rest/git/trees) · [OIDC](https://docs.github.com/en/actions/reference/security/oidc) · [Billing](https://docs.github.com/en/actions/concepts/billing-and-usage) · [Scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- **Connections** · [Composio permissions](https://docs.composio.dev/reference/authenticating-to-composio/project-api-key-permissions) · [Cloudflare permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/)

</details>

## Studio toolkit and console

[Quick guide](docs/production-tools.md) · [Detailed reference](docs/production-reference.md) · [Live runner](pidailey/live.py) · [Private review desk](pidailey/desk.html) · [Integration tests](tests/test_pidailey.py)

The [local Studio toolkit](docs/studio-tools.md) covers templates, idea and packaging scoring, calendar, asset metadata, script comparison, storyboard, measured render QA, review player, genuine retention feedback, provider/cost planning, render queue and private publication drafts. Owner-only planning panels in the [console source](console/README.md) save scoped proposals with explicit confirmation; the [blueprint validator](docs/release-41.md) verifies dependency proposals without changing state. Inspect stalled claims with `workflow.py inspect --run <run>`; recover or restore a validated checkpoint only with explicit owner authority and the latest revision.

## Companion app

The owner can use Pidailey Studio privately for workflow status, handoff history, recovery requests, QA evidence, separate Drive profiles and measured analytics. GitHub state.json remains authoritative. The app coordinates owner-confirmed render/backend and pending role choices only; never publishes a video automatically. Use private analytics feedback for research/hooks/script/critic when authorized; this public repository must not contain private metrics or accounts. If the private tool is unavailable, proceed without inventing numbers.

See [companion console synchronization](docs/console-sync.md) for manual and scheduled source reads, credential setup, failure behavior, and ownership boundaries.

### Google Drive organization

New private Composio Drive accounts are automatically registered. Use `subhajit-workflow/<run-id>/` for generated files and keep the single managed root `auth.subhajitkey` private (previously downloaded legacy `key.subhajitkey` copies may still authenticate). Only a deleted run's verified managed subfolders are trashed; full [account sign-in and folder rules](docs/console-sync.md).
