import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three'
import { STAR } from '../envelope'

/** Tips and dents in turn, counterclockwise from the top. `dent` is how far in the dents go: 1 is not at all. */
const starPoints = (tips: number, dent: number) =>
  Array.from({ length: tips * 2 }, (_, i) => {
    const angle = Math.PI / 2 + (i / tips) * Math.PI
    const reach = STAR.radius * (i % 2 ? dent : 1)
    return new Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach)
  })

/** Folded like paper: the middle sticks out at the front and the back. Groups 0 and 1 are the two halves of each tip. */
export function foldedStar(tips: number, dent: number, depth: number) {
  const points = starPoints(tips, dent)
  const halves: [number[], number[]] = [[], []]
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!
    halves[i % 2 ? 1 : 0].push(a.x, a.y, 0, b.x, b.y, 0, 0, 0, depth)
    halves[i % 2 ? 1 : 0].push(b.x, b.y, 0, a.x, a.y, 0, 0, 0, -depth)
  })
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(halves.flat(), 3))
  geometry.computeVertexNormals()
  const count = halves[0].length / 3
  geometry.addGroup(0, count, 0)
  geometry.addGroup(count, count, 1)
  return geometry
}

/** Cut from thick cloth. */
export function flatStar(tips: number, dent: number, depth: number) {
  return new ExtrudeGeometry(new Shape(starPoints(tips, dent)), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
}
