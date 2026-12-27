import type { ScreenBall } from '@/features/tree/pickBall'
import { stage } from '@/features/tree/stage'

/*
 * The title and the three dots sit on a circle just outside the enlarged ball.
 * Angles are in radians from the lowest point of that circle. Positive is to the right.
 */

export const BAND = 30
const GAP = 8
const PADDING = 4
const DOTS = 32
/** How far up the side the dots may go: a little past the middle of the ball. */
const FARTHEST = Math.PI * 0.65

/** The middle of the band. It clears the corners of shapes that aren't round. */
export const arcRadius = (ball: ScreenBall) =>
  ball.radius * Math.max(1, ...stage.outline.map(([x, y]) => Math.hypot(x, y))) + GAP + BAND / 2

export const arcPoint = (angle: number, radius: number) => ({ x: Math.sin(angle) * radius, y: Math.cos(angle) * radius })

export function arcPath(from: number, to: number, radius: number) {
  const [a, b] = [arcPoint(from, radius), arcPoint(to, radius)]
  return `M${a.x} ${a.y}A${radius} ${radius} 0 ${to - from > Math.PI ? 1 : 0} 0 ${b.x} ${b.y}`
}

/** Centers the title under the ball. The dots follow it. `length` is the title at full size, in pixels. */
export function layoutArc(length: number, radius: number) {
  const end = PADDING + BAND / 2 // The round ends of the band stick out by half its height.
  const beside = end + GAP + DOTS
  const scale = length ? Math.min(1, (2 * (FARTHEST * radius - beside)) / length) : 1
  const half = (length * scale) / 2
  return {
    /** Long titles get smaller instead of running around the ball. */
    scale,
    bandFrom: -(half + PADDING) / radius,
    bandTo: (half + PADDING) / radius,
    textFrom: -half / radius,
    dots: (half + beside - DOTS / 2) / radius,
  }
}
