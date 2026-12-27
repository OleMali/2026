import type { BallPosition } from './ballLayout'
import { radiusAt, TREE } from './envelope'
import { FOV } from './fitCamera'

/** A spot on the cone. The angle is the tree's own, so the spot turns with it. */
export interface Place {
  angle: number
  y: number
  /** Hangs in front of lower layers. A ball that was never moved is on layer 0. */
  layer?: number
}

const LOWEST = TREE.base + 0.1
const HIGHEST = TREE.height - 0.3

/** How far from the trunk a ball hangs. */
const reach = (y: number, size: number) => radiusAt(y) + size * 0.45

export function hangAt({ angle, y }: Place, size: number): BallPosition {
  const radius = reach(y, size)
  return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius }
}

const TOP_LAYER = 4

/** One in front of whatever already hangs there, so a ball never lands behind another. */
export function layerAt(place: Place, others: readonly Place[], size: number) {
  const spot = hangAt(place, size)
  const near = others.filter((other) => {
    const { x, y, z } = hangAt(other, size)
    return Math.hypot(x - spot.x, y - spot.y, z - spot.z) < size * 2
  })
  return Math.min(TOP_LAYER, 1 + Math.max(0, ...near.map(({ layer = 0 }) => layer)))
}

interface View {
  width: number
  height: number
  /** From fitCamera. */
  camera: { y: number; distance: number }
  rotation: number
}

/**
 * The spot on the front of the tree under a point on the screen, for a ball that floats `lift` in front of it.
 * `beyond` is -1 or 1 when the point is past the left or right side, else 0.
 */
export function placeUnder(point: { x: number; y: number }, view: View, size: number, lift: number) {
  const { camera, width, height, rotation } = view
  const slope = Math.tan((FOV * Math.PI) / 360) / (height / 2)
  let [x, y, z, radius] = [0, 0, 0, 1]
  // The depth depends on the spot and the spot on the depth. A few rounds settle it.
  for (let i = 0; i < 12; i++) {
    const distance = camera.distance - z - lift
    x = (point.x - width / 2) * slope * distance
    y = Math.min(HIGHEST, Math.max(LOWEST, camera.y + (height / 2 - point.y) * slope * distance))
    radius = reach(y, size)
    const inside = Math.min(radius, Math.abs(x))
    z = (z + Math.sqrt(radius * radius - inside * inside)) / 2
  }
  const side = Math.min(1, Math.max(-1, x / radius))
  return { place: { angle: Math.asin(side) - rotation, y }, beyond: Math.abs(x) > radius * 1.05 ? Math.sign(x) : 0 }
}
