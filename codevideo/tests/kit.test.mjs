import test from 'node:test'
import assert from 'node:assert/strict'
import { step, gesture, mouth } from '../motion/curves.mjs'
import { timeline, srt } from '../motion/timeline.mjs'
import { check } from '../check.mjs'
import plan from '../examples/plan.json' with { type: 'json' }
import timing from '../examples/alignment.json' with { type: 'json' }

test('the support foot stays planted in world space, then lifts', () => {
  for (const dir of [-1, 1]) {
    const contact = (d) => dir * d + step(dir * d).feet[0].x
    assert.ok(Math.abs(contact(1) - contact(37)) < 1e-6)
  }
  assert.ok(step(57).feet[0].y < 216)
})
test('gaze leads reach and the wrist lands on the trigger', () => {
  const before = gesture(0.61, 1)
  assert.ok(before.look > 0 && before.reach === 0)
  const at = gesture(1, 1)
  assert.equal(at.reach, 1)
  assert.ok(at.pressure > 0.999)
  assert.equal(mouth(new Float32Array(90), 1000, 0.02), 0)
  assert.ok(mouth(new Float32Array(90).fill(0.1), 1000, 0.02) > 0.95)
})
test('one timeline drives the action, captions and SRT with lead applied once', () => {
  const result = check(plan, { ...timing, lead: 0.15 })
  assert.equal(result.cues[0].contact, 0.89)
  assert.match(srt(result.cues), /00:00:00,210 --> 00:00:01,660/)
  assert.equal(result.cues[1].end, timing.duration)
})
test('reject dangling art, invalid clip use, reordered or ambiguous words', () => {
  const p = structuredClone(plan)
  delete p.assets.pot
  assert.throws(() => check(p), /Bad asset/)
  assert.throws(() => check({ ...plan, format: 'clip' }))
  assert.throws(() => timeline({ ...timing, beats: plan.beats.toReversed() }))
  assert.throws(() =>
    check(plan, { ...timing, words: [...timing.words, { word: 'it', start: 1, end: 1.1 }] }),
  )
  assert.throws(
    () => check(plan, { ...timing, words: [...timing.words, { word: 'sprout', start: 2.6, end: 3 }] }),
    /repeated word/,
  )
})
