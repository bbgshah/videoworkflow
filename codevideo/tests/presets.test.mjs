import test from 'node:test'
import assert from 'node:assert/strict'
import { resolvePresets, progress, validate } from '../presets/catalog.mjs'
import { check } from '../check.mjs'
import plan from '../examples/plan.json' with { type: 'json' }
import { example } from '../examples/demo.mjs'
import { createCanvas } from '../motion/stage.mjs'

const ids = { motion: 'motion-0708975ed38fb9b0', style: 'style-8eac53b09642abad' }
test('the catalog always supplies both controls and rejects invalid IDs', () => {
  assert.deepEqual(resolvePresets(), resolvePresets(ids))
  assert.deepEqual(resolvePresets({ motion: ids.motion }), resolvePresets(ids))
  assert.deepEqual(resolvePresets({}), resolvePresets(plan.presets))
  assert.deepEqual(Object.keys(resolvePresets()).sort(), ['motion', 'style'])
  assert.doesNotThrow(() => check({ ...plan, presets: ids }))
  assert.throws(() => check({ ...plan, presets: { motion: '../private' } }))
  assert.throws(() => resolvePresets({ style: 'style-0000000000000000' }))
  assert.throws(() => resolvePresets({ style: ids.motion }))
  assert.throws(() => validate({ style: { palette: ['#FFFFFF', 'file:///tmp/no'] } }))
  const palette = ['#112233', '#FFEEDD']
  const mix = resolvePresets(ids, { palette, captionPreset: 'brand' })
  assert.deepEqual(mix.style.palette, palette)
  assert.equal(mix.style.captionEstimate, null)
  assert.deepEqual(mix.motion, resolvePresets(ids).motion)
  assert.throws(() => resolvePresets(ids, { captionPreset: 'style-0000000000000000' }))
  assert.throws(() => resolvePresets(ids, { palette: ['#123456', 'bad'] }))
  const m = resolvePresets(ids).motion
  assert.equal(progress(m.curve, 0), 0)
  assert.equal(progress(m.curve, 1), 1)
  assert.throws(() => validate({ motion: { ...m, roll: 100 } }))
  assert.throws(() => validate({ motion: { ...m, curve: [0, 0.5, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 1] } }))
})
test('style and motion can each be applied without changing voice cues or defaults', async () => {
  const c = createCanvas(270, 480).getContext('2d')
  async function capture(controls) {
    const { draw, cues } = await example('botany', 'short', controls)
    draw(c, 0.56)
    return { cues, pixels: Buffer.from(c.getImageData(0, 0, 270, 480).data) }
  }
  const original = await capture({})
  const { motion, style } = resolvePresets()
  for (const selection of [{ style }, { motion }, { motion, style }]) {
    const frame = await capture(selection)
    assert.deepEqual(frame.cues, original.cues)
    assert.ok(!frame.pixels.equals(original.pixels))
  }
  assert.ok((await capture(resolvePresets())).pixels.equals((await capture(resolvePresets(ids))).pixels))
})
