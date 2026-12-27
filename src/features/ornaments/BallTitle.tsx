import { type MouseEvent, useId, useRef, useState } from 'react'
import type { TitleLayout } from '@/features/tree/ballPose'
import { stage } from '@/features/tree/stage'
import styles from './BallTitle.module.css'
import type { Media } from './slots'
import { useOrnaments } from './store'
import { BAND, bandPath, layoutTitle, trackOf, trackPath } from './titleLine'
import { TitleRows } from './TitleRows'
import { useBallFrame } from './useBallFrame'
import { MAX_LENGTH, useTitle } from './useTitle'

const FONT_SIZE = 16

/** The title of the enlarged photo. The tree style decides how it runs. */
export function BallTitle({ layout }: { layout: TitleLayout }) {
  const slot = useOrnaments((state) => state.open)
  const media = useOrnaments((state) => (state.open === null ? undefined : state.slots[state.open]))
  if (slot === null || !media) return null
  if (layout === 'rows') return <TitleRows key={media.id} slot={slot} media={media} />
  return <CurvedTitle key={media.id} slot={slot} media={media} />
}

/**
 * Around the bottom of the ball, following its shape.
 * Browsers can't edit text on a curve. A real but invisible input takes the typing,
 * and the curve shows its text, cursor, and selection.
 */
function CurvedTitle({ slot, media }: { slot: number; media: Media }) {
  const pathId = `title-${useId().replace(/[^\w-]/g, '')}`
  const svg = useRef<SVGSVGElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const glass = useRef<HTMLDivElement>(null)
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
    const track = trackOf(ball)
    const { scale, bandFrom, bandTo, textFrom, dots } = layoutTitle(offsetOf(title.length), track)
    stage.dots = track.at(dots)
    const along = (index: number) => textFrom + offsetOf(index) * scale

    svg.current!.style.transform = `translate(${ball.x}px, ${ball.y}px)`
    input.current!.style.transform = `translate(${ball.x}px, ${ball.y + track.at(0).y - BAND / 2}px)`
    band.current!.setAttribute('d', bandPath(track, bandFrom, bandTo))
    const reach = track.at(0).y + BAND * 2 // Far enough for the band on every side.
    const pane = glass.current!.style
    pane.width = pane.height = `${reach * 2}px`
    pane.transform = `translate(${ball.x - reach}px, ${ball.y - reach}px)`
    pane.clipPath = `path('${bandPath(track, bandFrom, bandTo, reach)}')`

    // Letters stand on the line, so it runs a little lower than the middle of the band, which makes it longer.
    // The path goes past the last letter, or rounding could cut it off.
    line.current!.setAttribute('d', trackPath(track, textFrom, -textFrom + BAND, FONT_SIZE * scale * 0.35))
    text.current!.style.fontSize = `${FONT_SIZE * scale}px`

    const { selectionStart, selectionEnd, selectionDirection } = input.current!
    const [from, to] = [Math.min(selectionStart ?? 0, title.length), Math.min(selectionEnd ?? 0, title.length)]
    selected.current!.setAttribute('d', focused && from < to ? trackPath(track, along(from), along(to)) : '')
    const at = along(selectionDirection === 'backward' ? from : to)
    const [top, bottom] = [track.at(at, -9), track.at(at, 9)]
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
    const track = trackOf(ball)
    const { scale, textFrom } = layoutTitle(offsetOf(title.length), track)
    const distance = (index: number) => {
      const { x, y } = track.at(textFrom + offsetOf(index) * scale)
      return Math.hypot(event.clientX - ball.x - x, event.clientY - ball.y - y)
    }
    let nearest = 0
    for (let i = 1; i <= title.length; i++) if (distance(i) < distance(nearest)) nearest = i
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
      <div ref={glass} aria-hidden className={styles.glass} />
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
        <path ref={band} className={styles.band} />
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
