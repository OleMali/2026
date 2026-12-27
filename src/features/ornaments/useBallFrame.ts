import { useEffect, useRef } from 'react'
import type { ScreenBall } from '@/features/tree/pickBall'
import { stage } from '@/features/tree/stage'

/** Calls back on every frame with where a ball is now. The DOM follows it without a render per frame. */
export function useBallFrame(slot: number, onFrame: (ball: ScreenBall) => void) {
  const latest = useRef(onFrame)
  useEffect(() => {
    latest.current = onFrame
  })

  useEffect(() => {
    let frame: number
    const follow = () => {
      const ball = stage.balls[slot]
      if (ball) latest.current(ball)
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [slot])
}
