import { progress } from '../presets/catalog.mjs'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import ink from '../styles/ink.json' with { type: 'json' }
import { ease, spring, pulse, radians } from './curves.mjs'

const require = createRequire(new URL('../../skills/short/package.json', import.meta.url))
export const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas')
let ready = false
export async function branding() {
  if (!ready) {
    const font = readFileSync(new URL('../assets/.local/OpenSans-ExtraBold.ttf', import.meta.url))
    if (
      createHash('sha256').update(font).digest('hex') !==
        '0fcbdb5cbeea00ae532352c7c94a7d288ebc911ba85f4d595012032dcab64ba8' ||
      !GlobalFonts.register(font, ink.captions.family)
    )
      throw Error('Run python3 codevideo/assets/font.py')
    ready = true
  }
  const b64 = readFileSync(new URL('../../assets/Pidailey-logo.png.b64', import.meta.url), 'utf8')
  return loadImage(Buffer.from(b64, 'base64'))
}

// Draw all scene layers before the caption and mark. Plans use logical units at 2x.
export function stage(format, cues, logo, paint, presets = {}) {
  const size = ink.design[format]
  if (!Array.isArray(size) || !cues.length || !logo)
    throw Error('Expected short or video, a timeline and logo')
  const [w, h] = size
  return function drawFrame(c, t) {
    const b = cues.find((b) => t >= b.start && t < b.end)
    if (!b) throw Error('Time outside timeline: ' + t)
    c.save()
    c.scale(c.canvas.width / w, c.canvas.height / h)
    try {
      const u = t - b.start,
        p = u / (b.end - b.start)
      c.save()
      try {
        paint(c, { w, h, t, u, p, beat: b, cue: b.contact - b.start, presets })
        // Apply a restrained split tone before caption and brand overlays.
        if (presets.style) {
          const { palette } = presets.style
          const tint = c.createLinearGradient(0, 0, 0, h)
          tint.addColorStop(0, palette.at(-1))
          tint.addColorStop(0.62, palette[Math.floor((palette.length - 1) / 2)])
          tint.addColorStop(1, palette[0])
          const composition = presets.style.composition
          c.globalAlpha = composition ? 0.06 + composition.saturation * 0.09 : 0.095
          c.fillStyle = tint
          c.fillRect(0, 0, w, h)
        }
      } finally {
        c.restore()
      }
      if (t >= b.spoken) {
        const cap = ink.captions,
          estimate = presets.style?.captionEstimate
        const baseline = estimate ? Math.min(0.8, Math.max(0.72, estimate.baseline)) : cap.baseline
        const factor = estimate ? Math.min(1.08, Math.max(0.92, estimate.letterHeight / 0.025)) : 1
        const size = (format === 'short' ? cap.size : 28) * factor
        c.save()
        try {
          c.translate(w / 2, h * baseline + 6 * (1 - ease((t - b.spoken) / 0.16)))
          const scale = 0.93 + 0.07 * spring((t - b.spoken) / 0.2)
          c.scale(scale, scale)
          c.font = size + 'px "' + cap.family + '"'
          c.textAlign = 'center'
          c.lineJoin = 'round'
          c.fillStyle = ink.ivory
          c.strokeStyle = ink.ink
          c.lineWidth = cap.stroke
          const fit = Math.min(1, (w * cap.width) / c.measureText(b.caption).width)
          if (fit < 0.76) throw Error('Split long caption at a word boundary: ' + b.id)
          c.scale(fit, fit)
          c.strokeText(b.caption, 0, 0)
          c.fillText(b.caption, 0, 0)
        } finally {
          c.restore()
        }
      }
      c.globalAlpha = 0.95
      c.drawImage(logo, w - 43, 13, 28, 31.5)
    } finally {
      c.restore()
    }
  }
}

// The returned function places a far plane, actor plane or foreground in
// the same shot. Move the world at depth 1 and reduce distant layer travel.
export function camera({ w, h, u, p, presets }, { pan = 0, rise = 0, zoom = 0, roll = 0 } = {}) {
  const cam = ink.camera
  const motion = presets?.motion
  let travel = cam.travel * ease(p) + cam.settle * (1 - spring(u / cam.settleSeconds))
  if (motion) {
    const q = progress(motion.curve, p)
    pan += w * motion.pan[0] * (q - 0.5)
    rise += h * motion.pan[1] * (q - 0.5)
    roll += motion.roll * (q - 0.5)
    travel = motion.zoom >= 0 ? motion.zoom * q : -motion.zoom * (1 - q)
  }
  return (c, depth, draw) => {
    const x = pan * depth,
      y = rise * depth,
      a = radians(roll)
    const guard = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(w / h, h / w)
    const z = Math.max(
      guard * (1 + 2 * Math.max(Math.abs(x) / w, Math.abs(y) / h)) * 1.004,
      cam.base + travel + zoom * depth,
    )
    c.save()
    c.translate(w / 2 + x, h / 2 + y)
    c.rotate(a)
    c.scale(z, z)
    c.translate(-w / 2, -h / 2)
    try {
      draw()
    } finally {
      c.restore()
    }
  }
}

export function spark(c, x, y, r, color = ink.gold) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      d = i % 2 ? 0.22 : 1
    c.lineTo(Math.cos(a) * d * 0.74, Math.sin(a) * d)
  }
  c.fill()
  c.restore()
}
export function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function air(c, { t, w, h }, seed = 0) {
  c.save()
  for (let j = 0; j < 29; j++) {
    const x = (j * 213 + seed + 9 * t + 12 * Math.sin(t * 1.7 + j) + w) % w,
      y = (((j * 37 - 15 * t) % h) + h) % h
    c.globalAlpha = 0.12 + 0.3 * pulse((t * 0.47 + j * 0.213) % 1)
    spark(c, x, y, 2 + (j % 4), ink.ivory)
  }
  c.restore()
}
