import type { TitleLayout } from './ballPose'

/*
 * The line a title follows around the bottom of a ball. A track starts at its lowest point and is the same on
 * both sides. Lengths are in any unit, from the middle of the ball. Positive is to the right, and down.
 */

/** A bend has a radius and an angle. A straight piece has only a length. */
type Piece = { radius: number; angle: number } | { length: number }

export interface Track {
  /** A place on the line. `out` moves away from the ball. `heading` is how far the line has turned upward there. */
  at: (along: number, out?: number) => { x: number; y: number; heading: number }
  /** How far a title may go to each side before its letters get smaller. */
  snug: number
  /** How far it may go at all. */
  farthest: number
}

function createTrack(bottom: number, pieces: Piece[], snug: number, farthest: number): Track {
  return {
    snug,
    farthest,
    at: (along, out = 0) => {
      let [x, y, heading, left] = [0, bottom, 0, Math.abs(along)]
      for (const [i, piece] of pieces.entries()) {
        const last = i === pieces.length - 1
        if ('angle' in piece) {
          const angle = last ? left / piece.radius : Math.min(left / piece.radius, piece.angle)
          x += piece.radius * (Math.sin(heading + angle) - Math.sin(heading))
          y += piece.radius * (Math.cos(heading + angle) - Math.cos(heading))
          heading += angle
          left -= angle * piece.radius
        } else {
          const length = last ? left : Math.min(left, piece.length)
          x += length * Math.cos(heading)
          y -= length * Math.sin(heading)
          left -= length
        }
        if (left <= 0) break
      }
      const side = along < 0 ? -1 : 1
      return { x: side * (x + out * Math.sin(heading)), y: y + out * Math.cos(heading), heading: side * heading }
    },
  }
}

/** A circle. A long title goes all the way around, up to the cap the ball hangs from. */
function roundTrack(radius: number) {
  const farthest = Math.PI * 0.86 * radius
  return createTrack(radius, [{ radius, angle: Math.PI }], farthest, farthest)
}

/** Down one side of a shape with equal sides and up the next. Its corners are rounded, or the letters there would collide. */
function sidesTrack(corners: number, radius: number, gap: number, bend: number) {
  const turn = (Math.PI * 2) / corners
  const half = Math.tan(turn / 2)
  const side = 2 * radius * Math.sin(turn / 2)
  // Small shapes have no room for a wide bend and a straight side.
  const round = Math.min(bend, gap + side / 2 / half)
  const length = side + 2 * (gap - round) * half
  const bottom = radius + (gap - round) / Math.cos(turn / 2) + round
  const pieces = [{ radius: round, angle: turn / 2 }, { length }, { radius: round, angle: turn }, { length }]
  const snug = (round * turn) / 2 + length
  return createTrack(bottom, pieces, snug, snug + round * turn + length / 2)
}

/** `gap` is from the ball to the line, `band` the height of the title. */
export const titleTrack = (layout: TitleLayout, corners: number, radius: number, gap: number, band: number) =>
  layout === 'sides' ? sidesTrack(corners, radius, gap, band * 1.15) : roundTrack(radius + gap)

/** The outline of the band behind a title. It bends with the track, and `corner` rounds its four corners. */
export function bandOutline({ at }: Track, from: number, to: number, height: number, corner: number) {
  const [middle, half, inner] = [(from + to) / 2, (to - from) / 2 - corner, height / 2 - corner]
  const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
  const edge = steps(60).map((t) => ({ along: half * (2 * t - 1), out: height / 2 }))
  const turn = steps(8).map((t) => ({
    along: half + corner * Math.sin((t * Math.PI) / 2),
    out: inner + corner * Math.cos((t * Math.PI) / 2),
  }))
  // Along the outside, around the right end, back along the inside, around the left end.
  const right = turn.map(({ along, out }) => ({ along, out: -out })).reverse()
  const back = edge.map(({ along, out }) => ({ along: -along, out: -out }))
  const left = [
    ...turn.map(({ along, out }) => ({ along: -along, out: -out })),
    ...turn.map(({ along, out }) => ({ along: -along, out })).reverse(),
  ]
  return [...edge, ...turn, ...right, ...back, ...left].map(({ along, out }) => at(middle + along, out))
}

/** Smaller letters are fine up to a point. After that, the title goes further around the ball. */
const STILL_EASY = 0.8

/** 1 is full size. `beside` is the room needed after the title. */
export function titleScale(length: number, { snug, farthest }: Track, beside: number) {
  if (length === 0) return 1
  const fit = (limit: number) => (2 * (limit - beside)) / length
  return Math.min(1, fit(farthest), Math.max(STILL_EASY, fit(snug)))
}
