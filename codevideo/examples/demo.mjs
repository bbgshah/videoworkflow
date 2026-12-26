// Synthetic alignments for local style tests only. Replace the entire plan and art.
import ink from '../styles/ink.json' with { type: 'json' }
import { actor } from '../assets/actor.mjs'
import { branding, stage, camera, air } from '../motion/stage.mjs'
import { ease, spring, gesture, pulse } from '../motion/curves.mjs'
import { timeline } from '../motion/timeline.mjs'
import plan from './plan.json' with { type: 'json' }
import alignment from './alignment.json' with { type: 'json' }
import { world } from './worlds.mjs'

export function practicePlan(topic) {
  if (topic === 'botany') return { ...alignment, beats: plan.beats }
  const words = alignment.words.map((w, i) => ({
    ...w,
    word: 'This shell glows at midnight'.split(' ')[i],
  }))
  return {
    ...alignment,
    words,
    beats: [
      { id: 'reveal', first: { word: 'This' }, action: { word: 'glows' }, caption: 'This shell glows' },
      { id: 'reaction', first: { word: 'at' }, action: { word: 'midnight' }, caption: 'at midnight!' },
    ],
  }
}

export async function example(topic, format, presets = {}) {
  const [width, height] = ink.design[format],
    sea = topic === 'abyss'
  const art = await world(topic, width, height),
    cues = timeline(practicePlan(topic))
  const reveal = cues[0].contact
  const draw = stage(
    format,
    cues,
    await branding(),
    (c, shot) => {
      const { w, h, t, beat, p } = shot
      const wide = w > h,
        sign = sea ? -1 : 1
      const act = gesture(t, reveal, 0.54, 1.44, 0.68)
      const answer = gesture(t, cues[1].contact, 0.42, 0.32, 0.61)
      const close = beat.id === 'reaction'
      const z = (wide ? 0.94 : 1.23) * (close ? (sea ? 1.21 : 1.32) : 1)
      const walked = sea ? 0 : 56 * ease(t / 0.92)
      const x = w * 0.5 - sign * ((wide ? 114 : 49) + (sea ? 12 * Math.sin(2 * t) : 56 - walked) * z)
      const layer = camera(shot, { pan: sign * 11 * (0.5 - p), zoom: close ? 0.04 : 0 })
      layer(c, 0.42, () => art.backdrop(c, t))
      layer(c, 1, () =>
        actor(c, t, art.cast, {
          x,
          floor: h * (close ? 0.87 : 0.7),
          scale: z,
          side: sign,
          distance: walked,
          walk: sea ? 0 : 1 - ease((t - 0.62) / 0.3),
          mood: close ? (sea ? 'shock' : 'joy') : t < reveal ? 'smug' : 'worry',
          hand: [sign * (89 + 34 * act.reach), 128 - 89 * act.reach],
          arm: 0.13 + 0.78 * answer.reach,
          lookX: sign * (0.13 + 0.8 * act.look),
          lookY: 0.53 - 0.94 * act.reach,
          brow: answer.look,
          lean: sea ? 4 * Math.sin(3 * t) + 7 * act.recoil : -6 * act.recoil,
          tilt: sign * (6 - 12 * act.look + 9 * answer.reach),
          nod: 6 * pulse((t - reveal) / 0.4),
          jump: sea ? 23 + 13 * Math.sin(3 * t) : 20 * pulse((t - beat.contact) / 0.51),
          wrist: sign * (12 - 7 * spring(t / 0.71)),
          prop: (ctx) => art.prop(ctx, t - reveal),
        }),
      )
      layer(c, 1.4, () => art.foreground(c, t))
      air(c, shot, sea ? 4 : 0)
    },
    presets,
  )
  return { draw, cues }
}
