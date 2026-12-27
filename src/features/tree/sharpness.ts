/** Beyond this many pixels, large screens slow down before they look any better. */
const MAX_PIXELS = 14_000_000

/**
 * How many pixels to draw per CSS pixel. More than the screen has: averaging them down
 * smooths what the GPU can't on its own, like thin wires and stepped edges.
 */
export function sharpRatio(screenRatio: number, width: number, height: number) {
  const ideal = Math.max(screenRatio, Math.min(3, Math.max(2, screenRatio * 1.5)))
  return Math.max(1, Math.min(ideal, Math.sqrt(MAX_PIXELS / (width * height))))
}

/** For devices that can't keep up. */
export const fastRatio = (screenRatio: number) => Math.min(2, screenRatio)
