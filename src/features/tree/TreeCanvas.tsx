import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { track } from '@/features/analytics/analytics'
import { FOV } from './fitCamera'
import { Scene } from './Scene'
import { fastRatio, sharpRatio } from './sharpness'
import { SpeedCheck } from './SpeedCheck'
import type { TreeStyleValue } from './styles'

const measure = () => ({ ratio: window.devicePixelRatio, width: window.innerWidth, height: window.innerHeight })

export function TreeCanvas({ treeStyle }: { treeStyle: TreeStyleValue }) {
  const [screen, setScreen] = useState(measure)
  const [slow, setSlow] = useState(false)

  // Also fires when the window moves to a monitor with other pixels.
  useEffect(() => {
    const update = () => setScreen(measure())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return (
    <Canvas
      flat // Tone mapping would shift the colors of people's photos.
      dpr={slow ? fastRatio(screen.ratio) : sharpRatio(screen.ratio, screen.width, screen.height)}
      camera={{ fov: FOV, near: 0.1, far: 200 }}
      fallback={<p>This page needs WebGL.</p>}
    >
      <Scene treeStyle={treeStyle} />
      {!slow && (
        <SpeedCheck
          onSlow={() => {
            setSlow(true)
            track('slow_tree')
          }}
        />
      )}
    </Canvas>
  )
}
