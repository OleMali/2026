import { useMemo } from 'react'
import type { BufferGeometry, Texture } from 'three'
import { photoShader, photoUniforms } from './photoShader'
import { burnAwayShader, burnShader, type VanishUniforms } from './vanish'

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
  varying vec2 spot;
  varying vec2 side;
  varying float inside;
  ${photoShader}
  ${burnShader}
  ${burnAwayShader}
  void main() {
    // The rim is round like a glass rod, so it shows a part of the photo from further in.
    float bend = pow(1.0 - inside, 2.0) * 0.08;
    vec3 color = photoAt(clamp(spot - side * bend, 0.0, 1.0));

    // Light from the top left. It also leaves the glass on the opposite side.
    float facing = dot(normalize(side), normalize(vec2(-0.5, 0.85)));
    float lit = 0.35 + 0.65 * smoothstep(0.1, 1.0, abs(facing));
    float edge = 1.0 - smoothstep(0.0, 0.7, inside);
    gl_FragColor = vec4(burnAway(mix(color, vec3(1.0), 0.12 + edge * lit * 0.75), spot), 1.0);
    #include <colorspace_fragment>
  }
`

/** A rim of clear glass over the edge of a photo. It sets the photo apart from the tree behind it. */
export function GlassRim({ geometry, photo, vanish }: { geometry: BufferGeometry; photo: Texture; vanish: VanishUniforms }) {
  const uniforms = useMemo(() => ({ ...photoUniforms(photo), ...vanish }), [photo, vanish])
  return (
    <mesh geometry={geometry}>
      <shaderMaterial key={photo.uuid} args={[{ uniforms, vertexShader, fragmentShader }]} />
    </mesh>
  )
}
