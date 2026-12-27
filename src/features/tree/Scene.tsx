import { useFrame, useThree } from '@react-three/fiber'
import { Fragment, useEffect, useRef } from 'react'
import { type Group, MathUtils, PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { readToken } from '@/tokens/readToken'
import { Balls } from './Balls'
import { fitCamera } from './fitCamera'
import { Garland } from './Garland'
import { Snow } from './Snow'
import { stage } from './stage'
import { type TreeStyle, treeStyles, type TreeStyleValue } from './styles'
import { useBackdrop } from './useBackdrop'
import { useCarriedBall } from './useCarriedBall'
import { useRecorder } from './useRecorder'
import { useSharpZoom } from './useSharpZoom'

export function Scene({ treeStyle }: { treeStyle: TreeStyleValue }) {
  const tree = useRef<Group>(null)
  const style: TreeStyle = treeStyles.find(({ value }) => value === treeStyle) ?? treeStyles[0]
  useReflections()
  useBackdrop()
  useRecorder()
  useSharpZoom()
  useCarriedBall()

  useFrame(({ camera, size }, delta) => {
    const { y, distance } = fitCamera(stage.frame ?? stage.rect, size.height)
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
      <Snow square={style.pixelated} />
    </Fragment>
  )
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
