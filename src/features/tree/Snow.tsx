import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { Color, Vector3 } from 'three'
import { seededRandom } from '@/lib/seededRandom'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { readToken } from '@/tokens/readToken'
import { BOUNDS } from './envelope'
import { FOV } from './fitCamera'
import { usePointScale } from './usePointScale'

const FLAKES = 900
const DEPTH = 9

// All movement happens on the GPU. JavaScript only advances the clock.
const vertexShader = /* glsl */ `
  attribute float seed;
  uniform float time;
  uniform float pixelsPerUnit;
  uniform vec3 area;
  uniform float square;
  varying float shimmer;
  void main() {
    vec3 p = position;
    p.y = fract(p.y - time * (0.025 + seed * 0.03));
    p = (p - 0.5) * area;
    p.x += sin(time * 0.5 + seed * 60.0) * 0.25;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    // Each flake catches the light briefly, then dims again.
    shimmer = 0.35 + pow(0.5 + 0.5 * sin(time * (0.8 + seed) + seed * 90.0), 10.0);
    gl_Position = projectionMatrix * view;
    // A round flake fades toward its edge. A square one is solid, so it needs far less size to show as much.
    float size = (0.05 + seed * 0.07) * mix(1.0, 0.3, square);
    gl_PointSize = max(size * pixelsPerUnit / -view.z, 1.5);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float square;
  varying float shimmer;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float flake = mix(pow(max(1.0 - d, 0.0), 1.2), 0.6, square);
    gl_FragColor = vec4(color, min(flake * shimmer * 1.2, 1.0));
    #include <colorspace_fragment>
  }
`

export function Snow({ square = false }: { square?: boolean }) {
  const reduced = useReducedMotion()
  const { positions, seeds } = useMemo(() => {
    const random = seededRandom(26)
    return {
      positions: Float32Array.from({ length: FLAKES * 3 }, random),
      seeds: Float32Array.from({ length: FLAKES }, random),
    }
  }, [])
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      pixelsPerUnit: { value: 1 },
      area: { value: new Vector3(1, 1, DEPTH) },
      color: { value: new Color(readToken('--scene-snow')) },
      square: { value: square ? 1 : 0 },
    }),
    [square],
  )
  usePointScale(uniforms)
  const size = useThree((state) => state.size)
  useFrame(({ camera }, delta) => {
    // Fill the screen at the back of the volume, so no viewport shows an edge.
    const height = 2 * Math.tan((FOV * Math.PI) / 360) * (camera.position.z + DEPTH / 2)
    uniforms.area.value.set((height * size.width) / size.height, height, DEPTH)
    if (!reduced) uniforms.time.value += delta
  })

  return (
    <points position-y={BOUNDS.height / 2} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        args={[{ uniforms, vertexShader, fragmentShader }]}
        transparent
        depthWrite={false}
      />
    </points>
  )
}
