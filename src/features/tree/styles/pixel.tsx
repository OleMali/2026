import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Matrix4 } from 'three'
import { seededRandom } from '@/lib/seededRandom'
import { readToken } from '@/tokens/readToken'
import { radiusAt, STAR, TREE } from '../envelope'
import { ONE_STEP_DARKER } from './darker'
import { pixelated } from './outlines'
import { PatternMaterial } from './PatternMaterial'
import { pixels } from './patterns'
import { drawnImage, drawnTexture } from './texture'
import { Trunk } from './Trunk'

const color = (name: string) => readToken(`--color-pixel-${name}`)
const CELL = 0.17
/** Of the tree. The light would wash out deep colors, and it is a step darker than its balls. */
const BRIGHTNESS = 0.75 * ONE_STEP_DARKER

/** Every grid cell on the surface of the cone. Hidden ones inside are skipped. */
function surfaceCells() {
  const cells: [number, number, number][] = []
  const reach = Math.ceil(TREE.radius / CELL)
  for (let y = TREE.base + CELL / 2; y < TREE.height; y += CELL) {
    const radius = Math.max(radiusAt(y), CELL * 0.6)
    for (let x = -reach; x <= reach; x++)
      for (let z = -reach; z <= reach; z++) {
        const distance = Math.hypot(x, z) * CELL
        if (distance <= radius && distance > radius - CELL * 2) cells.push([x * CELL, y, z * CELL])
      }
  }
  return cells
}

const STAR_PIXELS = [
  '....x....',
  '....x....',
  '...xxx...',
  'xxxxxxxxx',
  '.xxxxxxx.',
  '..xxxxx..',
  '..xxxxx..',
  '.xxx.xxx.',
  '.x.....x.',
]

function Star() {
  const cell = (STAR.radius * 2) / STAR_PIXELS.length
  return STAR_PIXELS.flatMap((row, y) =>
    [...row].map(
      (pixel, x) =>
        pixel === 'x' && (
          <mesh key={`${x}-${y}`} position={[(x - 4) * cell, STAR.y + (4 - y) * cell, 0]}>
            <boxGeometry args={[cell * 0.96, cell * 0.96, cell * 3]} />
            <meshStandardMaterial color={color('white')} roughness={0.7} envMapIntensity={0.3} />
          </mesh>
        ),
    ),
  )
}

function Tree() {
  const ref = useRef<InstancedMesh>(null)
  const cells = useMemo(surfaceCells, [])

  useLayoutEffect(() => {
    const mesh = ref.current!
    const random = seededRandom(26)
    const palette = ['orange', 'orange', 'blue', 'blue', 'black', 'gray'].map((name) => new Color(color(name)))
    const matrix = new Matrix4()
    cells.forEach(([x, y, z], i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z))
      mesh.setColorAt(i, palette[Math.floor(random() * palette.length)]!)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [cells])

  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, cells.length]} frustumCulled={false}>
        <boxGeometry args={[CELL * 0.96, CELL * 0.96, CELL * 0.96]} />
        <meshStandardMaterial color={[BRIGHTNESS, BRIGHTNESS, BRIGHTNESS]} roughness={0.7} envMapIntensity={0.3} />
      </instancedMesh>
      <Star />
      <Trunk brightness={ONE_STEP_DARKER} />
    </>
  )
}

const palettes = () => [
  [color('orange'), color('black')],
  [color('blue'), color('white')],
  [color('white'), color('black'), color('gray')],
  [color('orange'), color('blue')],
]

function BallMaterial({ slot }: { slot: number }) {
  const all = palettes()
  const index = slot % all.length
  return <PatternMaterial map={drawnTexture(`pixel-${index}`, pixels(all[index]!, 8, index + 4), { sharp: true })} />
}

export const pixel = {
  value: 'pixel',
  label: 'Pixel',
  Tree,
  outline: pixelated,
  titleLayout: 'rows',
  BallMaterial,
  pixelated: true,
  swatch: () => drawnImage('pixel-swatch', pixels([color('orange'), color('blue'), color('white')], 5, 9)),
} as const
