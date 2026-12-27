import { BOUNDS } from './envelope'
import type { StageRect } from './fitCamera'

/** Where the title and the tree go in the video: one block, centered, whatever the shape of the frame. */
export function clipLayout(width: number, height: number): { fontSize: number; baseline: number; tree: StageRect } {
  const fontSize = Math.min(width * 0.12, height * 0.08)
  const title = fontSize * 1.5 // The letters and the space below them.
  const margin = height * 0.06
  const treeHeight = Math.min(height - margin * 2 - title, (width * BOUNDS.height) / BOUNDS.width)
  const top = (height - title - treeHeight) / 2
  return { fontSize, baseline: top + fontSize, tree: { top: top + title, width, height: treeHeight } }
}
