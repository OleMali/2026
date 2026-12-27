import { readToken } from '@/tokens/readToken'
import { TREE } from '../envelope'

export function Trunk() {
  const height = TREE.base + 0.4
  return (
    <mesh position-y={height / 2}>
      <cylinderGeometry args={[0.12, 0.15, height, 16]} />
      <meshStandardMaterial color={readToken('--scene-trunk')} roughness={0.9} />
    </mesh>
  )
}
