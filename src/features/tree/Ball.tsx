import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { DoubleSide, type Group, MathUtils, type Mesh, type PerspectiveCamera, Vector3 } from 'three'
import { useOrnaments } from '@/features/ornaments/store'
import type { Media } from '@/features/ornaments/slots'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { readToken } from '@/tokens/readToken'
import type { BallPosition } from './ballLayout'
import { OPEN_TURN, openPosition, restingTurn } from './ballPose'
import { BallShadow } from './BallShadow'
import { Dust } from './Dust'
import { BALL_RADIUS } from './envelope'
import type { BallGeometry } from './flatBall'
import { GlassRim } from './GlassRim'
import { hangAt } from './hang'
import { HangingTitle } from './HangingTitle'
import { PhotoMaterial } from './PhotoMaterial'
import { stage } from './stage'
import type { TreeStyle } from './styles'
import { CARRY_LIFT } from './useCarriedBall'
import { useMediaTexture } from './useMediaTexture'
import { burned, useVanishUniforms, vanishClock, waveAt } from './vanish'

const UP = new Vector3(0, 1, 0)
const point = new Vector3()
const place = new Vector3()

/** Hanging balls float this many radii toward the viewer, or the tree would cut into them. */
const LIFT = 0.6
/** And this many more for each layer. */
const LAYER = 0.4
/** With more balls than this, each is small enough for a smaller picture. All together they take as much memory as before. */
const CROWDED = 50
/** Seconds a ball stays where a hand left it before it turns back to a face. */
const REST = 0.25

interface BallProps {
  slot: number
  /** null is a plain ball. */
  media: Media | null
  /** How many balls hang on the tree. */
  count: number
  /** 1 is a ball of BALL_RADIUS. */
  size: number
  position: BallPosition
  geometry: BallGeometry
  treeStyle: TreeStyle
}

export function Ball({ slot, media, count, size, position, geometry, treeStyle }: BallProps) {
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const label = useRef<Group>(null)
  const cap = useRef<Group>(null)
  const edge = useRef<Mesh>(null)
  const open = useOrnaments((state) => state.open === slot)
  const texture = useMediaTexture(media, count > CROWDED && !open)
  const raised = useOrnaments((state) => state.hovered === slot || state.dropTarget === slot || state.swapFrom === slot)
  /** Selected, being swapped, or about to receive a photo. */
  const highlighted = useOrnaments(
    (state) => state.allSelected || [state.swapFrom, state.carrying, state.dropTarget].includes(slot),
  )
  const vanishing = useOrnaments((state) => state.vanishing && media !== null)
  const vanish = useVanishUniforms(slot, treeStyle.pixelated)
  const reduced = useReducedMotion()
  /** How far it was turned by hand, in radians. Every half turn shows the picture again. */
  const turned = useRef(0)
  const rested = useRef(0)
  /** 0 is hanging, 1 is opened. */
  const opened = useRef(0)
  const wasOpen = useRef(false)
  const [start] = useState(position) // The frame loop moves it from here.

  // The tree rearranged: hang straight in the new place.
  useEffect(() => {
    stage.spins[slot] = undefined
  }, [slot, position.x, position.y, position.z])

  useFrame(({ camera, size: screen }, delta) => {
    const ball = group.current!
    const speed = reduced ? 1000 : 9
    const ease = 1 - Math.exp(-speed * delta)

    const carried = stage.carried?.slot === slot ? stage.carried.place : null
    const spot = carried ? hangAt(carried, BALL_RADIUS * size) : position

    let scale = raised ? size * 1.25 : size
    if (open) {
      const bottom = stage.rect.top + stage.rect.height
      const room = { height: screen.height, bottom }
      const free = stage.typing ? window.visualViewport : null
      const typing = free && { top: free.offsetTop, height: free.height, header: stage.rect.top }
      scale = openPosition(place, position, stage.rotation, camera as PerspectiveCamera, room, typing, stage.titleLayout)
    } else {
      const lift = (carried ? CARRY_LIFT : LIFT + (media?.place?.layer ?? 0) * LAYER) * BALL_RADIUS * size
      place.set(spot.x - Math.sin(stage.rotation) * lift, spot.y, spot.z + Math.cos(stage.rotation) * lift)
    }
    // An undo in the middle of it brings the photo back the same way.
    const { gone, age } = vanish
    age.value = vanishing ? vanishClock.time - waveAt(spot.y) : 0
    gone.value = vanishing ? burned(age.value) : MathUtils.damp(gone.value, 0, speed, delta)
    if (gone.value < 0.001) gone.value = 0
    scale *= 1 + Math.sin(gone.value * Math.PI) * 0.03
    const left = Math.max(0.001, 1 - gone.value)
    cap.current!.scale.setScalar(left)
    edge.current!.scale.z = left

    ball.scale.setScalar(MathUtils.damp(ball.scale.x, scale, speed, delta))
    // A carried ball keeps up with the finger.
    ball.position.lerp(place, carried ? 1 - Math.exp(-40 * delta) : ease)

    if (open !== wasOpen.current) {
      wasOpen.current = open
      stage.spins[slot] = undefined
    }
    const spin = stage.spins[slot]
    if (spin) {
      const moving = spin.held || spin.angle !== 0 || Math.abs(spin.velocity) > 1
      rested.current = moving ? 0 : rested.current + delta
      turned.current += spin.angle
      spin.angle = 0
      if (!spin.held) {
        turned.current += spin.velocity * delta
        spin.velocity = MathUtils.damp(spin.velocity, 0, 3, delta)
      }
    }
    // It always comes to rest on a face, never on its edge.
    if (!spin || rested.current > REST) {
      const face = Math.round(turned.current / Math.PI) * Math.PI
      turned.current = MathUtils.damp(turned.current, face, speed, delta)
    }
    opened.current = MathUtils.damp(opened.current, open ? 1 : 0, speed, delta)
    const facing = MathUtils.lerp(restingTurn(spot, stage.rotation), OPEN_TURN, opened.current)
    body.current!.rotation.y = facing - stage.rotation + turned.current
    // It doesn't spin with the ball. The enlarged ball has a title you can edit instead.
    label.current!.rotation.y = facing - stage.rotation
    label.current!.visible = opened.current < 0.1

    // Publish the screen position, so hit testing and the DOM buttons never have to ask three.js.
    point.copy(ball.position).applyAxisAngle(UP, stage.rotation)
    const depth = point.z
    const distance = camera.position.z - point.z
    point.project(camera)
    const { view } = stage
    stage.balls[slot] = {
      x: view.x + (((point.x + 1) / 2) * screen.width) / view.zoom,
      y: view.y + (((1 - point.y) / 2) * screen.height) / view.zoom,
      radius: (((BALL_RADIUS * ball.scale.x) / distance) * camera.projectionMatrix.elements[5]! * screen.height) / 2 / view.zoom,
      depth: vanishing ? -1 : depth, // What is disappearing can't be picked.
      open,
    }
  })

  return (
    <group ref={group} position={[start.x, start.y, start.z]} scale={0.001}>
      <group ref={body}>
        <mesh geometry={geometry.faces}>
          {texture ? (
            <PhotoMaterial photo={texture} vanish={vanish} />
          ) : (
            <treeStyle.BallMaterial slot={slot} />
          )}
        </mesh>
        {texture && <GlassRim geometry={geometry.rim} photo={texture} vanish={vanish} />}
        {texture && (
          <Dust photo={texture} outline={treeStyle.outline} balls={count} vanish={vanish} visible={vanishing} />
        )}
        <mesh ref={edge} geometry={geometry.edge}>
          <meshStandardMaterial color={readToken('--scene-cap')} roughness={0.4} />
        </mesh>
        {highlighted ? (
          <mesh geometry={geometry.highlight}>
            <meshBasicMaterial color={readToken('--scene-highlight')} side={DoubleSide} />
          </mesh>
        ) : (
          <BallShadow geometry={geometry.shadow} vanish={vanish} />
        )}
        <group ref={cap} position-y={geometry.top}>
          <mesh position-y={0.02}>
            <cylinderGeometry args={[0.055, 0.065, 0.07, 16]} />
            <meshStandardMaterial color={readToken('--scene-cap')} roughness={0.4} />
          </mesh>
          <mesh position-y={0.075}>
            <torusGeometry args={[0.03, 0.008, 8, 20]} />
            <meshStandardMaterial color={readToken('--scene-cap')} roughness={0.4} />
          </mesh>
        </group>
      </group>
      <group ref={label}>
        {media?.title?.trim() && <HangingTitle title={media.title.trim()} treeStyle={treeStyle} size={size} vanish={vanish} />}
      </group>
    </group>
  )
}
