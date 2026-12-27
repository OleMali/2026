import { useEffect, useRef, useState } from 'react'
import { stage } from '@/features/tree/stage'
import type { Media } from './slots'
import { useOrnaments } from './store'

export const MAX_LENGTH = 32
const SAVE_AFTER = 500
const DOUBLE_CLICK = 400

/** The title being typed. Saved after a pause, and at once when the ball closes. */
export function useTitle({ id, title: saved = '' }: Media) {
  const [title, setTitle] = useState(saved)
  const latest = useRef(title)
  const clickedAt = useRef(-Infinity)

  useEffect(() => {
    latest.current = title
    const timer = setTimeout(() => useOrnaments.getState().setTitle(id, title), SAVE_AFTER)
    return () => clearTimeout(timer)
  }, [id, title])
  useEffect(
    () => () => {
      useOrnaments.getState().setTitle(id, latest.current)
      stage.dots = null
    },
    [id],
  )

  /** Timed by hand: not every phone reports a double tap. */
  const isDoubleClick = (timeStamp: number) => {
    const twice = timeStamp - clickedAt.current < DOUBLE_CLICK
    clickedAt.current = timeStamp
    return twice
  }

  return { title, setTitle, isDoubleClick }
}
