import type { Texture } from 'three'

interface PatternMaterialProps {
  map: Texture
  attach?: string
  /** Below 1 for deep colors, which the light would wash out. */
  brightness?: number
}

/** Print on paper: partly self-lit, so colors stay as flat and bright as their tokens. */
export function PatternMaterial({ map, attach, brightness = 1 }: PatternMaterialProps) {
  return (
    <meshStandardMaterial
      attach={attach ?? 'material'}
      map={map}
      color={[brightness, brightness, brightness]}
      emissiveMap={map}
      emissive="white"
      emissiveIntensity={0.25 * brightness}
      roughness={0.75}
      envMapIntensity={0.15}
    />
  )
}
