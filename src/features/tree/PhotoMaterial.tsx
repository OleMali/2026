import { useMemo } from 'react'
import type { Texture } from 'three'
import { photoShader, photoUniforms } from './photoShader'
import { burnAwayShader, burnShader, type VanishUniforms } from './vanish'

const vertexShader = /* glsl */ `
  varying vec2 spot;
  void main() {
    spot = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  varying vec2 spot;
  ${photoShader}
  ${burnShader}
  ${burnAwayShader}
  void main() {
    gl_FragColor = vec4(burnAway(photoAt(spot), spot), 1.0);
    #include <colorspace_fragment>
  }
`

/** No light and no tone mapping: the photo keeps its own colors. It burns away when everything is deleted. */
export function PhotoMaterial({ photo, vanish }: { photo: Texture; vanish: VanishUniforms }) {
  const uniforms = useMemo(() => ({ ...photoUniforms(photo), ...vanish }), [photo, vanish])
  return <shaderMaterial key={photo.uuid} args={[{ uniforms, vertexShader, fragmentShader }]} />
}
