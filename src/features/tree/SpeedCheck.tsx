import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

const FRAMES = 60
const TOO_SLOW = 1 / 40
/** A hidden tab or a photo being decoded, not a slow GPU. */
const PAUSE = 0.2
/** Loading is always slow, so it doesn't count. */
const WARMUP = 3

/** Calls back when the scene can't stay above 40 frames per second. */
export function SpeedCheck({ onSlow }: { onSlow: () => void }) {
  const counted = useRef({ frames: 0, seconds: 0 })
  useFrame(({ clock }, delta) => {
    if (clock.elapsedTime < WARMUP || delta > PAUSE) return
    const count = counted.current
    count.frames++
    count.seconds += delta
    if (count.frames < FRAMES) return
    if (count.seconds / count.frames > TOO_SLOW) onSlow()
    counted.current = { frames: 0, seconds: 0 }
  })
  return null
}
