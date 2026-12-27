import { useMemo } from 'react'
import type { BufferGeometry, Texture } from 'three'

const vertexShader = /* glsl */ `
  attribute vec2 outward;
  attribute float across;
  varying vec2 spot;
  varying vec2 side;
  varying float inside;
  void main() {
    spot = uv;
    side = outward;
    inside = across;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D photo;
  uniform mat3 crop;
  varying vec2 spot;
  varying vec2 side;
  varying float inside;
  void main() {
    // The rim is round like a glass rod, so it shows a part of the photo from further in.
    float bend = pow(1.0 - inside, 2.0) * 0.08;
    vec2 at = (crop * vec3(clamp(spot - side * bend, 0.0, 1.0), 1.0)).xy;
    vec3 color = texture2D(photo, at).rgb;

    // Light from the top left. It also leaves the glass on the opposite side.
    float facing = dot(normalize(side), normalize(vec2(-0.5, 0.85)));
    float lit = 0.35 + 0.65 * smoothstep(0.1, 1.0, abs(facing));
    float edge = 1.0 - smoothstep(0.0, 0.7, inside);
    gl_FragColor = vec4(mix(color, vec3(1.0), 0.12 + edge * lit * 0.75), 1.0);
    #include <colorspace_fragment>
  }
`

/** A rim of clear glass over the edge of a photo. It sets the photo apart from the tree behind it. */
export function GlassRim({ geometry, photo }: { geometry: BufferGeometry; photo: Texture }) {
  const uniforms = useMemo(() => {
    photo.updateMatrix() // Videos are cropped with it.
    return { photo: { value: photo }, crop: { value: photo.matrix } }
  }, [photo])
  return (
    <mesh geometry={geometry}>
      <shaderMaterial key={photo.uuid} args={[{ uniforms, vertexShader, fragmentShader }]} />
    </mesh>
  )
}
