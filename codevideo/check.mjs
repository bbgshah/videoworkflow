// Read-only handoff checks. This has no access to workflow state or approvals.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { timeline } from './motion/timeline.mjs'
import { resolvePresets } from './presets/catalog.mjs'
import ink from './styles/ink.json' with { type: 'json' }

export function check(plan, alignment) {
  if (
    plan.style !== ink.id ||
    !['short', 'video'].includes(plan.format) ||
    !plan.topic?.trim() ||
    !Array.isArray(plan.beats) ||
    !plan.beats.length
  )
    throw Error('Missing topic, style, format or beats')
  resolvePresets(plan.presets, plan)
  const ids = new Set()
  for (const b of plan.beats) {
    if (!/^[a-z][a-z0-9_-]*$/.test(b.id ?? '') || ids.has(b.id))
      throw Error('Missing or duplicate beat ID')
    ids.add(b.id)
    for (const value of [b.first?.word, b.action?.word, b.caption, b.change, b.reaction, b.composition])
      if (typeof value !== 'string' || !value.trim()) throw Error('Incomplete visual handoff at ' + b.id)
    if (!Array.isArray(b.layers) || !b.layers.length) throw Error('Missing layers at ' + b.id)
    for (const key of b.layers) {
      const a = Object.hasOwn(plan.assets ?? {}, key) ? plan.assets[key] : null
      if (
        !a ||
        !['far', 'subject', 'prop', 'near', 'fx'].includes(a.plane) ||
        !Array.isArray(a.pivot) ||
        a.pivot.length !== 2 ||
        !a.pivot.every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ||
        !/^[\w-]+(?:\/[\w-]+)*\.svg$/.test(a.file ?? '')
      )
        throw Error('Bad asset or pivot at ' + b.id + ' / ' + key)
    }
  }
  const cues = alignment ? timeline({ ...alignment, beats: plan.beats }) : null
  return { style: plan.style, format: plan.format, beats: ids.size, cues }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, timing] = process.argv.slice(2)
  if (!file) throw Error('Usage: node codevideo/check.mjs plan.json [alignment.json]')
  const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
  console.log(JSON.stringify(check(read(file), timing ? read(timing) : null), null, 2))
}
