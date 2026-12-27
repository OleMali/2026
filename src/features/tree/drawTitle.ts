import type { TitleLayout } from './ballPose'
import type { Outline } from './styles/outlines'

/*
 * The title under a hanging ball. Every length is in ball radii, from the middle of the ball.
 * It runs the same way as the title of the enlarged ball: see ornaments/BallTitle.tsx.
 */

/** The part of the space around a ball that the picture covers, from the middle of the ball down. */
export const TITLE_AREA = { width: 4.4, height: 2.4 } as const

const FONT = 0.36
const SMALLEST = 0.2
const LINE = 1.25
const GAP = 0.1
const PADDING = 0.14
/** High, or a title behind this one would show through. */
const OPACITY = 0.94

export interface TitleLook {
  font: string
  color: string
  background: string
}

type Measure = (text: string, size: number) => number

/** Breaks a title into rows, with the biggest letters that fit. */
export function fitRows(title: string, measure: Measure, width: number, most: number) {
  const words = title.split(/\s+/).filter(Boolean)
  for (let size = FONT; ; size *= 0.92) {
    const rows: string[] = []
    for (const word of words) {
      const longer = rows.length ? `${rows.at(-1)} ${word}` : word
      if (rows.length && measure(longer, size) <= width) rows[rows.length - 1] = longer
      else rows.push(word)
    }
    const fits = rows.length <= most && rows.every((row) => measure(row, size) <= width)
    if (fits || size < SMALLEST) return { rows: rows.slice(0, most), size }
  }
}

/** `context` has its origin in the middle of the ball, and one unit is the ball's radius. */
export function drawTitle(
  context: CanvasRenderingContext2D,
  title: string,
  layout: TitleLayout,
  outline: Outline,
  look: TitleLook,
) {
  // Browsers round tiny font sizes, so letters are set at 100 times their size and scaled down.
  const setFont = () => (context.font = `italic 100px ${look.font}`)
  const measure: Measure = (text, size) => (context.measureText(text).width * size) / 100
  const write = (text: string, x: number, y: number, size: number, width?: number) => {
    context.save()
    context.translate(x, y)
    context.scale(size / 100, size / 100)
    context.fillStyle = look.color
    context.fillText(text, 0, 0, width && (width / size) * 100)
    context.restore()
  }
  setFont()
  context.textBaseline = 'alphabetic'

  if (layout === 'curve') {
    const longest = Math.PI * 0.88
    const band = FONT * LINE + PADDING / 2
    const radius = 1 + GAP + band / 2
    const size = Math.min(FONT, FONT * ((longest * radius) / measure(title, FONT)))
    const from = measure(title, size) / 2 / radius
    context.globalAlpha = OPACITY
    context.strokeStyle = look.background
    context.lineWidth = band
    context.lineCap = 'round'
    context.beginPath()
    context.arc(0, 0, radius, Math.PI / 2 - from, Math.PI / 2 + from)
    context.stroke()
    context.globalAlpha = 1
    context.textAlign = 'center'
    const letters = [...title]
    letters.forEach((letter, i) => {
      const end = measure(letters.slice(0, i + 1).join(''), size)
      const angle = from - (end - measure(letter, size) / 2) / radius
      context.save()
      context.rotate(angle)
      write(letter, 0, radius + size * 0.35, size)
      context.restore()
    })
    return
  }

  const lowest = outline.reduce((low, [, y], i) => (y < outline[low]![1] ? i : low), 0)
  const corner = outline[lowest]!
  const next = outline[(lowest + 1) % outline.length]!
  const edge = layout === 'edge'
  const room = edge ? 1.6 : 3
  const { rows, size } = fitRows(title, measure, room - PADDING * 2, edge ? 3 : 2)
  const width = Math.min(room, Math.max(...rows.map((row) => measure(row, size))) + PADDING * 2)
  const height = rows.length * size * LINE + PADDING

  context.save()
  if (edge) {
    context.translate(corner[0], -corner[1])
    context.rotate(Math.atan2(corner[1] - next[1], next[0] - corner[0]))
    context.translate(Math.max(0, (Math.hypot(next[0] - corner[0], next[1] - corner[1]) - width) / 2), GAP)
  } else context.translate(-width / 2, -corner[1] + GAP)
  context.globalAlpha = OPACITY
  context.fillStyle = look.background
  context.beginPath()
  context.roundRect(0, 0, width, height, 0.12)
  context.fill()
  context.globalAlpha = 1
  context.textAlign = edge ? 'left' : 'center'
  rows.forEach((row, i) =>
    write(row, edge ? PADDING : width / 2, PADDING / 2 + (i + 0.76) * size * LINE, size, width - PADDING * 2),
  )
  context.restore()
}
