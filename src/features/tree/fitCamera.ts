import { BOUNDS, STAR } from './envelope'

export const FOV = 30

export interface StageRect {
  /** Pixels from the top of the canvas. */
  top: number
  width: number
  height: number
  /** The star touches the top of the area. Otherwise the tree is in the middle. */
  fromTop?: boolean
}

/**
 * Puts the tree inside the free area between the header and the toolbar,
 * whatever their size. The canvas itself always covers the whole viewport.
 * `treeWidth` is in world units, like BOUNDS.
 */
export function fitCamera(stage: StageRect, canvasHeight: number, treeWidth: number = BOUNDS.width) {
  const worldPerPixel = Math.max(BOUNDS.height / Math.max(stage.height, 1), treeWidth / Math.max(stage.width, 1))
  // A point of the tree, and the pixel it belongs on.
  const [point, pixel] = stage.fromTop
    ? [STAR.y + STAR.radius, stage.top]
    : [BOUNDS.height / 2, stage.top + stage.height / 2]
  return {
    y: point + (pixel - canvasHeight / 2) * worldPerPixel,
    distance: (canvasHeight * worldPerPixel) / 2 / Math.tan((FOV * Math.PI) / 360),
  }
}
