import ink from '../styles/ink.json' with { type: 'json' }
import { clamp, step, elbow, radians } from '../motion/curves.mjs'

const { ink: K, ivory: F, outline: O, rig } = ink
function ellipse(c, x, y, w, h, color, line = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
  if (line) {
    c.strokeStyle = K
    c.lineWidth = line
    c.stroke()
  }
}
function stroke(c, color, width, ...points) {
  c.beginPath()
  c.moveTo(...points.shift())
  for (const p of points) p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export const moods = ['neutral', 'flat', 'smug', 'joy', 'shock', 'worry', 'panic', 'angry', 'talk']

function face(c, t, p, cast) {
  const { lookX, lookY, brow, mood } = p
  const wide = ['worry', 'panic', 'shock'].includes(mood)
  const blink = p.blink ?? ((t + cast.offset) % rig.blinkPeriod < rig.blinkLength && !wide)
  const g = c.createLinearGradient(0, -48, 0, 72)
  g.addColorStop(0, '#FFFEF5')
  g.addColorStop(0.65, ink.face)
  g.addColorStop(1, '#EBC7BF')
  ellipse(c, 0, 0, rig.headRadius, 72, g, O.silhouette)
  cast.hair?.(c, t, p)
  c.translate(7 * lookX, 3 + 3 * lookY)
  for (const j of [-1, 1]) {
    const a = j * 28,
      gx = a + lookX * (wide ? 8 : 4),
      gy = -5 + lookY * (wide ? 7 : 4)
    if (blink || mood === 'joy') stroke(c, K, 5, [a - 13, 0], [a, mood === 'joy' ? -14 : 2, a + 13, 0])
    else {
      if (wide) ellipse(c, a, -5, 18, 20, 'white', 3)
      ellipse(c, gx, gy, wide ? 4.8 : 6, wide ? 6 : 10, K)
      ellipse(c, gx + 1.5, gy - 3, 1.8, 2, F)
      if (['angry', 'flat'].includes(mood)) {
        c.fillStyle = ink.face
        c.fillRect(a - 11, -19, 22, 13)
        stroke(c, K, 4, [a - 14, -6], [a + 14, -6])
      }
    }
    const y = (wide ? -31 : -21) - 6 * brow - 2 * Math.sin(t * 6 + cast.offset)
    const h = mood === 'angry' ? 8 : ['panic', 'worry'].includes(mood) ? -6 : 1
    stroke(c, K, 5, [a - 14 * j, y + h], [a, y - 4, a + 14 * j, y - h])
    if (mood === 'joy') ellipse(c, j * 43, 14, 11, 5, '#F8756769')
  }
  if (mood === 'joy' || mood === 'panic' || (mood === 'talk' && p.jaw > 0.12)) {
    const h = mood === 'joy' ? 12 : mood === 'panic' ? 20 : 2 + 13 * p.jaw
    const w = mood === 'talk' ? 10 + 8 * p.jaw + 3 * Math.sin(t * 19) : 24
    ellipse(c, 0, 27, w, h, K)
    if (h > 7) {
      ellipse(c, 0, 27 + 0.53 * h, w * 0.56, 0.28 * h, '#E85365')
      c.fillStyle = F
      c.fillRect(-0.58 * w, 27 - h * 0.8, w * 1.16, 3)
    }
  } else if (mood === 'shock') ellipse(c, 0, 27, 10, 13, K)
  else
    stroke(
      c,
      K,
      O.feature,
      [-16, 25],
      [3, 25 + ({ worry: -10, angry: -4, smug: 17 }[mood] ?? 0), 17, mood === 'smug' ? 20 : 25],
    )
  if (['panic', 'worry'].includes(mood)) {
    const y = 19 + 4 * Math.sin(t * 5)
    ellipse(c, 47, y, 6, 10, ink.sweat, O.detail)
    ellipse(c, 45, y - 3, 2, 3, F)
  }
}

// Cast callbacks draw in local coordinates. Each hand owns its prop transform.
export function actor(c, t, cast, pose) {
  const p = {
    scale: 1,
    side: 1,
    mood: 'neutral',
    jump: 0,
    lean: 0,
    tilt: 0,
    nod: 0,
    lookX: 0,
    lookY: 0,
    brow: 0,
    lift: 0,
    arm: 0,
    wrist: 0,
    jaw: 0,
    distance: 0,
    walk: 0,
    depth: 0,
    ...pose,
  }
  if (
    ![p.x, p.floor, p.scale, t, cast.offset].every(Number.isFinite) ||
    p.scale <= 0 ||
    ![-1, 1].includes(p.side) ||
    !moods.includes(p.mood) ||
    !cast.coat ||
    !cast.shade
  )
    throw Error('Check actor position, scale, side, mood, offset and colors')
  const { swing, hip, feet } = step(p.distance, p.walk, p.depth)
  const bob = hip + 1.9 * Math.sin(3.7 * t + cast.offset)
  c.save()
  c.translate(p.x, p.floor)
  c.scale(p.scale, p.scale)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  ellipse(c, 4, 0, 92 / (1 + p.jump / 140), 13 / (1 + p.jump / 125), '#24142550')
  c.translate(0, -rig.footY - p.jump)
  for (const f of feet) {
    const pts = [
      [22 * f.side, 151 + bob],
      [f.kneeX, f.kneeY],
      [f.x, f.y],
    ]
    stroke(c, K, 27, ...pts)
    stroke(c, cast.trousers ?? '#383553', 18, ...pts)
    c.save()
    c.translate(f.x, f.y)
    c.rotate(radians(f.angle))
    ellipse(c, 0, 0, 20, 9, cast.shoes ?? F, 4)
    stroke(c, '#CB9976', 3, [-13, 5], [13, 5])
    c.restore()
  }
  c.translate(0, rig.hipY + bob)
  c.rotate(radians(p.lean - 2.6 * swing))
  c.translate(0, -rig.hipY)
  const g = c.createLinearGradient(-53, 0, 53, 0)
  for (const [at, col] of [
    [0, cast.shade],
    [0.31, cast.coat],
    [0.7, cast.coat],
    [1, cast.shade],
  ])
    g.addColorStop(at, col)
  c.beginPath()
  c.moveTo(-42, 52)
  c.lineTo(42, 52)
  c.lineTo(54, 174)
  c.lineTo(-54, 174)
  c.closePath()
  c.fillStyle = g
  c.fill()
  c.strokeStyle = K
  c.lineWidth = O.silhouette
  c.stroke()
  c.save()
  cast.costume?.(c, t, p)
  c.restore()
  function sleeve(j, x, y) {
    const points = [[41 * j, 89], elbow(j, x, y), [x, y]]
    stroke(c, K, 32, ...points)
    stroke(c, cast.coat, 23, ...points)
    ellipse(c, x, y, 15, 14, F, 4)
  }
  const d = p.side,
    arm = clamp(p.arm)
  sleeve(
    -d,
    -d * (65 + 37 * arm + 8 * Math.sin(Math.PI * arm)) + 18 * swing,
    143 - 101 * arm - 9 * Math.abs(swing),
  )
  c.save()
  c.translate(5 * p.lookX + 3 * swing, p.nod + 2 * Math.sin(t * 4 + cast.offset))
  c.rotate(radians(p.tilt + 2.5 * Math.sin(t * 3.4 + cast.offset) + 3 * swing))
  face(c, t, p, cast)
  c.restore()
  const [x, y] = p.hand ?? [
    d * (65 + 39 * p.lift + 12 * Math.sin(p.lift * Math.PI)) - 15.3 * swing,
    143 - 120 * p.lift - 6 * Math.abs(swing),
  ]
  sleeve(d, x, y)
  if (p.prop) {
    c.save()
    c.translate(x, y)
    c.rotate(radians(p.wrist))
    p.prop(c, t, p)
    ellipse(c, -d * 8, 5, 11, 12, F, 3)
    c.restore()
  }
  c.restore()
}
