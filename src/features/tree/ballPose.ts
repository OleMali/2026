import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import type { BallPosition } from './ballLayout'
import { BALL_RADIUS } from './envelope'

export const OPEN_SCALE = 2.6
/** How far an opened ball turns away from the viewer. Enough to see its edge, not enough to squeeze the photo. */
export const OPEN_TURN = 0.2
/** Around the bottom of a round ball, in straight rows under it, or down one side of its shape and up the next. */
export type TitleLayout = 'curve' | 'rows' | 'sides'
/** Pixels kept free for the title: on both sides of an opened ball, and below it. */
const TITLE_SPACE: Record<TitleLayout, { side: number; below: number }> = {
  curve: { side: 40, below: 44 },
  rows: { side: 56, below: 64 },
  sides: { side: 40, below: 44 },
}
/** How far the cap reaches above the middle of a ball, in radii. */
const CAP = 1.4
/** In front of every other ball. */
const OPEN_DEPTH = 2.6

const UP = new Vector3(0, 1, 0)

/**
 * Which way a hanging ball faces, as seen by the viewer. Flat balls would vanish edge-on, so they
 * keep facing you while the tree turns. The ones at the sides look slightly outward.
 */
export const restingTurn = ({ x, z }: BallPosition, treeRotation: number) =>
  Math.sin(Math.atan2(x, z) + treeRotation) * 0.35

/** Pixels between a ball and the edges of what the keyboard leaves free. */
const TYPING_MARGIN = 8

/**
 * Where a ball goes while its title is typed: ball and title in the middle of what the keyboard leaves free,
 * below the header if there is room. `fit` is under 1 when the ball has to shrink. Everything is in pixels.
 */
export function typingPose(free: { top: number; height: number }, header: number, radius: number, layout: TitleLayout) {
  const { below } = TITLE_SPACE[layout]
  const above = radius * CAP
  const fit = Math.min(1, Math.max(0.2, (free.height - TYPING_MARGIN * 2 - below) / (above + radius)))
  const height = (above + radius) * fit + below
  const bottom = free.top + free.height - TYPING_MARGIN
  const top = Math.min(Math.max(free.top + (free.height - height) / 2, header), bottom - height)
  return { y: top + above * fit, fit }
}

/**
 * Where an opened ball floats, in the tree's own coordinates: forward, and between the screen edges and the toolbar.
 * Returns its scale.
 */
export function openPosition(
  target: Vector3,
  position: BallPosition,
  treeRotation: number,
  camera: PerspectiveCamera,
  /** The canvas height, and where the toolbar begins, in pixels. */
  screen: { height: number; bottom: number },
  /** While typing: what the keyboard leaves free, and where the header ends, in pixels. */
  typing: { top: number; height: number; header: number } | null,
  layout: TitleLayout,
) {
  target.set(position.x, position.y, position.z).applyAxisAngle(UP, treeRotation)
  const space = TITLE_SPACE[layout]
  const radius = BALL_RADIUS * OPEN_SCALE * 1.1
  const halfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - OPEN_DEPTH)
  const worldPerPixel = (2 * halfHeight) / screen.height
  if (typing) {
    const { y, fit } = typingPose(typing, typing.header, (BALL_RADIUS * OPEN_SCALE) / worldPerPixel, layout)
    target.set(0, camera.position.y + halfHeight - y * worldPerPixel, OPEN_DEPTH).applyAxisAngle(UP, -treeRotation)
    return OPEN_SCALE * fit
  }
  const side = Math.max(0, halfHeight * camera.aspect - radius - space.side * worldPerPixel)
  const top = camera.position.y + halfHeight - radius * 1.3 // The cap needs room too.
  const bottom = camera.position.y + halfHeight - (screen.bottom - space.below) * worldPerPixel + radius
  target.set(MathUtils.clamp(target.x, -side, side), Math.min(Math.max(target.y, bottom), top), OPEN_DEPTH)
  target.applyAxisAngle(UP, -treeRotation)
  return OPEN_SCALE
}
