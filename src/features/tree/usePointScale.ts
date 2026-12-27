import { useFrame } from '@react-three/fiber'

/** gl_PointSize is in device pixels. This converts from world units at any size, zoom or export scale. */
export function usePointScale(uniforms: { pixelsPerUnit: { value: number } }) {
  useFrame(({ camera, gl }) => {
    uniforms.pixelsPerUnit.value = (gl.domElement.height / 2) * camera.projectionMatrix.elements[5]!
  })
}
