import type { ScreenBall } from '@/features/tree/pickBall'
import type { Outline } from '@/features/tree/styles/outlines'

/** To the box, which has some space above its letters. With it, they are as far from the ball as in the other styles. */
const GAP = 2
const BESIDE = 6
const DOTS = 32
/** Pixels kept free at the edges of the screen. */
const EDGE = 8
/** Small balls on phones still get rows of a readable length. */
const SHORTEST = 128

/** How wide the rows may get before they wrap, with room for the dots. */
export function rowsWidth(ball: ScreenBall, screenWidth: number) {
  const beside = BESIDE + DOTS + EDGE
  const room = (Math.min(ball.x, screenWidth - ball.x) - beside) * 2
  return Math.max(48, Math.min(Math.max(SHORTEST, ball.radius * 2), room))
}

/** Centered under the ball. Gives the top left corner of the title and the middle of the dots, from the middle of the ball. */
export function rowsPose(ball: ScreenBall, outline: Outline, size: { width: number; height: number }) {
  const y = -Math.min(...outline.map((point) => point[1])) * ball.radius + GAP
  return { x: -size.width / 2, y, dots: { x: size.width / 2 + BESIDE + DOTS / 2, y: y + size.height / 2 } }
}
