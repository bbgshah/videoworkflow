import { wordAt } from '../../skills/short/scripts/b-word-cues.mjs'

// Each beat spans from its first aligned word until the next beat.
// Occurrences are zero-based and refer to the full recording.
export function timeline({ words, beats, duration, lead = 0 }) {
  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Number.isFinite(lead) ||
    lead < 0 ||
    !Array.isArray(words) ||
    !words.length ||
    !Array.isArray(beats) ||
    !beats.length
  )
    throw Error('Expected a positive duration, nonnegative lead, words and beats')
  const ids = new Set()
  let last = -1
  for (const { start, end } of words) {
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start < last ||
      end <= start ||
      end + lead > duration + 0.001
    )
      throw Error('Verify alignment against the final narration')
    last = start
  }
  const onset = ({ word, occurrence }) => wordAt(words, word, { lead, occurrence, shotEnd: duration })
  const cues = beats.map((b) => {
    if (!b.id || ids.has(b.id) || !b.caption?.trim() || /[\r\n]/.test(b.caption))
      throw Error('Expected a unique beat ID and one caption line')
    ids.add(b.id)
    return { id: b.id, caption: b.caption, spoken: onset(b.first), contact: onset(b.action) }
  })
  return cues.map((cue, i) => {
    const start = i === 0 ? 0 : cue.spoken
    const end = cues[i + 1]?.spoken ?? duration
    if (cue.spoken >= end || cue.contact < cue.spoken || cue.contact >= end)
      throw Error('Order or action outside beat ' + cue.id)
    return { ...cue, start, end }
  })
}

function timestamp(t) {
  const n = Math.round(t * 1000)
  return (
    [Math.floor(n / 3600000), Math.floor(n / 60000) % 60, Math.floor(n / 1000) % 60]
      .map((v) => String(v).padStart(2, '0'))
      .join(':') +
    ',' +
    String(n % 1000).padStart(3, '0')
  )
}
export function srt(cues) {
  return cues
    .map(
      (b, i) =>
        i + 1 + '\n' + timestamp(b.spoken) + ' --> ' + timestamp(b.end) + '\n' + b.caption + '\n',
    )
    .join('\n')
}
