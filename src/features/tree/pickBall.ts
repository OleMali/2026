export interface ScreenBall {
  x: number
  y: number
  radius: number
  /** Larger is closer to the viewer. Negative is behind the tree. */
  depth: number
  /** Enlarged, in front of everything else. */
  open?: boolean
}

const MIN_RADIUS = 22 // Half of a 44px touch target. Balls are smaller than that on phones.

/** The ball under a point, or null. Balls behind the tree can't be picked. */
export function pickBall(balls: readonly ScreenBall[], x: number, y: number): number | null {
  const open = balls.findIndex((ball) => ball.open)
  const front = balls[open]
  if (front && Math.hypot(front.x - x, front.y - y) <= front.radius) return open

  let best: number | null = null
  let bestDistance = Infinity
  balls.forEach((ball, i) => {
    if (ball.depth < 0) return
    const distance = Math.hypot(ball.x - x, ball.y - y) / Math.max(ball.radius, MIN_RADIUS)
    if (distance <= 1 && distance < bestDistance) {
      best = i
      bestDistance = distance
    }
  })
  return best
}
