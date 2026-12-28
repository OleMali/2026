import { useMemo } from 'react'
import { type BufferGeometry, Color, DoubleSide } from 'three'
import { readToken } from '@/tokens/readToken'
import { BALL_RADIUS } from './envelope'
import type { VanishUniforms } from './vanish'

const vertexShader = /* glsl */ `
  attribute float fade;
  varying float strength;
  void main() {
    strength = fade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float gone;
  varying float strength;
  void main() {
    float soft = smoothstep(0.0, 1.0, strength);
    gl_FragColor = vec4(color, soft * soft * 0.5 * (1.0 - gone));
    #include <colorspace_fragment>
  }
`

/** A soft shadow around a ball, a little low, as if lit from above. It lifts the ball off a tree of a similar color. */
export function BallShadow({ geometry, vanish }: { geometry: BufferGeometry; vanish: VanishUniforms }) {
  // Balls are built anew for each style, so the color is read once.
  const uniforms = useMemo(() => ({ color: { value: new Color(readToken('--scene-shadow')) }, gone: vanish.gone }), [vanish])
  return (
    // Between the two faces, so it only shows around them.
    <mesh geometry={geometry} position-y={-BALL_RADIUS * 0.06}>
      <shaderMaterial args={[{ uniforms, vertexShader, fragmentShader }]} side={DoubleSide} transparent depthWrite={false} />
    </mesh>
  )
}
