import { pickBall } from '@/features/tree/pickBall'
import { stage } from '@/features/tree/stage'
import { mediaUrl } from './mediaUrl'
import styles from './photoDrag.module.css'
import { useOrnaments } from './store'

/**
 * Carries a photo from its ball to another one. The copy under the pointer is a
 * plain DOM node moved with `transform`, so it tracks the finger 1:1.
 */
export function startPhotoDrag(from: number, start: PointerEvent) {
  const { slots, swap, setOpen, setDropTarget } = useOrnaments.getState()
  const media = slots[from]
  const ball = stage.balls[from]
  if (!media || !ball) return

  const size = Math.min(Math.max(ball.radius * 2, 56), 96)
  const ghost = document.createElement(media.kind === 'video' ? 'video' : 'img')
  ghost.src = mediaUrl(media)
  ghost.className = styles.ghost!
  ghost.style.width = ghost.style.height = `${size}px`
  ghost.style.clipPath = `polygon(${stage.outline.map(([x, y]) => `${50 + x * 50}% ${50 - y * 50}%`).join()})`
  if (ghost instanceof HTMLVideoElement) ghost.muted = true
  const place = (x: number, y: number) => `translate(${x - size / 2}px, ${y - size / 2}px)`
  ghost.style.transform = place(start.clientX, start.clientY)
  document.body.append(ghost)
  useOrnaments.setState({ carrying: from })
  setOpen(null)

  const target = (event: PointerEvent) => {
    const hit = pickBall(stage.balls, event.clientX, event.clientY)
    return hit === from ? null : hit
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return
    ghost.style.transform = place(event.clientX, event.clientY)
    setDropTarget(target(event))
  }

  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onEnd)
    window.removeEventListener('pointercancel', onEnd)
    setDropTarget(null)
    useOrnaments.setState({ carrying: null, swapFrom: null })

    const to = event.type === 'pointerup' ? target(event) : null
    if (to !== null) {
      swap(from, to)
      ghost.remove()
      return
    }
    // Missed: the photo goes back to where it came from.
    const home = stage.balls[from] ?? ball
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    ghost
      .animate(reduced ? { opacity: 0 } : { transform: place(home.x, home.y) }, {
        duration: 200,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'forwards',
      })
      .finished.finally(() => ghost.remove())
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onEnd)
  window.addEventListener('pointercancel', onEnd)
}
