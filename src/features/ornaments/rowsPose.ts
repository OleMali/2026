import type { ScreenBall } from '@/features/tree/pickBall'
import type { Outline } from '@/features/tree/styles/outlines'

const GAP = 6
const DOTS = 32
/** Pixels kept free at the edges of the screen. */
const EDGE = 8
/** Small balls on phones still get rows of a readable length. */
const SHORTEST = 128
const TILTED_CORNER = 32

export interface RowsPose {
  /** The top left corner of the title, from the middle of the ball. */
  x: number
  y: number
  /** Radians. */
  tilt: number
  /** The middle of the three dots, from the middle of the ball. */
  dots: { x: number; y: number }
}

/** The side of the ball the title runs along: from one point to another, in pixels from its middle. */
function sideOf(layout: 'rows' | 'edge', outline: Outline, radius: number) {
  const lowest = outline.reduce((low, [, y], i) => (y < outline[low]![1] ? i : low), 0)
  const at = ([x, y]: Outline[number]) => ({ x: x * radius, y: -y * radius })
  if (layout === 'edge') return [at(outline[lowest]!), at(outline[(lowest + 1) % outline.length]!)] as const
  const { y } = at(outline[lowest]!)
  return [
    { x: -radius, y },
    { x: radius, y },
  ] as const
}

/** How wide the rows may get before they wrap, with room for the dots. */
export function rowsWidth(layout: 'rows' | 'edge', ball: ScreenBall, screenWidth: number) {
  const beside = GAP + DOTS + EDGE
  const right = screenWidth - ball.x
  if (layout === 'edge') {
    // Tilted, so its lower corner sticks out further to the right.
    const room = (right - TILTED_CORNER) / Math.cos(Math.PI / 6) - beside
    return Math.max(48, Math.min(Math.max(SHORTEST, ball.radius), room))
  }
  return Math.max(48, Math.min(Math.max(SHORTEST, ball.radius * 2), (Math.min(ball.x, right) - beside) * 2))
}

/**
 * - rows: centered under the ball.
 * - edge: along its lower right side. A short title is centered on that side, a long one starts at the bottom corner.
 */
export function rowsPose(
  layout: 'rows' | 'edge',
  ball: ScreenBall,
  outline: Outline,
  size: { width: number; height: number },
): RowsPose {
  const [from, to] = sideOf(layout, outline, ball.radius)
  const tilt = Math.atan2(to.y - from.y, to.x - from.x)
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
  const free = (Math.hypot(to.x - from.x, to.y - from.y) - size.width) / 2
  /** `along` the side, and `out` from it. */
  const point = (along: number, out: number) => ({
    x: from.x + along * cos - out * sin,
    y: from.y + along * sin + out * cos,
  })
  const start = layout === 'edge' ? Math.max(0, free) : free
  return { ...point(start, GAP), tilt, dots: point(start + size.width + GAP + DOTS / 2, GAP + size.height / 2) }
}
