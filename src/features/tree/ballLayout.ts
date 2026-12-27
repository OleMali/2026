import { MAX_BALL_RADIUS, radiusAt, TREE } from './envelope'

export interface BallPosition {
  x: number
  y: number
  z: number
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Fewer balls are bigger, so the tree always looks equally full. */
export const ballRadius = (count: number) => Math.min(MAX_BALL_RADIUS, 0.324 * Math.sqrt(24 / count))

const LOWEST = TREE.base + 0.1

/** From one side to the other, with the balls that stick out. More photos make smaller balls, so the tree gets narrower. */
export const treeWidth = (count: number) => (radiusAt(LOWEST) + ballRadius(count) * 1.45) * 2

/**
 * Spreads balls evenly over the cone, sunflower style. The ones facing
 * the viewer come first, so the first photos land where people can see them.
 */
export function ballLayout(count: number): BallPosition[] {
  const size = ballRadius(count)
  const highest = TREE.height - 0.65
  // A few balls stay on the front. Enough of them go all the way around.
  const spread = Math.min(1, 0.35 + count / 24)
  return Array.from({ length: count }, (_, i) => {
    // A cone has more surface near the bottom, hence the square root.
    const fromTop = Math.sqrt((i + 0.5) / count)
    const y = highest - fromTop * (highest - LOWEST)
    const turn = i * GOLDEN_ANGLE
    const angle = (turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI))) * spread
    const radius = radiusAt(y) + size * 0.45
    return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius }
  }).sort((a, b) => b.z / radiusAt(b.y) - a.z / radiusAt(a.y))
}
