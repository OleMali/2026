import { useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, type Points, type Texture } from 'three'
import { seededRandom } from '@/lib/seededRandom'
import { BALL_RADIUS, STAR } from './envelope'
import { photoShader, photoUniforms } from './photoShader'
import type { Outline } from './styles/outlines'
import { usePointScale } from './usePointScale'
import { usePrepared } from './usePrepared'
import { BURN, burnShader, FLIGHT, type VanishUniforms } from './vanish'

/** For the whole tree. Many photos get fewer grains each, so 100 are as fast as 10. */
const GRAINS = 7000
const MOST = 450

// All movement happens on the GPU, as with the snow.
const vertexShader = /* glsl */ `
  attribute vec2 spot;
  attribute vec3 chance;
  uniform float age;
  uniform float burn;
  uniform float pixelsPerUnit;
  uniform vec3 light;
  varying vec3 tint;
  varying float solid;
  varying float shine;
  ${photoShader}
  ${burnShader}
  void main() {
    // A grain leaves when the burning edge passes its spot.
    float t = (age - burnsAt(spot) * burn) / (${FLIGHT.toFixed(2)} * (0.75 + 0.25 * chance.x));
    if (t <= 0.0 || t >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    vec3 from = (modelMatrix * vec4(position, 1.0)).xyz;
    // Around the trunk and up into the star. It starts slowly and is pulled in at the end.
    float climb = t * t * (3.0 - 2.0 * t);
    float reach = length(from.xz) * (1.0 - climb) + sin(t * 3.14159) * (0.1 + chance.y * 0.3);
    float turn = atan(from.x, from.z) + climb * (1.6 + chance.z * 2.2);
    vec3 at = vec3(sin(turn) * reach, mix(from.y, ${STAR.y.toFixed(2)}, climb), cos(turn) * reach);
    at += sin(vec3(5.0, 7.0, 6.0) * t + chance * 40.0) * 0.07 * sin(t * 3.14159);
    // The first moment is a puff out of the photo itself.
    at = mix(from + vec3(0.0, t * 0.6, 0.0), at, smoothstep(0.0, 0.25, t));

    vec4 view = viewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * view;
    float size = (0.014 + chance.y * chance.y * 0.024) * (1.0 - 0.5 * t);
    if (pixels > 0.0) size *= 0.6; // Squares are solid to their corners.
    gl_PointSize = max(size * pixelsPerUnit / -view.z, 1.5);

    vec3 color = photoAt(spot);
    tint = mix(color, light, smoothstep(0.25, 0.95, t));
    shine = smoothstep(0.0, 0.6, t);
    // Most of it fades on the way. Only a little reaches the star.
    float end = 0.45 + 0.55 * chance.z;
    solid = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(end - 0.35, end, t)) * 0.75;
  }
`

const fragmentShader = /* glsl */ `
  uniform float pixels;
  varying vec3 tint;
  varying float solid;
  varying float shine;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float grain = pixels > 0.0 ? 1.0 : smoothstep(1.0, 0.25, d);
    gl_FragColor = vec4(tint, 1.0);
    #include <colorspace_fragment>
    // Paint at first, light at the end: without alpha, a color adds to what is behind it.
    float strength = grain * solid;
    gl_FragColor = vec4(gl_FragColor.rgb * strength, strength * (1.0 - shine));
  }
`

const inside = (outline: Outline, x: number, y: number) =>
  outline.reduce((is, [ax, ay], i) => {
    const [bx, by] = outline.at(i - 1)!
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is
  }, false)

/** Grains spread over the shape of a ball. */
function createGrains(outline: Outline, count: number) {
  const random = seededRandom(12)
  const values = { position: [] as number[], spot: [] as number[], chance: [] as number[] }
  while (values.spot.length < count * 2) {
    const [x, y] = [random() * 2 - 1, random() * 2 - 1]
    if (!inside(outline, x, y)) continue
    values.position.push(x * BALL_RADIUS, y * BALL_RADIUS, 0.03)
    values.spot.push(0.5 + x / 2, 0.5 + y / 2)
    values.chance.push(random(), random(), random())
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(values.position, 3))
    .setAttribute('spot', new Float32BufferAttribute(values.spot, 2))
    .setAttribute('chance', new Float32BufferAttribute(values.chance, 3))
}

let latest: { outline: Outline; count: number; geometry: BufferGeometry } | undefined

/** Every ball has the same shape, so they share their grains. */
function grains(outline: Outline, count: number) {
  if (latest?.outline !== outline || latest.count !== count) {
    latest?.geometry.dispose()
    latest = { outline, count, geometry: createGrains(outline, count) }
  }
  return latest.geometry
}

interface DustProps {
  photo: Texture
  outline: Outline
  /** How many balls there are. */
  balls: number
  vanish: VanishUniforms
  visible: boolean
}

/** What a burning photo turns into. It flies to the star in the photo's own colors and fades into light. */
export function Dust({ photo, outline, balls, vanish, visible }: DustProps) {
  const points = useRef<Points>(null)
  const uniforms = useMemo(
    () => ({ ...photoUniforms(photo), pixelsPerUnit: { value: 1 }, burn: { value: BURN }, ...vanish }),
    [photo, vanish],
  )
  usePointScale(uniforms)
  usePrepared(points)
  return (
    <points
      ref={points}
      visible={visible}
      geometry={grains(outline, Math.min(MOST, Math.floor(GRAINS / balls)))}
      frustumCulled={false}
    >
      <shaderMaterial args={[{ uniforms, vertexShader, fragmentShader }]} transparent premultipliedAlpha depthWrite={false} />
    </points>
  )
}
