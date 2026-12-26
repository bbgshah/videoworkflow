import { resolvePresets } from '../presets/catalog.mjs'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { check } from '../check.mjs'
import ink from '../styles/ink.json' with { type: 'json' }
import { branding, stage, loadImage } from './stage.mjs'
import { place } from '../assets/layers.mjs'
import { srt } from './timeline.mjs'

// Prepare the runner from approved local SVG art and an alignment. A run
// supplies its own painter, never executable code inside the plan.
export async function scene(planPath, alignment, paint) {
  const file = realpathSync(planPath),
    root = dirname(file)
  const plan = JSON.parse(readFileSync(file, 'utf8'))
  const { format, cues } = check(plan, alignment)
  if (!cues || typeof paint !== 'function') throw Error('Provide an alignment and a frame painter')
  const images = new Map()
  for (const id of new Set(plan.beats.flatMap((b) => b.layers))) {
    const path = realpathSync(resolve(root, plan.assets[id].file))
    if (!path.startsWith(root + sep)) throw Error('Art outside plan folder: ' + id)
    images.set(id, await loadImage(readFileSync(path)))
  }
  const [w, h] = ink.design[format]
  const beats = new Map(plan.beats.map((b) => [b.id, b]))
  const drawFrame = stage(
    format,
    cues,
    await branding(),
    (ctx, shot) => {
      const beat = beats.get(shot.beat.id)
      function sprite(id, x, y, width, height) {
        if (!beat.layers.includes(id)) throw Error('Undeclared layer ' + id + ' in ' + beat.id)
        place(ctx, images.get(id), x, y, width, height, ...plan.assets[id].pivot)
      }
      paint(ctx, shot, sprite, beat)
    },
    resolvePresets(plan.presets, plan),
  )
  // Only pass render to renderCodeAnimation after the workflow's backend gate.
  return {
    render: { width: w * 2, height: h * 2, fps: ink.fps, duration: alignment.duration, drawFrame },
    cues,
    subtitles: srt(cues),
  }
}
