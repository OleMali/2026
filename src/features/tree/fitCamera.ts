import { BOUNDS } from './envelope'

export const FOV = 30

export interface StageRect {
  /** Pixels from the top of the canvas. */
  top: number
  width: number
  height: number
}

/**
 * Puts the tree inside the free area between the header and the toolbar,
 * whatever their size. The canvas itself always covers the whole viewport.
 */
export function fitCamera(stage: StageRect, canvasHeight: number) {
  const worldPerPixel = Math.max(BOUNDS.height / Math.max(stage.height, 1), BOUNDS.width / Math.max(stage.width, 1))
  const offset = stage.top + stage.height / 2 - canvasHeight / 2
  return {
    y: BOUNDS.height / 2 + offset * worldPerPixel,
    distance: (canvasHeight * worldPerPixel) / 2 / Math.tan((FOV * Math.PI) / 360),
  }
}
