import type { TitleLayout } from './ballPose'
import type { ScreenBall } from './pickBall'
import type { StageRect } from './fitCamera'
import type { Place } from './hang'
import type { Outline } from './styles/outlines'
import { type View, WHOLE } from './zoomView'
import type { RecordOptions } from './useRecorder'

/** A hand-made turn of one ball, left or right. `angle` is radians not applied yet, `velocity` radians per second. */
export interface Spin {
  angle: number
  velocity: number
  held: boolean
}

/**
 * Values that change every frame. They live outside React on purpose:
 * a re-render per pointer move is how drags start dropping frames.
 */
export const stage = {
  rect: { top: 0, width: 1, height: 1 } as StageRect,
  /** Radians. `velocity` is radians per second and only applies after release. */
  rotation: 0,
  velocity: 0,
  dragging: false,
  /** Balls that were turned by hand, by slot. */
  spins: [] as (Spin | undefined)[],
  /** The ball being carried to another spot: where its middle should be on screen, and the spot under it. */
  carried: null as { slot: number; x: number; y: number; place: Place | null } | null,
  /** Where each ball is on screen right now. */
  balls: [] as ScreenBall[],
  /** The shape of the balls in the current style. */
  outline: [] as Outline,
  /** The part of the page that is drawn. Smaller than the page after zooming in. */
  view: WHOLE as View,
  /** What two fingers zoomed in on. The interface stays as it is. */
  pinch: WHOLE as View,
  /** The zoom is on its way back to the whole tree. */
  zoomingOut: false,
  /** After a finger let go, what is zoomed in on moves on for a moment. Pixels per second. */
  glide: null as { x: number; y: number } | null,
  /** How the title runs in the current style. */
  titleLayout: 'curve' as TitleLayout,
  /** Someone types a title on a touch screen, so a keyboard covers part of the page. */
  typing: false,
  /** The middle of the three dots next to the title, in pixels from the middle of the enlarged ball. */
  dots: null as { x: number; y: number } | null,
  /** Replaces `rect` while filming, when there is no interface to make room for. */
  frame: null as StageRect | null,
  /** Set by the scene. Films the tree. */
  record: null as ((options: RecordOptions) => Promise<Blob>) | null,
}
