import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import catalog from './index.json' with { type: 'json' }

function range(x, a, b) {
  if (!Number.isFinite(x) || x < a || x > b) throw Error('Preset value outside bounds')
}
export function validate(recipes) {
  if (!recipes || typeof recipes !== 'object' || Array.isArray(recipes))
    throw Error('Invalid preset selection')
  for (const [kind, v] of Object.entries(recipes)) {
    if (kind === 'style') {
      if (
        !Array.isArray(v.palette) ||
        v.palette.length < 2 ||
        v.palette.length > 6 ||
        !v.palette.every((c) => /^#[0-9A-F]{6}$/.test(c))
      )
        throw Error('Invalid palette')
      if (v.composition !== undefined) {
        for (const k of ['luma','contrast','saturation','edgeDensity','edgeX','edgeY'])
          range(v.composition[k], 0, 1)
      }
      if (v.captionEstimate !== null) {
        range(v.captionEstimate.baseline, 0, 1)
        range(v.captionEstimate.letterHeight, 0, 0.11)
      }
    } else if (kind === 'motion') {
      range(v.beatSeconds, 0.001, 7200)
      range(v.localMotion, 0, 1)
      range(v.roll, -2, 2)
      range(v.zoom, -0.12, 0.12)
      if (!Array.isArray(v.pan) || v.pan.length !== 2) throw Error('Invalid pan')
      v.pan.forEach((x) => range(x, -0.07, 0.07))
      if (!Array.isArray(v.curve) || v.curve.length !== 9 || v.curve[0] !== 0 || v.curve[8] !== 1)
        throw Error('Invalid speed curve')
      v.curve.forEach((x, i) => range(x, v.curve[i - 1] ?? 0, 1))
      for (const [label, n] of Object.entries(v.transitions)) {
        if (
          !['cut', 'jump', 'flash', 'fade', 'dissolve', 'wipe', 'other'].includes(label) ||
          !Number.isSafeInteger(n) ||
          n < 1
        )
          throw Error('Invalid transition count')
      }
    } else throw Error('Unknown preset kind')
  }
  return recipes
}

export function resolvePresets(ids = {}, plan = {}) {
  const recipes = {}
  if (!ids || Array.isArray(ids) || typeof ids !== 'object') throw Error('Expected preset IDs')
  if (catalog.schema !== 'pidailey.catalog.v1' || !catalog.defaults?.motion || !catalog.defaults?.style)
    throw Error('Missing default preset pair')
  for (const [kind, id] of Object.entries({ ...catalog.defaults, ...ids })) {
    if (
      !['style', 'motion'].includes(kind) ||
      typeof id !== 'string' ||
      !new RegExp('^' + kind + '-[a-f0-9]{16}$').test(id)
    )
      throw Error('Invalid preset ID')
    const path = 'codevideo/' + (kind === 'style' ? 'styles' : 'motion') + '/learned/' + id + '.json'
    if (catalog.presets[id]?.path !== path) throw Error('Preset absent from index: ' + id)
    const bytes = readFileSync(new URL('../../' + path, import.meta.url))
    const record = JSON.parse(bytes)
    if (
      record.schema !== 'pidailey.' + kind + '.v1' ||
      id !== kind + '-' + createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    )
      throw Error('Damaged preset: ' + id)
    recipes[kind] = record.controls
  }
  validate(recipes)
  if (plan.captionPreset !== undefined) {
    const key = plan.captionPreset
    recipes.style.captionEstimate = key === 'brand' ? null :
      key === ids.style ? recipes.style.captionEstimate :
      resolvePresets({ style: key }).style.captionEstimate
  }
  if (plan.palette !== undefined) recipes.style.palette = plan.palette
  return validate(recipes)
}

// The curve is cumulative within-shot motion energy, resampled onto the new beat.
export function progress(curve, p) {
  const x = Math.max(0, Math.min(1, p)) * 8,
    i = Math.min(7, Math.floor(x))
  return curve[i] + (x - i) * (curve[i + 1] - curve[i])
}
