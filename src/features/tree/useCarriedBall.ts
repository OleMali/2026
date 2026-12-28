import { useFrame } from '@react-three/fiber'
import { ballCount, useOrnaments } from '@/features/ornaments/store'
import { ballRadius, treeWidth } from './ballLayout'
import { fitCamera } from './fitCamera'
import { placeUnder } from './hang'
import { stage } from './stage'
import { unzoom } from './zoomView'

/** Radians per second. */
const EDGE_TURN = 1.4
/** Radii in front of the tree, so a carried ball passes over the others. */
export const CARRY_LIFT = 1.6

/** Finds the spot under a carried ball. Held past the side of the tree, it turns the tree to reach the back. */
export function useCarriedBall() {
  useFrame(({ size: { width, height } }, delta) => {
    const { carried } = stage
    if (!carried) return
    const count = ballCount(useOrnaments.getState())
    const size = ballRadius(count)
    const camera = fitCamera(stage.rect, height, treeWidth(count))
    const { place, beyond } = placeUnder(unzoom(carried, stage.pinch), { width, height, camera, rotation: stage.rotation }, size, size * CARRY_LIFT)
    carried.place = place
    stage.rotation -= beyond * EDGE_TURN * Math.min(delta, 0.1)
  }, -1)
}
