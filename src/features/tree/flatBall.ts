import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BALL_RADIUS } from './envelope'
import type { Outline } from './styles/outlines'

const HALF = 0.025 // Half the thickness.

export interface BallGeometry {
  /** Two faces, back to back. Each shows the picture as it is, cropped to the outline. */
  faces: BufferGeometry
  /** The edge between the faces. */
  edge: BufferGeometry
  shadow: BufferGeometry
  highlight: BufferGeometry
  /** Where the cap sits. */
  top: number
}

const cache = new Map<Outline, BallGeometry>()

/** Built once per outline and kept, so switching styles back and forth is instant. */
export function ballGeometry(outline: Outline): BallGeometry {
  let geometry = cache.get(outline)
  if (!geometry) {
    geometry = {
      faces: createFaces(outline),
      edge: createEdge(outline),
      shadow: createBand(outline, 0.85, 1.32),
      highlight: createBand(outline, 0.85, 1.12),
      top: Math.max(...outline.map(([, y]) => y)) * BALL_RADIUS,
    }
    cache.set(outline, geometry)
  }
  return geometry
}

function createFaces(outline: Outline) {
  const front = new ShapeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))))
  const position = front.attributes.position!
  const uv = front.attributes.uv!
  for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5 + position.getX(i) / 2, 0.5 + position.getY(i) / 2)
  front.scale(BALL_RADIUS, BALL_RADIUS, 1).translate(0, 0, HALF)
  // Turned, not mirrored, so the picture reads the right way from behind too.
  return mergeGeometries([front, front.clone().rotateY(Math.PI)])
}

/** Calls back with every side of the outline. */
const eachSide = (outline: Outline, add: (from: Outline[number], to: Outline[number]) => void) =>
  outline.forEach((from, i) => add(from, outline[(i + 1) % outline.length]!))

function createEdge(outline: Outline) {
  const points: number[] = []
  eachSide(outline, ([ax, ay], [bx, by]) => {
    const [x1, y1, x2, y2] = [ax, ay, bx, by].map((value) => value * BALL_RADIUS) as [number, number, number, number]
    points.push(x1, y1, HALF, x1, y1, -HALF, x2, y2, -HALF)
    points.push(x1, y1, HALF, x2, y2, -HALF, x2, y2, HALF)
  })
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** A flat band that follows the outline. `fade` goes from 1 inside to 0 outside. */
function createBand(outline: Outline, inner: number, outer: number) {
  const points: number[] = []
  const fade: number[] = []
  eachSide(outline, ([ax, ay], [bx, by]) => {
    const add = (x: number, y: number, reach: number) => {
      points.push(x * reach * BALL_RADIUS, y * reach * BALL_RADIUS, 0)
      fade.push(reach === inner ? 1 : 0)
    }
    add(ax, ay, inner)
    add(ax, ay, outer)
    add(bx, by, outer)
    add(ax, ay, inner)
    add(bx, by, outer)
    add(bx, by, inner)
  })
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(points, 3))
    .setAttribute('fade', new Float32BufferAttribute(fade, 1))
}
