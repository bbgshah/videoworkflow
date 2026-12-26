// Explicit scratch output only. Never write production reports or approvals here.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createCanvas } from '../motion/stage.mjs'
import { srt } from '../motion/timeline.mjs'
import { topics, artwork } from './worlds.mjs'
import { example } from './demo.mjs'
import ink from '../styles/ink.json' with { type: 'json' }

const out = process.argv[2]
if (!out) throw Error('Pass a fresh scratch directory')
mkdirSync(out)
for (const format of ['short', 'video']) {
  const [w, h] = ink.design[format],
    tile = 0.45
  const sheet = createCanvas(w * tile * 5, h * tile * 2)
  for (const [row, topic] of topics.entries()) {
    const { draw, cues } = await example(topic, format)
    const dir = join(out, format + '-' + topic)
    mkdirSync(dir)
    for (const [name, body] of Object.entries(artwork(topic, w, h)))
      writeFileSync(join(dir, name + '.svg'), body)
    writeFileSync(join(dir, 'cues.json'), JSON.stringify(cues, null, 2))
    writeFileSync(join(dir, 'captions.srt'), srt(cues))
    const frame = createCanvas(2 * w, 2 * h)
    for (const [col, t] of [0.1, 0.74, 1.3, 2.22, 3.2].entries()) {
      draw(frame.getContext('2d'), t)
      sheet.getContext('2d').drawImage(frame, w * tile * col, h * tile * row, w * tile, h * tile)
    }
  }
  writeFileSync(join(out, format + '.png'), sheet.toBuffer('image/png'))
}
