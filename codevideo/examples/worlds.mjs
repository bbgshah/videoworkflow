// Two unrelated art packs. Supply new SVG planes, silhouettes, clothing,
// hand-sized sprites and secondary action for each production.
import { svg, wash, repeat, place } from '../assets/layers.mjs'
import { glow, spark, loadImage } from '../motion/stage.mjs'
import { ease, pulse } from '../motion/curves.mjs'

function conservatory(w, h) {
  return svg(
    w,
    h,
    wash('sky', ['#24336C', '#DA6F69', '#FFE994']) +
      `<rect width="${w}" height="${h}" fill="url(#sky)"/>
    <circle cx="${w * 0.76}" cy="${h * 0.23}" r="76" fill="#FFECAC"/>` +
      repeat(
        15,
        (j) =>
          `<path d="M${j * 83 - 60} ${h}v-${h * (0.5 + 0.09 * Math.sin(j * 23))}l44 -41 44 41v${h}Z" fill="#75435F" opacity=".53"/>`,
      ) +
      repeat(
        9,
        (j) =>
          `<path d="M${((j - 1) * w) / 6} ${h} V${h * 0.32} Q${((j - 1) * w) / 6} 63 ${w * 0.48} -48" fill="none" stroke="#264143" stroke-width="12"/>`,
      ) +
      repeat(
        4,
        (j) =>
          `<path d="M0 ${h * (0.09 + j * 0.17)}h${w}" stroke="#244347" stroke-width="9"/><path d="M0 ${h * (0.09 + j * 0.17) - 5}h${w}" stroke="#FFC77B" stroke-width="2"/>`,
      ) +
      repeat(
        24,
        (j) =>
          `<g transform="translate(${j * 51} ${h * 0.72})"><path d="M0 0v-136" stroke="#24504B" stroke-width="5"/>${repeat(8, (k) => `<ellipse cy="-${10 + 17 * k}" cx="${k % 2 ? 16 : -16}" rx="33" ry="11" fill="${['#165152', '#3F7766', '#789351'][(j + k) % 3]}" transform="rotate(${k % 2 ? -32 : 32} 0 -${10 + 17 * k})"/>`)}</g>`,
      ) +
      wash('floor', ['#AF6555', '#502939']) +
      `<path fill="url(#floor)" d="M0 ${h * 0.7}h${w}v${h}H0Z"/>` +
      repeat(
        22,
        (j) =>
          `<path d="M${w * 0.5 + (j - 10) * 44} ${h * 0.7}l${(j - 10) * 122} ${h * 0.31}" stroke="#63394B" stroke-width="3"/>`,
      ) +
      repeat(
        5,
        (j) => `<path d="M0 ${h * 0.7 + j * j * h * 0.018}h${w}" stroke="#F09D67" stroke-width="3"/>`,
      ),
  )
}

function reef(w, h) {
  return svg(
    w,
    h,
    wash('water', ['#43DCD2', '#135A8B', '#18143B']) +
      `<rect width="${w}" height="${h}" fill="url(#water)"/>` +
      repeat(
        15,
        (j) =>
          `<path d="M${j * 93} 0h${6 + 3 * j}l-255 ${h * 0.67}h-98Z" fill="#AEF9ED" opacity=".09"/>`,
      ) +
      repeat(
        32,
        (j) =>
          `<path d="M${j * 37 - 20} ${h * 0.9}q27 -130 56 -${h * (0.21 + 0.15 * Math.cos(j))}l55 46v280Z" fill="${j % 2 ? '#154862' : '#123452'}"/>`,
      ) +
      `<path d="M0 ${h * 0.7}Q${w / 2} ${h * 0.8} ${w} ${h * 0.7}v${h}H0Z" fill="#247988"/>` +
      repeat(
        60,
        (j) =>
          `<ellipse cx="${(j * 97) % w}" cy="${h * (0.76 + (0.21 * (j % 9)) / 9)}" rx="${(j % 12) + 3}" ry="3" fill="#133D62" opacity=".67"/>`,
      ) +
      repeat(
        12,
        (j) =>
          `<g transform="translate(${j % 2 ? w - 14 - j * 10 : j * 10} ${h * 0.8 + Math.sin(j) * 34}) scale(${0.6 + (j % 3) * 0.26})"><path d="M0 0Q30 -65 0 -145M12 -62l-44 -38v-41M14 -80l37 -44v-34" stroke="${['#EA6859', '#FFB96D', '#9C4270'][j % 3]}" fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></g>`,
      ),
  )
}

export const topics = ['botany', 'abyss']
export function artwork(topic, w, h) {
  if (!topics.includes(topic)) throw Error('Unknown demonstration topic')
  const sea = topic === 'abyss'
  const rim = 'stroke="#221627" stroke-width="5" stroke-linejoin="round"'
  return {
    background: (sea ? reef : conservatory)(w, h),
    head: svg(
      186,
      106,
      sea
        ? `<path d="M13 87Q16 -32 156 28L176 85Q88 48 13 87Z" fill="#DA5B2A" ${rim}/>
      <path d="M19 71Q101 40 166 70" stroke="#FCAC42" stroke-width="12" fill="none"/>
      <circle cx="91" cy="46" r="25" fill="#FFCB54" ${rim}/><circle cx="91" cy="46" r="14" fill="#FFFFE6" ${rim}/>`
        : `<path d="M21 102Q-6 20 71 26Q85 -4 123 22Q184 24 166 101L135 64L126 81L82 56L92 74L44 62Z" fill="#40223B" ${rim}/>
      <path d="M29 55Q70 18 153 46L157 61Q88 37 25 72Z" fill="#FFD354" ${rim}/>
      <path d="M136 42Q112 -5 164 6L146 41L181 21Q193 68 145 54Z" fill="#F66253" ${rim}/>`,
    ),
    coat: svg(
      102,
      105,
      sea
        ? `<path d="M14 2L26 99H78L91 2" stroke="#493334" stroke-width="13" fill="none"/>
      <rect x="18" y="23" width="66" height="55" rx="11" fill="#166170" ${rim}/>
      <circle cx="51" cy="48" r="19" fill="#95F9F4" ${rim}/><path d="M51 48l14 -7" stroke="#B43D30" stroke-width="5"/>`
        : `<path d="M12 0L24 37H78L90 0" stroke="#B67031" fill="none" stroke-width="10"/>
      <path d="M20 34H82L96 99H6Z" fill="#DB9045" ${rim}/>
      <path d="M30 56H72V81L52 92L30 81Z" fill="#FFCD6C" ${rim}/>`,
    ),
    object: svg(
      84,
      100,
      sea
        ? `<path d="M41 87Q-11 59 10 21Q27 3 42 16Q57 1 74 24Q92 54 41 87Z" fill="#FA8E94" ${rim}/>
      <path d="M42 80L21 31M42 80V24M42 80L63 31" stroke="#FFE9CF" stroke-width="5"/>`
        : `<path d="M11 37H73L63 94H23Z" fill="#CE593B" ${rim}/><rect x="4" y="31" width="76" height="20" rx="6" fill="#FB9850" ${rim}/>
      <path d="M16 29Q39 8 68 29" stroke="#55313D" stroke-width="10" fill="none"/>`,
    ),
  }
}

export async function world(topic, w, h) {
  const files = artwork(topic, w, h),
    sprites = {}
  for (const [key, src] of Object.entries(files)) sprites[key] = await loadImage(Buffer.from(src))
  const sea = topic === 'abyss'
  return {
    backdrop(c, t) {
      place(c, sprites.background, 0, 0, w, h, 0, 0)
      glow(c, w * 0.77, h * 0.18, 200, sea ? '#9BFFF75C' : '#FFD88575')
      if (sea)
        for (let j = 0; j < 7; j++) {
          c.save()
          c.translate(
            ((j * 61 + 76 * t) % (w + 110)) - 55,
            h * (0.11 + 0.045 * (j % 3)) + 8 * Math.sin(3 * t + j),
          )
          c.scale(0.52 + 0.12 * (j % 4), 0.64)
          c.fillStyle = '#0D3C66A8'
          c.beginPath()
          c.ellipse(0, 0, 23, 9, 0, 0, 2 * Math.PI)
          c.fill()
          c.beginPath()
          c.moveTo(-17, 0)
          c.lineTo(-36, 11)
          c.lineTo(-36, -11)
          c.fill()
          c.restore()
        }
    },
    cast: {
      coat: sea ? '#F28933' : '#109C9F',
      shade: sea ? '#9F3520' : '#155465',
      offset: sea ? 0.67 : 0.12,
      hair: (c) => place(c, sprites.head, 0, -104, 186, 106, 0.5, 0),
      costume: (c) => place(c, sprites.coat, 0, 66, 102, 105, 0.5, 0),
    },
    prop(c, local) {
      const open = ease(local / 0.54)
      if (sea) {
        c.save()
        c.rotate(-0.86 * open)
        place(c, sprites.object, 0, 6, 75, 89, 0.5, 1)
        c.restore()
        glow(c, 0, -31 - open * 55, 84 * open + 0.1, '#85F9FFCC')
        c.fillStyle = '#FFF5CD'
        c.beginPath()
        c.arc(0, -31 - open * 55, 15 * open, 0, Math.PI * 2)
        c.fill()
        spark(c, 6, -41 - open * 55, 10 * open, 'white')
      } else {
        c.save()
        c.translate(3, -56)
        c.scale(open * 0.77, open * 0.77)
        c.strokeStyle = '#224136'
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(-18, -52, 12, -83)
        c.stroke()
        for (const side of [-1, 1]) {
          c.fillStyle = side === 1 ? '#99D556' : '#50A950'
          c.beginPath()
          c.ellipse(side * 19, -56 - 10 * side, 27, 12, -side * 0.55, 0, Math.PI * 2)
          c.fill()
          c.lineWidth = 3
          c.stroke()
        }
        c.restore()
        place(c, sprites.object, 0, 9, 77, 92, 0.5, 1)
      }
      for (let j = 0; j < 7; j++)
        spark(c, 58 * Math.sin(j * 3), -100 + 35 * Math.cos(j), 13 * pulse((local - 0.05 * j) / 0.68))
    },
    foreground(c, t) {
      for (let j = 0; j < 12; j++) {
        c.beginPath()
        if (sea) {
          c.strokeStyle = '#A7FFFC91'
          c.lineWidth = 2
          c.arc(
            (j % 2 ? w - 52 : 44) + 23 * Math.sin(j * 42 + t),
            h - ((j * 98 + t * 65) % h),
            6 + (j % 10),
            0,
            Math.PI * 2,
          )
          c.stroke()
        } else {
          c.fillStyle = j % 2 ? '#123C41' : '#1A5151'
          c.ellipse(
            j % 2 ? w : 0,
            h - j * 6,
            132,
            42,
            j * 1.27 + 0.1 * Math.sin(t * 3 + j),
            0,
            Math.PI * 2,
          )
          c.fill()
        }
      }
    },
  }
}
