/** The outline of a ball: points on a circle of radius 1, counterclockwise. Straight lines connect them. */
export type Outline = readonly (readonly [x: number, y: number])[]

/** Points away from the shape, at a right angle to one of its sides. */
export const outwardOf = ([ax, ay]: Outline[number], [bx, by]: Outline[number]) => {
  const length = Math.hypot(bx - ax, by - ay)
  return [(by - ay) / length, (ax - bx) / length] as const
}

/** The same shape with every side moved inward by `depth`. */
export const inset = (outline: Outline, depth: number): Outline =>
  outline.map((point, i) => {
    const [ax, ay] = outwardOf(outline.at(i - 1)!, point)
    const [bx, by] = outwardOf(point, outline[(i + 1) % outline.length]!)
    const reach = depth / (1 + ax * bx + ay * by)
    return [point[0] - (ax + bx) * reach, point[1] - (ay + by) * reach] as const
  })

const polygon = (corners: number): Outline =>
  Array.from({ length: corners }, (_, i) => {
    const angle = Math.PI / 2 + (i / corners) * Math.PI * 2 // The first corner is on top, where the ball hangs.
    return [Math.cos(angle), Math.sin(angle)] as const
  })

export const circle = polygon(96)
export const hexagon = polygon(6)

const PIXEL = 0.19

/** A square ten pixels wide, with its corners cut in steps. */
export const pixelated: Outline = [0, 1, 2, 3].flatMap((quarter) =>
  (
    [
      [5, 3],
      [4, 3],
      [4, 4],
      [3, 4],
      [3, 5],
    ] as const
  ).map(([x, y]) => {
    let [a, b] = [x * PIXEL, y * PIXEL]
    for (let i = 0; i < quarter; i++) [a, b] = [-b, a]
    return [a, b] as const
  }),
)

const TEETH = 4

/** A square with wavy sides, like the ones woven into a kilim. */
export const serrated: Outline = [1, -1].flatMap((side) =>
  Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const x = i % 2 ? 0.8 : 0.9
    const y = -0.86 + (i / (TEETH * 2)) * 1.72
    return [x * side, y * side] as const
  }),
)
