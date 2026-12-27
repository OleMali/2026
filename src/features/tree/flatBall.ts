import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BALL_RADIUS } from './envelope'
import { inset, type Outline, outwardOf } from './styles/outlines'

const HALF = 0.025 // Half the thickness.
/** In ball radii. It covers the edge of the photo, so the ball stays as big as it is. */
const RIM = 0.02

export interface BallGeometry {
  /** Two faces, back to back. Each shows the picture as it is, cropped to the outline. */
  faces: BufferGeometry
  /** The edge between the faces. */
  edge: BufferGeometry
  /** Over the edge of the picture, on both faces. */
  rim: BufferGeometry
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
      rim: createRim(outline),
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

/** `across` goes from 0 at the outline to 1 at the inner side. `outward` points away from the picture. */
function createRim(outline: Outline) {
  const inner = inset(outline, RIM)
  const values = { position: [] as number[], uv: [] as number[], outward: [] as number[], across: [] as number[] }
  outline.forEach((from, i) => {
    const next = (i + 1) % outline.length
    const to = outline[next]!
    const add = ([x, y]: Outline[number], across: number) => {
      values.position.push(x * BALL_RADIUS, y * BALL_RADIUS, HALF + 0.003)
      values.uv.push(0.5 + x / 2, 0.5 + y / 2)
      values.outward.push(...outwardOf(from, to))
      values.across.push(across)
    }
    add(from, 0)
    add(to, 0)
    add(inner[next]!, 1)
    add(from, 0)
    add(inner[next]!, 1)
    add(inner[i]!, 1)
  })
  const front = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(values.position, 3))
    .setAttribute('uv', new Float32BufferAttribute(values.uv, 2))
    .setAttribute('outward', new Float32BufferAttribute(values.outward, 2))
    .setAttribute('across', new Float32BufferAttribute(values.across, 1))
  return mergeGeometries([front, front.clone().rotateY(Math.PI)])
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
