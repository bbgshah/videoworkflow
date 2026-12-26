// Times in seconds. Angles passed to the art kit are degrees.
export const clamp = (x) => Math.max(0, Math.min(1, x))
export const mix = (a, b, u) => a + (b - a) * u
export const ease = (x) => {
  const q = clamp(x)
  return q * q * (3 - 2 * q)
}
export const spring = (x) => {
  const q = clamp(x)
  return 1 - (1 - q) ** 3 * Math.cos(5 * q)
}
export const pulse = (x) => Math.sin(Math.PI * clamp(x)) ** 2
export const radians = (degrees) => (Math.PI * degrees) / 180

// At the cue the wrist is at the target. Gaze leads and recoil follows.
export function gesture(t, cue, reach = 0.32, hold = 0.18, release = 0.44) {
  if (![t, cue, reach, hold, release].every(Number.isFinite) || reach <= 0 || hold < 0 || release <= 0)
    throw Error('Invalid gesture time')
  const until = (t - cue + reach) / reach
  return {
    look: ease((until + 0.46) * 1.6) - ease((t - cue - hold - 0.12) / release),
    reach: spring(until) - ease((t - cue - hold) / release),
    pressure: pulse((t - cue + 0.078) / 0.156),
    recoil: pulse((t - cue) / 0.33),
    lift: pulse(until),
  }
}

// The foot travels 38 design units on its support half-cycle. Pass actual
// signed distance divided by character scale. Keep distance continuous at stops.
export function step(distance, amount = 1, depth = 0) {
  const phase = Math.abs(distance) / 76,
    direction = Math.sign(distance) || 1
  const swing = amount * Math.sin(2 * Math.PI * phase)
  const hip = 4 * amount * Math.cos(4 * Math.PI * phase)
  const feet = [-1, 1].map((side) => {
    const h = (phase + (side > 0 ? 0.5 : 0)) % 1
    const up = h >= 0.5 ? Math.sin(Math.PI * (h - 0.5) * 2) : 0
    const toe = direction * amount * (h < 0.5 ? 1 - 4 * h : -1 + 2 * ease((h - 0.5) * 2))
    return {
      side,
      x: 23 * side + toe * (19 - 15 * depth),
      y: 216 - amount * up * 20 - 12 * depth * toe,
      kneeX: 22 * side + toe * 8 + direction * (3 + 19 * up * amount + hip * 0.53),
      kneeY: 186 + hip * 0.5 - up * amount * 12,
      angle: direction * (up * amount * 18 - 7 * toe),
    }
  })
  return { swing, hip, feet }
}

export function elbow(side, x, y) {
  const sx = side * 41,
    sy = 89,
    dx = x - sx,
    dy = y - sy,
    r = Math.max(1, Math.hypot(dx, dy))
  if (dy < 0) return [sx + 0.78 * dx, sy + dy * 0.34 + Math.min(24, r * 0.18)]
  const bend = Math.min(29, Math.sqrt(Math.max(5, 42 ** 2 - 0.25 * r * r)))
  return [sx + dx * 0.5 + ((side * dy) / r) * bend, sy + dy * 0.5 - ((side * dx) / r) * bend]
}

// Use normalized PCM from a verified speaking stem. This controls jaw
// opening only. Silence and time outside the speaking window stay closed.
export function mouth(samples, rate, time) {
  const a = Math.max(0, Math.floor((time - 0.013) * rate))
  const b = Math.min(samples.length, Math.ceil((time + 0.055) * rate))
  if (b <= a) return 0
  let sum = 0
  for (let i = a; i < b; i++) sum += samples[i] ** 2
  return clamp((32768 * Math.sqrt(sum / (b - a)) - 95) / 2350) ** 0.65
}
