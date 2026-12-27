import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { readToken } from '@/tokens/readToken'
import { radiusAt, STAR, TREE } from '../envelope'
import { ONE_STEP_DARKER } from './darker'
import { serrated } from './outlines'
import { PatternMaterial } from './PatternMaterial'
import { flatStar } from './starShapes'
import { drawnImage, drawnTexture } from './texture'
import { Trunk } from './Trunk'
import { fringe, type Palette, REPEAT, squares, star, stripes, triangles, weave, zigzag } from './weave'

const color = (name: string) => readToken(`--color-kilim-${name}`)

const palette = (): Palette => {
  const [ground, dark, cream, red, blue, sage] = ['ground', 'dark', 'cream', 'red', 'blue', 'sage'].map(color) as [
    string,
    string,
    string,
    string,
    string,
    string,
  ]
  const [yellow, camel, pink] = [color('yellow'), color('camel'), color('pink')]
  return {
    ground,
    dark,
    cream,
    red,
    blue,
    sage,
    squares: [
      { field: red, star: dark, diamond: cream, core: pink },
      { field: yellow, star: dark, diamond: pink, core: sage },
      { field: blue, star: cream, diamond: ground, core: sage },
      { field: camel, star: dark, diamond: cream, core: pink },
      { field: dark, star: cream, diamond: ground, core: sage },
      { field: sage, star: cream, diamond: ground, core: camel },
    ],
  }
}

/** Three rugs, one hanging over the next. From the bottom of the tree to the top. */
const TIERS = 3
const STEP = (TREE.height - TREE.base) / TIERS
const OVERLAP = 0.12
const FRINGE = 0.11
const BRIGHTNESS = 0.7
/** The tree is a step darker than its balls. */
const TREE_BRIGHTNESS = BRIGHTNESS * ONE_STEP_DARKER

/** Three layers of felt, the smallest in front. The same from behind. */
const FELT = [
  { name: 'yellow', size: 1, depth: 0.06 },
  { name: 'ground', size: 0.66, depth: 0.1 },
  { name: 'cream', size: 0.34, depth: 0.14 },
] as const

function Star() {
  const layers = useMemo(() => FELT.map((felt) => ({ ...felt, geometry: flatStar(8, 0.68, felt.depth) })), [])
  return layers.map(({ name, size, geometry }) => (
    <mesh key={name} geometry={geometry} position-y={STAR.y} scale={[size, size, 1]}>
      <meshStandardMaterial color={color(name)} roughness={0.9} envMapIntensity={0.3} />
    </mesh>
  ))
}

function Tree() {
  const { draw, rows, width, height } = weave([stripes, squares, triangles, zigzag], palette())
  return (
    <>
      {Array.from({ length: TIERS }, (_, i) => {
        const bottom = TREE.base + i * STEP
        const last = i === TIERS - 1
        const tall = last ? STEP : STEP + OVERLAP
        const lower = radiusAt(bottom) + 0.05
        const upper = last ? 0.01 : radiusAt(bottom + tall) * 0.92
        // As many squares as fit without stretching them.
        const around = Math.max(3, Math.round((Math.PI * (lower + upper)) / ((tall / rows) * REPEAT)))
        const repeat = around / palette().squares.length
        return (
          <group key={i} rotation-y={i * 0.7}>
            <mesh position-y={bottom + tall / 2}>
              <cylinderGeometry args={[upper, lower, tall, 96]} />
              <PatternMaterial
                brightness={TREE_BRIGHTNESS}
                attach="material-0"
                map={drawnTexture('kilim', draw, { width, height, repeat: [repeat, 1] })}
              />
              <meshStandardMaterial attach="material-1" color={color('dark')} />
              <meshStandardMaterial attach="material-2" color={color('dark')} />
            </mesh>
            <mesh position-y={bottom - FRINGE / 2}>
              <cylinderGeometry args={[lower, lower + 0.02, FRINGE, 96, 1, true]} />
              <meshStandardMaterial
                map={drawnTexture('kilim-fringe', fringe(color('cream')), { repeat: [Math.round(lower * 8), 1] })}
                color={[ONE_STEP_DARKER, ONE_STEP_DARKER, ONE_STEP_DARKER]}
                alphaTest={0.4}
                side={DoubleSide}
                roughness={0.9}
              />
            </mesh>
          </group>
        )
      })}
      <Star />
      <Trunk brightness={ONE_STEP_DARKER} />
    </>
  )
}

function BallMaterial({ slot }: { slot: number }) {
  const all = palette().squares
  const index = slot % all.length
  return (
    <PatternMaterial brightness={BRIGHTNESS} map={drawnTexture(`kilim-star-${index}`, star(all[index]!, index + 1))} />
  )
}

export const kilim = {
  value: 'kilim',
  label: 'Kilim',
  Tree,
  outline: serrated,
  titleLayout: 'rows',
  BallMaterial,
  swatch: () => drawnImage('kilim-swatch', star(palette().squares[0]!)),
} as const
