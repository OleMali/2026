import { useRef } from 'react'
import { stage } from '@/features/tree/stage'
import type { Media } from './slots'
import styles from './TitleRows.module.css'
import { rowsPose, rowsWidth } from './rowsPose'
import { useBallFrame } from './useBallFrame'
import { MAX_LENGTH, useTitle } from './useTitle'

export interface TitleRowsProps {
  slot: number
  media: Media
  layout: 'rows' | 'edge'
}

/** The title of the enlarged photo in straight rows, under its ball or along the lower right side. */
export function TitleRows({ slot, media, layout }: TitleRowsProps) {
  const box = useRef<HTMLDivElement>(null)
  const { title, setTitle, isDoubleClick } = useTitle(media)

  useBallFrame(slot, (ball) => {
    const element = box.current!
    element.style.maxWidth = `${rowsWidth(layout, ball, window.innerWidth)}px`
    const size = { width: element.offsetWidth, height: element.offsetHeight }
    const { x, y, tilt, dots } = rowsPose(layout, ball, stage.outline, size)
    element.style.transform = `translate(${ball.x + x}px, ${ball.y + y}px) rotate(${tilt}rad)`
    stage.dots = dots
  })

  return (
    <div ref={box} className={styles.title} data-layout={layout} data-empty={!title || undefined}>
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
