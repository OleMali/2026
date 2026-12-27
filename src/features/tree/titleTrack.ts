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
  /** How far a title may go to each side. */
  farthest: number
}

function createTrack(bottom: number, pieces: Piece[], farthest: number): Track {
  return {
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
  return createTrack(radius, [{ radius, angle: Math.PI }], farthest)
}

/** Down one side of a shape with equal sides and up the next. A long title turns the corner after that. Its corners are rounded, or the letters there would collide. */
function sidesTrack(corners: number, radius: number, gap: number, bend: number) {
  const turn = (Math.PI * 2) / corners
  const half = Math.tan(turn / 2)
  const side = 2 * radius * Math.sin(turn / 2)
  // Small shapes have no room for a wide bend and a straight side.
  const round = Math.min(bend, gap + side / 2 / half)
  const length = side + 2 * (gap - round) * half
  const bottom = radius + (gap - round) / Math.cos(turn / 2) + round
  const pieces = [{ radius: round, angle: turn / 2 }, { length }, { radius: round, angle: turn }, { length }]
  return createTrack(bottom, pieces, 1.5 * round * turn + 2 * length)
}

/** In the middle of its band, a title looks too far from the ball. This part of the band moves it closer, the same in every style. */
export const CLOSER = 0.25

/** `gap` is from the ball to the line, `band` the height of the title. */
export const titleTrack = (layout: TitleLayout, corners: number, radius: number, gap: number, band: number) =>
  layout === 'sides'
    ? sidesTrack(corners, radius, gap - band * CLOSER, band * 1.15)
    : roundTrack(radius + gap - band * CLOSER)

/** 1 is full size. Letters get smaller only when a title has nowhere left to go. `beside` is the room needed after it. */
export const titleScale = (length: number, { farthest }: Track, beside: number) =>
  length === 0 ? 1 : Math.min(1, (2 * (farthest - beside)) / length)
