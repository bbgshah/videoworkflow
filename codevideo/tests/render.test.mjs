import test from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '../motion/stage.mjs'
import { example } from '../examples/demo.mjs'
import { topics } from '../examples/worlds.mjs'
import ink from '../styles/ink.json' with { type: 'json' }
import { createHash } from 'node:crypto'

for (const format of ['short', 'video']) {
  const [w, h] = ink.design[format]
  test(format + ' • both art packs move, fill the edges and seek deterministically', async () => {
    const results = []
    for (const topic of topics) {
      const { draw } = await example(topic, format)
      const canvas = createCanvas(w, h),
        c = canvas.getContext('2d')
      function frame(t) {
        c.clearRect(0, 0, w, h)
        draw(c, t)
        const data = c.getImageData(0, 0, w, h).data
        for (const j of [0, w - 1, (h - 1) * w, w * h - 1]) assert.ok(data[j * 4 + 3] >= 250)
        return data
      }
      const hash = (t) => createHash('sha256').update(frame(t)).digest('hex')
      const first = hash(0.1)
      let prev = frame(0)
      for (let n = 1; n <= 7; n++) {
        const curr = frame(n * 0.5)
        let sum = 0
        for (let j = 0; j < curr.length; j += 4)
          sum +=
            Math.abs(curr[j] - prev[j]) +
            Math.abs(curr[j + 1] - prev[j + 1]) +
            Math.abs(curr[j + 2] - prev[j + 2])
        assert.ok(sum / (3 * h * w) > 0.8, topic + ' holds at ' + n / 2)
        prev = curr
      }
      assert.equal(hash(0.1), first)
      results.push(first)
    }
    assert.notEqual(results[0], results[1])
  })
}

import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import plan from '../examples/plan.json' with { type: 'json' }
import alignment from '../examples/alignment.json' with { type: 'json' }
import { artwork } from '../examples/worlds.mjs'
import { scene } from '../motion/scene.mjs'

test('run loader binds SVGs, timing and native render options', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ink-'))
  try {
    const file = join(dir, 'plan.json')
    writeFileSync(file, JSON.stringify(plan))
    await assert.rejects(() => scene(file, alignment, () => {}), /ENOENT/)
    for (const [name, svg] of Object.entries(artwork('botany', 540, 960)))
      writeFileSync(join(dir, name + '.svg'), svg)
    const { render, cues, subtitles } = await scene(file, alignment, (ctx, shot, sprite) => {
      sprite('house', 0, 0, shot.w, shot.h)
      sprite('pot', 220, 470, 84, 100)
    })
    assert.equal(render.width, 1080)
    assert.equal(render.height, 1920)
    assert.equal(render.fps, 30)
    const c = createCanvas(render.width, render.height).getContext('2d')
    render.drawFrame(c, cues[0].contact)
    assert.equal(c.getImageData(440, 880, 1, 1).data[3], 255)
    assert.match(subtitles, /Watch it sprout/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
