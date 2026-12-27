import type { TitleLayout } from './ballPose'
import type { Outline } from './styles/outlines'
import { CLOSER, titleTrack } from './titleTrack'

/*
 * The title under a hanging ball. Every length is in ball radii, from the middle of the ball.
 * It runs the same way as the title of the enlarged ball: see ornaments/BallTitle.tsx.
 */

const LINE = 1.25
const GAP = 0.1
const PADDING = 0.14
/** A soft glow around the letters, in letter sizes. Without a background, it keeps them readable on the tree and the page. */
const GLOW = 0.57
const GLOW_LAYERS = 2
/** How wide rows are: as three radii, or this many letter sizes on a small ball. */
const ROW = 9
const MOST_ROWS = 5

const rowWidth = (font: number) => Math.max(3, ROW * font)

/** The part of the space around a ball that the picture covers. `up` and `down` are from the middle of the ball. */
export function titleArea(layout: TitleLayout, font: number) {
  const glow = GLOW * font
  if (layout === 'rows')
    return { width: rowWidth(font) + 2 * glow, up: 0, down: 1 + GAP + PADDING + MOST_ROWS * font * LINE + glow }
  const reach = 1 + GAP + PADDING + font * LINE + glow
  return { width: 2 * reach, up: reach, down: reach }
}

export interface TitleLook {
  font: string
  color: string
  glow: string
}

/** Breaks a title into rows. A word too long for a row goes on in the next one. */
export function wrapRows(title: string, measure: (text: string) => number, width: number) {
  const rows: string[] = []
  for (const word of title.split(/\s+/).filter(Boolean)) {
    const longer = rows.length ? `${rows.at(-1)} ${word}` : word
    if (rows.length && measure(longer) <= width) {
      rows[rows.length - 1] = longer
      continue
    }
    rows.push('')
    for (const letter of word) {
      if (rows.at(-1) && measure(rows.at(-1) + letter) > width) rows.push('')
      rows[rows.length - 1] += letter
    }
  }
  return rows
}

/** `context` has its origin in the middle of the ball, and one unit is the ball's radius. */
export function drawTitle(
  context: CanvasRenderingContext2D,
  title: string,
  layout: TitleLayout,
  outline: Outline,
  /** The size of the letters. */
  size: number,
  look: TitleLook,
) {
  // Browsers round tiny font sizes, so letters are set at 100 times their size and scaled down.
  context.font = `100px ${look.font}`
  context.textBaseline = 'alphabetic'
  context.textAlign = 'center'
  const measure = (text: string) => (context.measureText(text).width * size) / 100
  const write = (text: string, x: number, y: number) => {
    context.save()
    context.translate(x, y)
    context.scale(size / 100, size / 100)
    context.fillText(text, 0, 0)
    context.restore()
  }
  context.fillStyle = look.color
  /** The glow first, or the glow of one letter would fall on the letter before it. */
  const withGlow = (writeAll: () => void) => {
    context.shadowColor = look.glow
    context.shadowBlur = GLOW * size * context.getTransform().a // Shadows ignore the scale of the canvas.
    for (let i = 0; i < GLOW_LAYERS; i++) writeAll()
    context.shadowColor = 'transparent'
    writeAll()
  }

  const band = size * LINE + PADDING / 2
  if (layout !== 'rows') {
    const track = titleTrack(layout, outline.length, 1, GAP + band / 2, band)
    let letters = [...title]
    while (letters.length > 1 && measure(letters.join('')) > 2 * track.farthest) letters = [...letters.slice(0, -2), '…']
    const half = measure(letters.join('')) / 2
    withGlow(() =>
      letters.forEach((letter, i) => {
        const end = measure(letters.slice(0, i + 1).join(''))
        const { x, y, heading } = track.at(end - measure(letter) / 2 - half, size * 0.35)
        context.save()
        context.translate(x, y)
        context.rotate(-heading)
        write(letter, 0, 0)
        context.restore()
      }),
    )
    return
  }

  const lowest = Math.min(...outline.map((point) => point[1]))
  const rows = wrapRows(title, measure, rowWidth(size)).slice(0, MOST_ROWS)

  // The first row is as far from the ball as a title that follows its shape.
  const first = -lowest + GAP + band * (0.5 - CLOSER) + size * 0.35
  withGlow(() => rows.forEach((row, i) => write(row, 0, first + i * size * LINE)))
}
