import type { TitleLayout } from './ballPose'
import type { Outline } from './styles/outlines'
import { bandOutline, titleScale, titleTrack } from './titleTrack'

/*
 * The title under a hanging ball. Every length is in ball radii, from the middle of the ball.
 * It runs the same way as the title of the enlarged ball: see ornaments/BallTitle.tsx.
 */

/** The part of the space around a ball that the picture covers. `up` and `down` are from the middle of the ball. */
export const TITLE_AREA = { width: 3.5, up: 1.7, down: 2.4 } as const

const FONT = 0.36
const SMALLEST = 0.2
const LINE = 1.25
const GAP = 0.1
const PADDING = 0.14
/** Of the band, except on a round ball. Looks the same as the 4 pixels of the enlarged title. */
const CORNER = 0.07
/** How far the edge of the glass rises inward, and in how many steps. */
const BEVEL = 0.12
const STEPS = 12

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

/**
 * Draws the shapes that TitleGlass.tsx turns into glass: letters in red, the rise of the edge in green, the band in blue.
 * `context` is black, has its origin in the middle of the ball, and one unit is the ball's radius.
 */
export function drawTitle(
  context: CanvasRenderingContext2D,
  title: string,
  layout: TitleLayout,
  outline: Outline,
  font: string,
) {
  // Browsers round tiny font sizes, so letters are set at 100 times their size and scaled down.
  context.font = `100px ${font}`
  context.textBaseline = 'alphabetic'
  context.textAlign = 'center'
  const measure: Measure = (text, size) => (context.measureText(text).width * size) / 100
  const write = (text: string, x: number, y: number, size: number, width?: number) => {
    context.save()
    context.globalCompositeOperation = 'lighter'
    context.translate(x, y)
    context.scale(size / 100, size / 100)
    context.fillStyle = '#f00'
    context.fillText(text, 0, 0, width && (width / size) * 100)
    context.restore()
  }
  /** `shape` adds the band to the path, made smaller by `inset` on every side. */
  const fillBand = (shape: (inset: number) => void) => {
    for (let i = 0; i <= STEPS; i++) {
      context.fillStyle = `rgb(0 ${Math.round((255 * i) / STEPS)} 255)`
      context.beginPath()
      shape((BEVEL * i) / STEPS)
      context.fill()
    }
  }

  if (layout !== 'rows') {
    const band = FONT * LINE + PADDING / 2
    const track = titleTrack(layout, outline.length, 1, GAP + band / 2, band)
    const size = FONT * titleScale(measure(title, FONT), track, band)
    const half = measure(title, size) / 2
    const end = half + band / 2
    const corner = layout === 'sides' ? CORNER : band / 2
    fillBand((inset) => {
      const points = bandOutline(track, inset - end, end - inset, band - inset * 2, Math.max(0, corner - inset))
      points.forEach(({ x, y }) => context.lineTo(x, y))
    })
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
  fillBand((inset) =>
    context.roundRect(inset, inset, width - inset * 2, height - inset * 2, Math.max(0, CORNER - inset)),
  )
  rows.forEach((row, i) => write(row, width / 2, PADDING / 2 + (i + 0.76) * size * LINE, size, width - PADDING * 2))
  context.restore()
}
