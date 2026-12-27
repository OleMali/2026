import { type RefObject, useEffect } from 'react'
import { pickBall } from '@/features/tree/pickBall'
import { type Spin, stage } from '@/features/tree/stage'
import { openFiles } from './openFiles'
import { startPhotoDrag } from './photoDrag'
import { useOrnaments } from './store'

const TREE_TURN = 0.008 // Radians per pixel.
const BALL_TURN = 0.014
const WHEEL_TURN = 0.005
const DRAG_THRESHOLD = 6

interface Press {
  id: number
  x: number
  y: number
  ball: number | null
  /** From the pointer to the middle of the ball it carries. */
  grip: { x: number; y: number }
  /** What the drag is turning or moving, once it is a drag. */
  turning: 'tree' | 'place' | Spin | null
}

/**
 * What a pointer can do:
 * - drag the tree to turn it
 * - drag a ball to hang it somewhere else
 * - click a ball to enlarge it, click anywhere else to put it back
 * - click any ball of an empty tree to choose the first photos
 * - after Ctrl+A, click anywhere to let go of the selection
 * - drag the enlarged ball sideways to spin it
 * - after pressing swap, drag the highlighted ball to carry its photo to another one
 * - swipe sideways on a touchpad to turn the tree, or the enlarged ball
 */
export function useStageGestures(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current
    if (!element) return
    let press: Press | null = null
    let last = { x: 0, time: 0 }
    let wantsFiles = false

    const store = () => useOrnaments.getState()
    const at = (event: PointerEvent) => pickBall(stage.balls, event.clientX, event.clientY)

    const hover = (event: PointerEvent) => {
      const ball = at(event)
      const { swapFrom, open, setHovered, setDropTarget } = store()
      element.style.cursor = ball === null ? 'grab' : 'pointer'
      if (swapFrom !== null) setDropTarget(ball === swapFrom ? null : ball)
      else setHovered(open === null ? ball : null)
    }

    const onDown = (event: PointerEvent) => {
      if (press || event.button !== 0) return
      wantsFiles = false
      const ball = at(event)
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, ball, grip: { x: 0, y: 0 }, turning: null }
      // Touching something that spins catches it.
      stage.velocity = 0
      const spin = ball === null ? undefined : stage.spins[ball]
      if (spin) spin.velocity = 0
    }

    const startTurning = (event: PointerEvent, { ball }: Press): Press['turning'] => {
      const { open, slots, swapFrom, setOpen, setHovered } = store()
      element.setPointerCapture(event.pointerId)
      element.style.cursor = 'grabbing'
      if (ball !== null && ball === open) return (stage.spins[ball] = { angle: 0, velocity: 0, held: true })
      stage.dragging = true
      setOpen(null)
      const grabbed = ball === null ? undefined : stage.balls[ball]
      if (ball !== null && grabbed && slots[ball] && swapFrom === null) {
        // Held where it was touched, so it doesn't jump under the finger.
        press!.grip = { x: grabbed.x - press!.x, y: grabbed.y - press!.y }
        stage.carried = { slot: ball, x: grabbed.x, y: grabbed.y, place: null }
        setHovered(ball)
        return 'place'
      }
      return 'tree'
    }

    const onMove = (event: PointerEvent) => {
      if (!press) {
        if (event.pointerType === 'mouse' && event.target instanceof HTMLCanvasElement) hover(event)
        return
      }
      if (event.pointerId !== press.id) return

      if (!press.turning) {
        if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_THRESHOLD) return
        const { swapFrom } = store()
        if (swapFrom !== null && press.ball === swapFrom) {
          press = null
          startPhotoDrag(swapFrom, event)
          return
        }
        press.turning = startTurning(event, press)
        last = { x: event.clientX, time: event.timeStamp }
        return
      }
      const dx = event.clientX - last.x
      const seconds = Math.max(event.timeStamp - last.time, 8) / 1000
      if (press.turning === 'place') {
        if (stage.carried) {
          stage.carried.x = event.clientX + press.grip.x
          stage.carried.y = event.clientY + press.grip.y
        }
      } else if (press.turning === 'tree') {
        stage.rotation += dx * TREE_TURN
        stage.velocity = (dx * TREE_TURN) / seconds
      } else {
        press.turning.angle += dx * BALL_TURN
        press.turning.velocity = (dx * BALL_TURN) / seconds
      }
      last = { x: event.clientX, time: event.timeStamp }
    }

    const onUp = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return
      const { ball, turning } = press
      press = null
      stage.dragging = false
      element.style.cursor = 'grab'

      if (turning === 'place') {
        const { carried } = stage
        stage.carried = null
        store().setHovered(null)
        if (carried?.place && event.type === 'pointerup') store().hang(carried.slot, carried.place)
        return
      }
      if (turning) {
        // A finger that rested before lifting didn't throw anything.
        const threw = event.type === 'pointerup' && event.timeStamp - last.time < 50
        const still = !threw || matchMedia('(prefers-reduced-motion: reduce)').matches
        if (turning === 'tree') {
          if (still) stage.velocity = 0
        } else {
          turning.held = false
          if (still) turning.velocity = 0
        }
        return
      }
      if (event.type === 'pointercancel') return

      const { slots, busy, swapFrom, allSelected, rest, swap, setSwapFrom, setOpen, setDropTarget } = store()
      if (allSelected) {
        rest()
      } else if (swapFrom !== null) {
        if (ball !== null && ball !== swapFrom) swap(swapFrom, ball)
        setSwapFrom(null)
        setDropTarget(null)
      } else if (slots.length === 0) {
        wantsFiles = ball !== null && !busy
      } else {
        setOpen(ball)
      }
    }

    // The click comes right after the finger lifts. Every browser lets a click open the files.
    const onClick = () => {
      if (wantsFiles) openFiles()
      wantsFiles = false
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || press) return // Ctrl is how browsers report a pinch.
      event.preventDefault()
      const { open } = store()
      // The touchpad sends its own momentum, so there is no velocity to add. A wheel scrolls
      // against the fingers, hence the minus: swipe right, turn right.
      if (open === null) {
        stage.velocity = 0
        stage.rotation -= event.deltaX * WHEEL_TURN
        return
      }
      const spin = (stage.spins[open] ??= { angle: 0, velocity: 0, held: false })
      spin.angle -= event.deltaX * WHEEL_TURN
    }

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as Element
      const elsewhere = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.closest?.('[role=dialog]')
      // By code too: on a Ukrainian keyboard, for example, the A key types another letter.
      const pressed = (letter: string) =>
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        (event.key.toLowerCase() === letter || (event.code === `Key${letter.toUpperCase()}` && !/^[a-z]$/i.test(event.key)))
      if (!elsewhere && pressed('z')) {
        event.preventDefault()
        store().undo()
      } else if (!elsewhere && pressed('a')) {
        event.preventDefault()
        store().selectAll()
      } else if (event.key === 'Escape') {
        store().rest()
      }
    }

    element.addEventListener('pointerdown', onDown)
    element.addEventListener('click', onClick)
    element.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('keydown', onKey)
    return () => {
      element.removeEventListener('pointerdown', onDown)
      element.removeEventListener('click', onClick)
      element.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('keydown', onKey)
    }
  }, [ref])
}
