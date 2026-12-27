import { useMemo } from 'react'
import { ConeGeometry, Vector3 } from 'three'
import { seededRandom } from '@/lib/seededRandom'
import { readToken } from '@/tokens/readToken'
import { radiusAt, STAR, TREE } from '../envelope'
import { circle } from './outlines'
import { foldedStar } from './starShapes'
import { type Draw, drawnImage, drawnTexture } from './texture'
import { Trunk } from './Trunk'

const color = (name: string) => readToken(`--color-foil-${name}`)

/**
 * A matcap: the color depends only on which way the surface faces.
 * Bands of pastel in there plus creases in the geometry read as holographic foil.
 */
const hologram: Draw = (c, w, h) => {
  const base = c.createLinearGradient(0, 0, w, h)
  const bands = ['blue', 'cyan', 'yellow', 'pink', 'violet', 'cyan', 'yellow', 'pink', 'blue']
  bands.forEach((name, i) => base.addColorStop(i / (bands.length - 1), color(name)))
  c.fillStyle = base
  c.fillRect(0, 0, w, h)

  const glow = (x: number, y: number, radius: number, inner: string, outer: string) => {
    const gradient = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * w)
    gradient.addColorStop(0, inner)
    gradient.addColorStop(1, outer)
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
  }
  glow(0.35, 0.28, 0.24, 'rgb(255 255 255 / 0.95)', 'rgb(255 255 255 / 0)')
  glow(0.72, 0.6, 0.14, 'rgb(255 255 255 / 0.7)', 'rgb(255 255 255 / 0)')
  // A darker rim gives the metal its weight.
  const rim = c.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5)
  rim.addColorStop(0, 'rgb(60 70 130 / 0)')
  rim.addColorStop(1, 'rgb(60 70 130 / 0.55)')
  c.fillStyle = rim
  c.fillRect(0, 0, w, h)
}

const matcap = () => drawnTexture('foil', hologram)

/** Pushes the surface in and out along sharp folds. Works on position, so the seam stays closed. */
function crumple(geometry: ConeGeometry, seed: number) {
  const position = geometry.attributes.position!
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const radius = Math.hypot(x, z)
    if (radius < 0.001) continue
    const angle = Math.atan2(z, x)
    const ridge = (value: number) => Math.abs(Math.sin(value))
    const fold =
      ridge(angle * 4 + Math.sin(y * 5 + seed) * 1.2) * 0.5 +
      ridge(angle * 7 - y * 6 + seed) * 0.3 +
      ridge(y * 9 + Math.sin(angle * 3 + seed) * 2) * 0.2
    const scale = 1 - fold * 0.16
    position.setXYZ(i, x * scale, y, z * scale)
  }
  geometry.computeVertexNormals()
  closeSeam(geometry)
  return geometry
}

/** The first and last column share a place but not a normal, which shows as a vertical line. */
function closeSeam(geometry: ConeGeometry) {
  const normal = geometry.attributes.normal!
  const { radialSegments, heightSegments } = geometry.parameters
  const [a, b] = [new Vector3(), new Vector3()]
  for (let row = 0; row <= heightSegments; row++) {
    const first = row * (radialSegments + 1)
    const last = first + radialSegments
    a.fromBufferAttribute(normal, first).add(b.fromBufferAttribute(normal, last)).normalize()
    normal.setXYZ(first, a.x, a.y, a.z)
    normal.setXYZ(last, a.x, a.y, a.z)
  }
}

function Star() {
  const geometry = useMemo(() => foldedStar(5, 0.45, 0.11), [])
  return (
    <mesh geometry={geometry} position-y={STAR.y}>
      <meshMatcapMaterial attach="material-0" matcap={matcap()} />
      <meshMatcapMaterial attach="material-1" matcap={matcap()} color={color('yellow')} />
    </mesh>
  )
}

const LAYERS = 4
const STEP = (TREE.height - TREE.base) / (LAYERS + 0.7)

function Tree() {
  const layers = useMemo(
    () =>
      Array.from({ length: LAYERS }, (_, i) => {
        const bottom = TREE.base + i * STEP
        const height = STEP * 1.7
        return { y: bottom + height / 2, geometry: crumple(new ConeGeometry(radiusAt(bottom) + 0.12, height, 160, 40), i * 2) }
      }),
    [],
  )
  return (
    <>
      {layers.map(({ y, geometry }) => (
        <mesh key={y} geometry={geometry} position-y={y}>
          <meshMatcapMaterial matcap={matcap()} />
        </mesh>
      ))}
      <Star />
      <Trunk />
    </>
  )
}

/** Creases for the balls. Without them a flat matcap is a single color. */
const creases: Draw = (c, w, h) => {
  const random = seededRandom(5)
  c.fillStyle = '#808080'
  c.fillRect(0, 0, w, h)
  c.filter = 'blur(5px)'
  for (let i = 0; i < 26; i++) {
    c.strokeStyle = random() > 0.5 ? 'rgb(255 255 255 / 0.7)' : 'rgb(0 0 0 / 0.7)'
    c.lineWidth = 4 + random() * 14
    c.beginPath()
    c.moveTo(random() * w, random() * h)
    c.lineTo(random() * w, random() * h)
    c.stroke()
  }
}

const TINTS = ['#ffffff', 'pink', 'cyan', 'yellow', 'violet'] as const

function BallMaterial({ slot }: { slot: number }) {
  const tint = TINTS[slot % TINTS.length]!
  return (
    <meshMatcapMaterial
      matcap={matcap()}
      bumpMap={drawnTexture('foil-creases', creases)}
      bumpScale={3}
      color={tint.startsWith('#') ? tint : color(tint)}
    />
  )
}

export const foil = {
  value: 'foil',
  label: 'Foil',
  Tree,
  outline: circle,
  titleLayout: 'curve',
  BallMaterial,
  swatch: () => drawnImage('foil', hologram),
} as const
