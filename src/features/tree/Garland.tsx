import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { CatmullRomCurve3, Color, TubeGeometry, Vector3 } from 'three'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { readToken } from '@/tokens/readToken'
import { radiusAt, TREE } from './envelope'
import { usePointScale } from './usePointScale'

const TURNS = 6
const LIGHTS = 130

const vertexShader = /* glsl */ `
  attribute float seed;
  uniform float time;
  uniform float pixelsPerUnit;
  varying float glow;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    glow = 0.65 + 0.35 * sin(time * (0.8 + seed) + seed * 40.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = 0.62 * pixelsPerUnit / -view.z;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  varying float glow;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    // Bright in the middle, then it fades away. Nowhere does it have an edge.
    float bulb = exp(-d * d * 48.0);
    float halo = exp(-d * d * 9.0) * (1.0 - smoothstep(0.6, 1.0, d)) * 0.42;
    gl_FragColor = vec4(mix(color, vec3(1.0), bulb * 0.6), 1.0);
    #include <colorspace_fragment>
    // The bulb covers what is behind it. Its glow mostly adds light, or it would look like fog.
    gl_FragColor = vec4(gl_FragColor.rgb * (bulb + halo), bulb + halo * 0.4) * glow;
  }
`

export function Garland() {
  const reduced = useReducedMotion()
  const { positions, seeds, wire } = useMemo(() => {
    const point = (t: number) => {
      const y = TREE.base + 0.12 + t * (TREE.height - TREE.base - 0.3)
      // Tighter turns near the top keep the gaps between them even.
      const angle = TURNS * 2 * Math.PI * (1 - (1 - t) ** 1.3)
      const radius = radiusAt(y) + 0.08
      return new Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius)
    }
    // Lights are spaced by length, not by t, or they would bunch up at the top.
    const curve = new CatmullRomCurve3(Array.from({ length: 200 }, (_, i) => point(i / 199)))
    curve.arcLengthDivisions = 800
    const lights = curve.getSpacedPoints(LIGHTS - 1)
    return {
      positions: new Float32Array(lights.flatMap((p) => p.toArray())),
      seeds: new Float32Array(lights.map((_, i) => (i * 0.618034) % 1)),
      wire: new TubeGeometry(curve, 500, 0.008, 4),
    }
  }, [])

  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      pixelsPerUnit: { value: 1 },
      color: { value: new Color(readToken('--scene-light')) },
    }),
    [],
  )
  usePointScale(uniforms)
  useFrame((_, delta) => {
    uniforms.time.value += delta * (reduced ? 0.3 : 1.6)
  })

  return (
    <>
      <mesh geometry={wire}>
        <meshStandardMaterial color={readToken('--scene-wire')} roughness={0.7} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
        </bufferGeometry>
        <shaderMaterial
          args={[{ uniforms, vertexShader, fragmentShader }]}
          transparent
          premultipliedAlpha
          depthWrite={false}
        />
      </points>
    </>
  )
}
