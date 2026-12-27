import { useRef } from 'react'
import { stage } from '@/features/tree/stage'
import { unzoom } from '@/features/tree/zoomView'
import type { Media } from './slots'
import styles from './TitleRows.module.css'
import { rowsPose, rowsWidth } from './rowsPose'
import { useBallFrame } from './useBallFrame'
import { MAX_LENGTH, useTitle } from './useTitle'

/** Letters are 16 pixels, shown as 14. iPhones zoom the page in when you type into anything set smaller. */
const SCALE = 14 / 16

export interface TitleRowsProps {
  slot: number
  media: Media
}

/** The title of the enlarged photo in straight rows under its ball. */
export function TitleRows({ slot, media }: TitleRowsProps) {
  const box = useRef<HTMLDivElement>(null)
  const { title, setTitle, isDoubleClick, onFocus, onBlur } = useTitle(media)

  useBallFrame(slot, (ball) => {
    const element = box.current!
    // Measured without the pinch, so zooming in never moves words to another row.
    const normal = { ...ball, ...unzoom(ball, stage.pinch), radius: ball.radius / stage.pinch.zoom }
    element.style.maxWidth = `${rowsWidth(normal, window.innerWidth) / SCALE}px`
    const size = { width: element.offsetWidth * SCALE, height: element.offsetHeight * SCALE }
    const { x, y, dots } = rowsPose(ball, stage.outline, size)
    element.style.transform = `translate(${ball.x + x}px, ${ball.y + y}px) scale(${SCALE})`
    stage.dots = dots
  })

  return (
    <div ref={box} className={styles.title} data-empty={!title || undefined}>
      {/* A textarea can't fit its own text. This copy gives the box its size. */}
      <span aria-hidden className={styles.copy}>
        {title || ' '}
      </span>
      <textarea
        className={styles.input}
        aria-label="Title"
        rows={1}
        maxLength={MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="done"
        value={title}
        onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={(event) => isDoubleClick(event.timeStamp) && event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.currentTarget.blur()
        }}
      />
    </div>
  )
}
