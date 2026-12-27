import { seededRandom } from '@/lib/seededRandom'
import type { Draw } from './texture'

/*
 * Every pattern tiles: what leaves one edge comes back on the other.
 * Colors come in as arguments, so a pattern works in any palette.
 */

const fill = (context: CanvasRenderingContext2D, color: string, width: number, height: number) => {
  context.fillStyle = color
  context.fillRect(0, 0, width, height)
}

export const pixels =
  (colors: readonly string[], count = 8, seed = 1): Draw =>
  (c, w, h) => {
    const random = seededRandom(seed)
    for (let y = 0; y < count; y++)
      for (let x = 0; x < count; x++) {
        c.fillStyle = colors[Math.floor(random() * colors.length)]!
        c.fillRect(Math.floor((x * w) / count), Math.floor((y * h) / count), Math.ceil(w / count), Math.ceil(h / count))
      }
  }

/** Eight-armed stars around a dot, linked by a horizontal line. */
export const rays =
  (background: string, color: string): Draw =>
  (c, w, h) => {
    fill(c, background, w, h)
    c.strokeStyle = c.fillStyle = color
    c.lineWidth = w / 14
    c.beginPath()
    c.moveTo(0, h / 2)
    c.lineTo(w, h / 2)
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      c.moveTo(w / 2 + Math.cos(angle) * w * 0.17, h / 2 + Math.sin(angle) * h * 0.17)
      c.lineTo(w / 2 + Math.cos(angle) * w * 0.42, h / 2 + Math.sin(angle) * h * 0.42)
    }
    c.stroke()
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.09, 0, 7)
    c.fill()
  }

/** Quarter and half discs on a two-by-two grid. */
export const discs =
  (background: string, color: string): Draw =>
  (c, w, h) => {
    fill(c, background, w, h)
    c.fillStyle = color
    const r = w / 4
    const arc = (x: number, y: number, from: number, to: number) => {
      c.beginPath()
      c.moveTo(x, y)
      c.arc(x, y, r, from * Math.PI, to * Math.PI)
      c.fill()
    }
    arc(r, r, 0, 1.5)
    arc(r * 3, r, 0.5, 1.5)
    arc(r, r * 3, 1, 2)
    arc(r * 3, r * 3, 0.5, 2)
  }

/** Leaning blocks, every other row shifted. */
export const slants =
  (background: string, color: string): Draw =>
  (c, w, h) => {
    fill(c, background, w, h)
    c.fillStyle = color
    const rows = 4
    const step = h / rows
    for (let row = 0; row < rows; row++)
      for (let x = -1; x <= 2; x++) {
        const left = ((x + (row % 2) / 2) * w) / 2
        c.beginPath()
        c.moveTo(left + w * 0.12, row * step)
        c.lineTo(left + w * 0.37, row * step)
        c.lineTo(left + w * 0.25, (row + 1) * step)
        c.lineTo(left, (row + 1) * step)
        c.fill()
      }
  }

/** Tall ovals that get thinner toward the edges, like a sound wave. */
export const ovals =
  (background: string, color: string): Draw =>
  (c, w, h) => {
    fill(c, background, w, h)
    c.fillStyle = color
    const widths = [1, 2, 3.5, 5, 3.5, 2, 1]
    const total = widths.reduce((sum, width) => sum + width + 0.6, 0)
    let x = 0
    for (const width of widths) {
      const size = (width / total) * w
      c.beginPath()
      c.ellipse(x + size / 2, h / 2, size / 2, h * 0.46, 0, 0, 7)
      c.fill()
      x += size + (0.6 / total) * w
    }
  }
