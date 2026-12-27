import { type MouseEvent, useId, useRef, useState } from 'react'
import type { TitleLayout } from '@/features/tree/ballPose'
import { stage } from '@/features/tree/stage'
import styles from './BallTitle.module.css'
import type { Media } from './slots'
import { useOrnaments } from './store'
import { arcPath, arcPoint, arcRadius, BAND, layoutArc } from './titleArc'
import { TitleRows } from './TitleRows'
import { useBallFrame } from './useBallFrame'
import { MAX_LENGTH, useTitle } from './useTitle'

const FONT_SIZE = 16

/** The title of the enlarged photo. The tree style decides how it runs. */
export function BallTitle({ layout }: { layout: TitleLayout }) {
  const slot = useOrnaments((state) => state.open)
  const media = useOrnaments((state) => (state.open === null ? undefined : state.slots[state.open]))
  if (slot === null || !media) return null
  if (layout === 'curve') return <CurvedTitle key={media.id} slot={slot} media={media} />
  return <TitleRows key={media.id} slot={slot} media={media} layout={layout} />
}

/**
 * Curved around the bottom of the ball.
 * Browsers can't edit text on a curve. A real but invisible input takes the typing,
 * and the curve shows its text, cursor, and selection.
 */
function CurvedTitle({ slot, media }: { slot: number; media: Media }) {
  const pathId = `title-${useId().replace(/[^\w-]/g, '')}`
  const svg = useRef<SVGSVGElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const band = useRef<SVGPathElement>(null)
  const selected = useRef<SVGPathElement>(null)
  const line = useRef<SVGPathElement>(null)
  const text = useRef<SVGTextElement>(null)
  const ruler = useRef<SVGTextElement>(null)
  const cursor = useRef<SVGLineElement>(null)
  const { title, setTitle, isDoubleClick } = useTitle(media)
  const [focused, setFocused] = useState(false)

  /** Pixels from the start of the title to a character, at full size. */
  const offsetOf = (index: number) => (index > 0 && title ? ruler.current!.getSubStringLength(0, index) : 0)

  useBallFrame(slot, (ball) => {
    const radius = arcRadius(ball)
    const { scale, bandFrom, bandTo, textFrom, dots } = layoutArc(offsetOf(title.length), radius)
    stage.dots = arcPoint(dots, radius)
    const angleOf = (index: number) => textFrom + (offsetOf(index) * scale) / radius

    svg.current!.style.transform = `translate(${ball.x}px, ${ball.y}px)`
    input.current!.style.transform = `translate(${ball.x}px, ${ball.y + radius - BAND / 2}px)`
    band.current!.setAttribute('d', arcPath(bandFrom, bandTo, radius))

    // Letters stand on the line, so it runs a little lower than the middle of the band.
    const baseline = radius + FONT_SIZE * scale * 0.35
    line.current!.setAttribute('d', arcPath(textFrom, textFrom + Math.PI * 1.5, baseline))
    text.current!.style.fontSize = `${(FONT_SIZE * scale * baseline) / radius}px`

    const { selectionStart, selectionEnd, selectionDirection } = input.current!
    const [from, to] = [Math.min(selectionStart ?? 0, title.length), Math.min(selectionEnd ?? 0, title.length)]
    selected.current!.setAttribute('d', focused && from < to ? arcPath(angleOf(from), angleOf(to), radius) : '')
    const at = angleOf(selectionDirection === 'backward' ? from : to)
    const [top, bottom] = [arcPoint(at, radius - 9), arcPoint(at, radius + 9)]
    Object.entries({ x1: top.x, y1: top.y, x2: bottom.x, y2: bottom.y }).forEach(([name, value]) =>
      cursor.current!.setAttribute(name, String(value)),
    )
  })

  /** One click places the cursor. Two select the whole title, ready to be typed over. */
  const onClick = (event: MouseEvent) => {
    if (!isDoubleClick(event.timeStamp)) return placeCursor(event)
    input.current!.focus()
    input.current!.select()
  }

  const placeCursor = (event: MouseEvent) => {
    const ball = stage.balls[slot]!
    const radius = arcRadius(ball)
    const { scale, textFrom } = layoutArc(offsetOf(title.length), radius)
    const angle = Math.atan2(event.clientX - ball.x, event.clientY - ball.y)
    const offset = ((angle - textFrom) * radius) / scale
    let nearest = 0
    for (let i = 1; i <= title.length; i++)
      if (Math.abs(offsetOf(i) - offset) < Math.abs(offsetOf(nearest) - offset)) nearest = i
    input.current!.focus()
    input.current!.setSelectionRange(nearest, nearest)
  }

  return (
    <>
      <input
        ref={input}
        className={styles.input}
        aria-label="Title"
        maxLength={MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="done"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur()
        }}
      />
      <svg
        ref={svg}
        aria-hidden
        className={styles.title}
        onMouseDown={(event) => event.preventDefault()} // Keeps the focus where it is.
        onClick={onClick}
      >
        <defs>
          <path ref={line} id={pathId} />
        </defs>
        <path ref={band} className={styles.band} strokeWidth={BAND} />
        <path ref={selected} className={styles.selected} strokeWidth={BAND - 8} />
        <text ref={ruler} className={styles.ruler}>
          {title}
        </text>
        <text ref={text}>
          <textPath href={`#${pathId}`}>{title}</textPath>
        </text>
        <line
          ref={cursor}
          className={styles.cursor}
          data-focused={focused || undefined}
          visibility={focused || !title ? undefined : 'hidden'}
        />
      </svg>
    </>
  )
}
