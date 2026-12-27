import type { TitleLayout } from './ballPose'
import type { Outline } from './styles/outlines'
import { titleScale, titleTrack } from './titleTrack'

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

  if (layout !== 'rows') {
    const band = FONT * LINE + PADDING / 2
    const track = titleTrack(layout, outline.length, 1, GAP + band / 2, band)
    const size = FONT * titleScale(measure(title, FONT), track, band)
    const half = measure(title, size) / 2
    context.globalAlpha = OPACITY
    context.strokeStyle = look.background
    context.lineWidth = band
    context.lineCap = layout === 'sides' ? 'square' : 'round'
    context.lineJoin = 'round'
    context.beginPath()
    for (let i = 0; i <= 100; i++) {
      const { x, y } = track.at(half * (i / 50 - 1))
      context.lineTo(x, y)
    }
    context.stroke()
    context.globalAlpha = 1
    context.textAlign = 'center'
    const letters = [...title]
    letters.forEach((letter, i) => {
      const end = measure(letters.slice(0, i + 1).join(''), size)
      const { x, y, heading } = track.at(end - measure(letter, size) / 2 - half, size * 0.35)
      context.save()
      context.translate(x, y)
      context.rotate(-heading)
      write(letter, 0, 0, size)
      context.restore()
    })
    return
  }

  const lowest = Math.min(...outline.map((point) => point[1]))
  const room = 3
  const { rows, size } = fitRows(title, measure, room - PADDING * 2, 2)
  const width = Math.min(room, Math.max(...rows.map((row) => measure(row, size))) + PADDING * 2)
  const height = rows.length * size * LINE + PADDING

  context.save()
  context.translate(-width / 2, -lowest + GAP)
  context.globalAlpha = OPACITY
  context.fillStyle = look.background
  context.beginPath()
  context.roundRect(0, 0, width, height, 0.12)
  context.fill()
  context.globalAlpha = 1
  context.textAlign = 'center'
  rows.forEach((row, i) => write(row, width / 2, PADDING / 2 + (i + 0.76) * size * LINE, size, width - PADDING * 2))
  context.restore()
}
