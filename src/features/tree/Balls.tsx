import { useLayoutEffect, useMemo } from 'react'
import { useOrnaments } from '@/features/ornaments/store'
import { Ball } from './Ball'
import { ballLayout, ballRadius } from './ballLayout'
import { BALL_RADIUS } from './envelope'
import { ballGeometry } from './flatBall'
import { hangAt } from './hang'
import { stage } from './stage'
import type { TreeStyle } from './styles'

/** Plain balls, so an empty tree still looks like Christmas. The first photo replaces them. */
export const PLAIN_BALLS = 14

export function Balls({ treeStyle }: { treeStyle: TreeStyle }) {
  const slots = useOrnaments((state) => state.slots)
  const count = slots.length || PLAIN_BALLS
  const layout = useMemo(() => ballLayout(count), [count])

  useLayoutEffect(() => {
    stage.balls.length = Math.min(stage.balls.length, count)
    stage.spins.length = Math.min(stage.spins.length, count)
  }, [count])

  // Read by the photo that follows a finger from one ball to another.
  useLayoutEffect(() => {
    stage.outline = treeStyle.outline
    stage.titleLayout = treeStyle.titleLayout
  }, [treeStyle])

  return layout.map((position, slot) => {
    const media = slots[slot] ?? null
    return (
      // Keyed by photo, so a photo keeps its ball and the ball travels when the tree rearranges.
      <Ball
        key={media?.id ?? slot}
        slot={slot}
        media={media}
        count={count}
        position={media?.place ? hangAt(media.place, ballRadius(count)) : position}
        size={ballRadius(count) / BALL_RADIUS}
        geometry={ballGeometry(treeStyle.outline)}
        treeStyle={treeStyle}
      />
    )
  })
}
