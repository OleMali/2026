import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type Mesh } from 'three'
import { readToken } from '@/tokens/readToken'
import { STAR } from './envelope'
import { usePrepared } from './usePrepared'
import { GLOW_AT, GLOW_FADE, vanishClock } from './vanish'

const SIZE = 2.4
const BRIGHTEST = 0.3

const vertexShader = /* glsl */ `
  varying vec2 at;
  void main() {
    at = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 light;
  uniform float strength;
  varying vec2 at;
  void main() {
    float d = min(length(at), 1.0);
    gl_FragColor = vec4(light, pow(1.0 - d, 3.0) * strength);
    #include <colorspace_fragment>
  }
`

/** The star glows faintly while the dust of the photos arrives. */
export function StarGlow() {
  const mesh = useRef<Mesh>(null)
  const uniforms = useMemo(() => ({ light: { value: new Color(readToken('--scene-light')) }, strength: { value: 0 } }), [])
  usePrepared(mesh)
  useFrame(() => {
    const { time } = vanishClock
    mesh.current!.visible = time >= 0
    const rise = Math.min(1, Math.max(0, time / GLOW_AT))
    const fall = Math.min(1, Math.max(0, (time - GLOW_AT) / GLOW_FADE))
    uniforms.strength.value = BRIGHTEST * rise * rise * (1 - fall) ** 2
  })
  return (
    <mesh ref={mesh} position={[0, STAR.y, 0.4]} visible={false}>
      <planeGeometry args={[SIZE, SIZE]} />
      <shaderMaterial
        args={[{ uniforms, vertexShader, fragmentShader }]}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  )
}
