import { readToken } from '@/tokens/readToken'
import { radiusAt, TREE } from '../envelope'
import { hexagon } from './outlines'
import { PatternMaterial } from './PatternMaterial'
import { ovals, rays } from './patterns'
import { drawnImage, drawnTexture } from './texture'
import { Trunk } from './Trunk'

const color = (name: string) => readToken(`--color-geo-${name}`)

/** Always two colors per pattern. From the bottom of the tree to the top. */
const prints = [
  { pattern: rays, name: 'rays', background: 'blue', shape: 'pink' },
  { pattern: ovals, name: 'ovals', background: 'pink', shape: 'orange' },
  { pattern: rays, name: 'rays', background: 'lilac', shape: 'olive' },
  { pattern: rays, name: 'rays', background: 'orange', shape: 'pink' },
  { pattern: ovals, name: 'ovals', background: 'blue', shape: 'lilac' },
] as const

const printTexture = (index: number, repeat: [number, number] = [1, 1]) => {
  const { pattern, name, background, shape } = prints[index % prints.length]!
  return drawnTexture(`geo-${name}-${background}`, pattern(color(background), color(shape)), { repeat })
}

const STEP = (TREE.height - TREE.base) / prints.length

/** Separate printed drums with a small step between them. */
function Tree() {
  return (
    <>
      {prints.map(({ background }, i) => {
        const bottom = TREE.base + i * STEP
        const lower = radiusAt(bottom)
        const upper = i === prints.length - 1 ? 0.02 : radiusAt(bottom + STEP) + 0.06
        const around = Math.max(3, Math.round((Math.PI * (lower + upper)) / STEP))
        return (
          <mesh key={i} position-y={bottom + STEP / 2} rotation-y={i * 0.5}>
            <cylinderGeometry args={[upper, lower, STEP - 0.03, 64]} />
            <PatternMaterial attach="material-0" map={printTexture(i, [around, 1])} />
            <meshStandardMaterial attach="material-1" color={color(background)} />
            <meshStandardMaterial attach="material-2" color={color(background)} />
          </mesh>
        )
      })}
      <Trunk />
    </>
  )
}

function BallMaterial({ slot }: { slot: number }) {
  return <PatternMaterial map={printTexture(slot * 3 + 1)} />
}

export const geo = {
  value: 'geo',
  label: 'Geometric',
  Tree,
  outline: hexagon,
  titleLayout: 'edge',
  BallMaterial,
  swatch: () => drawnImage('geo-swatch', rays(color('blue'), color('pink'))),
} as const
