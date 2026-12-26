# Versions — pinned upstreams (2026-12-24)

| Skill group | Upstream | Pinned commit |
|---|---|---|
| yt_* (4) | https://github.com/Jakeschincariol/youtube-agent-skill | a2feb2104981a375ffd4f87ee04f4f5344ac43c6 |
| vyral_* (4) | https://github.com/vyralcontent/content-skills | 349e495d97029a3e6303a7510e3f39c73f36d8fe |
| ffmpeg_skill | https://github.com/kajisho5/ffmpeg-skill | 1613a319640d3c7795ead88772e50317bb980723 |
| rea-video (tool, not bundled) | https://github.com/JuneYaooo/rea-video | f5226aeb83968d03dc2f6a557e119accb34c44e9 |
| short, clip | owner's original skills | this repo |

Update rule: bump commit here + LICENSES.md in same PR; re-review diffs before adopting.

Pidailey Ink v1 is local source under `codevideo/`. Canvas is pinned in `skills/short/package-lock.json`. The font package and exact face are checksum-pinned in `codevideo/assets/font.py`. The local analysis adapter reads `rea_video.breakdown.v1`. Rea Video remains a separate install.
