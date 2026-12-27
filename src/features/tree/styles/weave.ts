import { seededRandom } from '@/lib/seededRandom'
import type { Draw } from './texture'

/*
 * Kilim patterns. A flat-woven rug has no curves: everything is built from whole knots,
 * so everything here is drawn in cells. Each band tiles sideways.
 */

/** Pixels per cell. */
const CELL = 8
/** One square with half a gap on each side. */
export const REPEAT = 36

export interface Palette {
  ground: string
  dark: string
  cream: string
  red: string
  blue: string
  sage: string
  /** The squares, in the order they appear. */
  squares: readonly SquareColors[]
}

/** From the outside in. */
export interface SquareColors {
  field: string
  star: string
  diamond: string
  core: string
}

type Plot = (x: number, y: number, width: number, color: string) => void

interface Band {
  rows: number
  draw: (plot: Plot, columns: number, palette: Palette) => void
}

/** Half the width of the star, row by row from its middle. The jumps are its points. */
const STAR = [6, 8, 10, 5, 7, 9, 3, 5, 1, 2, 3]
const DIAMOND = [5, 4, 4, 3, 2, 1]
const CORE = [0, 1, 2]

function medallion(plot: Plot, x: number, y: number, { star, diamond, core }: SquareColors) {
  const layers = [
    [STAR, star],
    [DIAMOND, diamond],
    [CORE, core],
  ] as const
  for (const [halves, color] of layers)
    halves.forEach((half, row) => {
      plot(x - half, y - row, half * 2 + 1, color)
      plot(x - half, y + row, half * 2 + 1, color)
    })
}

/** Squares with wavy sides, each with a star in it. */
export const squares: Band = {
  rows: 31,
  draw(plot, columns, { ground, squares: colors }) {
    for (let y = 0; y < 31; y++) plot(0, y, columns, ground)
    for (let i = 0; i < columns / REPEAT; i++) {
      const color = colors[i % colors.length]!
      const left = i * REPEAT
      for (let y = 2; y < 29; y++) {
        const inset = 3 + [0, 1, 2, 2, 1, 0][y % 6]!
        plot(left + inset, y, REPEAT - inset * 2, color.field)
      }
      medallion(plot, left + REPEAT / 2, 15, color)
    }
  },
}

/** Small stepped triangles on cream, pointing up and down in turn. */
export const triangles: Band = {
  rows: 8,
  draw(plot, columns, { cream, red, ground, dark, blue, sage }) {
    const colors = [ground, sage, red, blue, dark, red]
    for (let y = 0; y < 8; y++) plot(0, y, columns, cream)
    for (let i = 0; i < columns / 6; i++)
      for (let row = 0; row < 3; row++) {
        const y = i % 2 ? 6 - row * 2 : 1 + row * 2
        const half = row
        plot(i * 6 + 3 - half, i % 2 ? y - 1 : y, half * 2 + 1, colors[i % colors.length]!)
        plot(i * 6 + 3 - half, i % 2 ? y : y + 1, half * 2 + 1, colors[i % colors.length]!)
      }
  },
}

/** A red zigzag between dark and blue teeth. */
export const zigzag: Band = {
  rows: 10,
  draw(plot, columns, { dark, red, blue }) {
    for (let x = 0; x < columns; x++) {
      const step = Math.floor((x % 12) / 2) * 2
      const top = step < 6 ? step : 10 - step
      for (let y = 0; y < 10; y++) plot(x, y, 1, y < top + 1 ? dark : y < top + 5 ? red : blue)
    }
  },
}

/** Thin stripes around a row of hooked dashes. */
export const stripes: Band = {
  rows: 13,
  draw(plot, columns, { ground, sage, cream, dark }) {
    const rows = [dark, sage, ground, cream, cream, cream, cream, cream, cream, ground, sage, ground, dark]
    rows.forEach((color, y) => plot(0, y, columns, color))
    for (let x = 0; x < columns; x += 12) {
      plot(x + 1, 4, 6, dark)
      plot(x + 3, 5, 7, dark)
      plot(x + 5, 6, 6, dark)
    }
  },
}

/** Threads aren't perfect: every row is dyed a little differently, and light catches the ribs. */
function thread(context: CanvasRenderingContext2D, width: number, height: number, seed: number) {
  const random = seededRandom(seed)
  for (let y = 0; y < height; y += CELL / 2) {
    context.fillStyle = random() > 0.5 ? `rgb(255 255 255 / ${random() * 0.09})` : `rgb(0 0 0 / ${random() * 0.12})`
    context.fillRect(0, y, width, CELL / 2)
  }
  context.fillStyle = 'rgb(0 0 0 / 0.09)'
  for (let x = 0; x < width; x += CELL / 2) context.fillRect(x, 0, 1, height)
}

const plotter =
  (context: CanvasRenderingContext2D, top: number): Plot =>
  (x, y, width, color) => {
    context.fillStyle = color
    context.fillRect(x * CELL, (top + y) * CELL, width * CELL, CELL)
  }

/** Bands from top to bottom, one tile wide: as many repeats as there are colors of squares. */
export function weave(bands: readonly Band[], palette: Palette, seed = 1) {
  const columns = REPEAT * palette.squares.length
  const rows = bands.reduce((sum, band) => sum + band.rows, 0)
  const draw: Draw = (context, width, height) => {
    let top = 0
    for (const band of bands) {
      band.draw(plotter(context, top), columns, palette)
      top += band.rows
    }
    thread(context, width, height, seed)
  }
  return { draw, rows, width: columns * CELL, height: rows * CELL }
}

/** One star on a plain field, for a ball. */
export const star =
  (colors: SquareColors, seed = 1): Draw =>
  (context, width, height) => {
    context.fillStyle = colors.field
    context.fillRect(0, 0, width, height)
    context.save()
    const cells = 32
    context.scale(width / (cells * CELL), height / (cells * CELL))
    context.translate(-CELL / 2, -CELL / 2)
    medallion(plotter(context, 0), 16, 16, colors)
    context.restore()
    thread(context, width, height, seed)
  }

/** Loose threads. Transparent in between. */
export const fringe =
  (color: string): Draw =>
  (context, width, height) => {
    const random = seededRandom(8)
    context.strokeStyle = color
    context.lineWidth = width / 40
    for (let i = 0; i < 20; i++) {
      const x = ((i + 0.5) / 20) * width
      context.beginPath()
      context.moveTo(x, 0)
      context.lineTo(x + (random() - 0.5) * width * 0.03, height * (0.7 + random() * 0.3))
      context.stroke()
    }
  }
