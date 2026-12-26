// Smoke-render generated controls on original fixtures. No production media,
// source footage, model keys, run state or writable output is needed here.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { example } from '../examples/demo.mjs'
import { createCanvas } from '../motion/stage.mjs'
import { validate } from './catalog.mjs'
import ink from '../styles/ink.json' with { type: 'json' }

const recipes = validate(JSON.parse(readFileSync(0, 'utf8')))
if (!Object.keys(recipes).length) throw Error('Empty selection')
for (const [topic, format] of [
  ['botany', 'short'],
  ['abyss', 'video'],
]) {
  const [w, h] = ink.design[format],
    c = createCanvas(w, h).getContext('2d')
  const { draw } = await example(topic, format, recipes)
  const { draw: baseline } = await example(topic, format)
  function frame(fn, t) {
    c.clearRect(0, 0, w, h)
    fn(c, t)
    const data = c.getImageData(0, 0, w, h).data
    for (let i = 3; i < data.length; i += 4)
      if (data[i] < 249) throw Error('Uncovered frame in ' + format)
    return createHash('sha256').update(data).digest('hex')
  }
  const first = frame(draw, 0.42)
  if (first === frame(baseline, 0.42)) throw Error('Preset has no visible effect')
  const frames = [0.1, 0.42, 0.74, 1.29, 1.51, 2.05, 3.47].map((t) => frame(draw, t))
  if (first !== frames[1] || new Set(frames).size !== frames.length)
    throw Error('Frozen or nondeterministic fixture')
}
