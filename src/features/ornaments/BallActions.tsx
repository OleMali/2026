import { useRef, useState } from 'react'
import { Glass } from '@/components/Glass'
import { IconButton } from '@/components/IconButton'
import { stage } from '@/features/tree/stage'
import styles from './BallActions.module.css'
import { startPhotoDrag } from './photoDrag'
import { useOrnaments } from './store'
import { trackOf } from './titleLine'
import { useBallFrame } from './useBallFrame'

const EDGE = 8

/** Three dots next to the title of the enlarged ball. They open replace, swap, and delete. */
export function BallActions() {
  const slot = useOrnaments((state) => state.open ?? state.carrying)
  // Keyed, so the next ball starts with its tools closed.
  return slot === null ? null : <Actions key={slot} slot={slot} />
}

function Actions({ slot }: { slot: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [expanded, setExpanded] = useState(false)
  const filled = useOrnaments((state) => state.slots[slot] !== undefined)
  // A finger that started on the swap button needs that button to exist until it lifts.
  const hidden = useOrnaments((state) => state.open === null)
  const busy = useOrnaments((state) => state.busy)
  const { replace, remove, setSwapFrom, setOpen } = useOrnaments.getState()

  useBallFrame(slot, (ball) => {
    const element = ref.current!
    const { offsetWidth: width, offsetHeight: height } = element
    const dots = stage.dots ?? trackOf(ball).at(0)
    // The dots stay where they are. The tools open above them, clear of the title.
    const x = ball.x + dots.x - width / 2
    const y = ball.y + dots.y + width / 2 - height
    const left = Math.max(EDGE, Math.min(x, window.innerWidth - width - EDGE))
    const top = Math.max(EDGE, Math.min(y, window.innerHeight - height - EDGE))
    element.style.transform = `translate(${left}px, ${top}px)`
  })

  return (
    <div ref={ref} className={styles.actions} style={{ visibility: hidden ? 'hidden' : undefined }}>
      <input
        ref={input}
        type="file"
        accept="image/*,video/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void replace(slot, file)
          event.target.value = ''
        }}
      />
      <Glass role="group" aria-label={`Ball ${slot + 1}`} className={styles.bar}>
        <IconButton
          icon="dots-three"
          label="More"
          variant="ghost"
          className={styles.dots}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        />
        {expanded && (
          <>
            <IconButton
              icon="plus"
              label={filled ? 'Choose a different photo or video' : 'Add a photo or video'}
              variant="ghost"
              disabled={busy}
              onClick={() => input.current?.click()}
            />
            {filled && (
              <>
                <IconButton
                  icon="arrows-left-right"
                  label="Swap: drag to another ball"
                  variant="ghost"
                  className={styles.swap}
                  onPointerDown={(event) => {
                    const { clientX, clientY, pointerId } = event
                    // A press highlights the ball for swapping. A press that moves carries the photo right away.
                    const onMove = (move: PointerEvent) => {
                      if (move.pointerId !== pointerId || Math.hypot(move.clientX - clientX, move.clientY - clientY) < 6)
                        return
                      stop()
                      startPhotoDrag(slot, move)
                    }
                    const stop = () => {
                      window.removeEventListener('pointermove', onMove)
                      window.removeEventListener('pointerup', stop)
                      window.removeEventListener('pointercancel', stop)
                    }
                    window.addEventListener('pointermove', onMove)
                    window.addEventListener('pointerup', stop)
                    window.addEventListener('pointercancel', stop)
                  }}
                  onClick={() => {
                    setOpen(null)
                    setSwapFrom(slot)
                  }}
                />
                <IconButton icon="trash" label="Delete" variant="ghost" onClick={() => remove(slot)} />
              </>
            )}
          </>
        )}
      </Glass>
    </div>
  )
}
