import type { ScreenBall } from '@/features/tree/pickBall'
import { stage } from '@/features/tree/stage'
import { titleScale, titleTrack, type Track } from '@/features/tree/titleTrack'

/** The title and the three dots sit on a line just outside the enlarged ball. Everything is in pixels. */

export const BAND = 26
const GAP = 8
const PADDING = 4
const DOTS = 32

/** The middle of the band. */
export const trackOf = ({ radius }: ScreenBall) =>
  titleTrack(stage.titleLayout, stage.outline.length, radius, GAP + BAND / 2, BAND)

/** Drawn as short straight lines, too short to see. */
export function trackPath({ at }: Track, from: number, to: number, out = 0) {
  const steps = Math.max(1, Math.ceil((to - from) / 3))
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const { x, y } = at(from + ((to - from) * i) / steps, out)
    return `${x.toFixed(2)} ${y.toFixed(2)}`
  })
  return `M${points.join('L')}`
}

/** Centers the title under the ball. The dots follow it. `length` is the title at full size. */
export function layoutTitle(length: number, track: Track) {
  const end = PADDING + BAND / 2 // The area you can press goes a little past the title.
  const beside = end + GAP + DOTS
  const scale = titleScale(length, track, beside)
  const half = (length * scale) / 2
  return { scale, bandFrom: -(half + end), bandTo: half + end, textFrom: -half, dots: half + beside - DOTS / 2 }
}
