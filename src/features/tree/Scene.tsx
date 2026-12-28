import { useFrame, useThree } from '@react-three/fiber'
import { Fragment, useEffect, useRef } from 'react'
import { type Group, MathUtils, PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { readToken } from '@/tokens/readToken'
import { useOrnaments } from '@/features/ornaments/store'
import { treeWidth } from './ballLayout'
import { Balls, PLAIN_BALLS } from './Balls'
import { fitCamera } from './fitCamera'
import { Garland } from './Garland'
import { Snow } from './Snow'
import { stage } from './stage'
import { StarGlow } from './StarGlow'
import { type TreeStyle, treeStyles, type TreeStyleValue } from './styles'
import { useCarriedBall } from './useCarriedBall'
import { useRecorder } from './useRecorder'
import { useSharpZoom } from './useSharpZoom'
import { GLOW_AT, GLOW_FADE, vanishClock } from './vanish'

export function Scene({ treeStyle }: { treeStyle: TreeStyleValue }) {
  const tree = useRef<Group>(null)
  const count = useOrnaments((state) => state.slots.length) || PLAIN_BALLS
  const width = useRef(treeWidth(count))
  const style: TreeStyle = treeStyles.find(({ value }) => value === treeStyle) ?? treeStyles[0]
  useReflections()
  useRecorder()
  useSharpZoom()
  useCarriedBall()

  useFrame(({ camera, size }, delta) => {
    advanceVanish(delta)
    // On phones, narrower trees come closer. Gently, because the balls are still moving to their new places.
    width.current = MathUtils.damp(width.current, treeWidth(count), 6, delta)
    const { y, distance } = stage.frame
      ? fitCamera(stage.frame, size.height)
      : fitCamera(stage.rect, size.height, width.current)
    camera.position.set(0, y, distance)
    camera.updateMatrixWorld()

    if (!stage.dragging) {
      stage.rotation += stage.velocity * delta
      stage.velocity = MathUtils.damp(stage.velocity, 0, 3, delta)
    }
    tree.current!.rotation.y = stage.rotation
  }, -1) // Before everything that reads the camera or the rotation.

  return (
    // The key remounts everything, so each part reads the new theme's tokens.
    <Fragment key={style.value}>
      <color attach="background" args={[readToken('--bg')]} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 7, 8]} intensity={2.2} />
      <directionalLight position={[-6, 3, -4]} intensity={1} />
      <group ref={tree}>
        <style.Tree />
        <Garland />
        <Balls treeStyle={style} />
      </group>
      <StarGlow />
      <Snow square={style.pixelated} />
    </Fragment>
  )
}

function advanceVanish(delta: number) {
  const { vanishing, slots } = useOrnaments.getState()
  const running = vanishClock.time >= 0
  if (!running) vanishClock.time = vanishing ? 0 : -1
  // The glow fades after the photos are gone. An undo stops everything.
  else if ((!vanishing && slots.length > 0) || vanishClock.time > GLOW_AT + GLOW_FADE) vanishClock.time = -1
  else vanishClock.time += delta
}

/** Glass needs something to reflect. This room is generated, so there is no HDR file to download. */
function useReflections() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    const generator = new PMREMGenerator(gl)
    const target = generator.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = 0.5
    generator.dispose()
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl, scene])
}
