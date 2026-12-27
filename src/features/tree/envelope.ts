/**
 * The invisible cone every tree style fills. Balls and garland sit on it,
 * so changing the style never moves anyone's photos.
 */
export const TREE = {
  height: 4.6,
  /** Where the foliage starts. Below is trunk. */
  base: 0.55,
  radius: 1.6,
} as const

/** The star on top. Its middle sits a little above the tip of the tree. */
export const STAR = { y: TREE.height + 0.1, radius: 0.3 } as const

/** The size balls are drawn at. Each is then scaled to ballRadius on the tree, or to OPEN_SCALE when enlarged. */
export const BALL_RADIUS = 0.27
/** The size of a ball when there are only a few. */
export const MAX_BALL_RADIUS = 0.432

/** What has to stay on screen: the tree, its star, and the balls that stick out of it. */
export const BOUNDS = {
  width: (TREE.radius + MAX_BALL_RADIUS * 1.45) * 2,
  height: STAR.y + STAR.radius + 0.12,
} as const

export const radiusAt = (y: number) =>
  TREE.radius * Math.min(1, Math.max(0, (TREE.height - y) / (TREE.height - TREE.base)))
