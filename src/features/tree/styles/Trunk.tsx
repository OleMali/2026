import { Color } from 'three'
import { readToken } from '@/tokens/readToken'
import { TREE } from '../envelope'

export function Trunk({ brightness = 1 }: { brightness?: number }) {
  const height = TREE.base + 0.4
  return (
    <mesh position-y={height / 2}>
      <cylinderGeometry args={[0.12, 0.15, height, 16]} />
      <meshStandardMaterial color={new Color(readToken('--scene-trunk')).multiplyScalar(brightness)} roughness={0.9} />
    </mesh>
  )
}
