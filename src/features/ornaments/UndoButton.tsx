import { useEffect, useState } from 'react'
import { Glass } from '@/components/Glass'
import { IconButton } from '@/components/IconButton'
import { useOrnaments } from './store'
import styles from './UndoButton.module.css'

const VISIBLE_FOR = 6000

/** Shows for a few seconds after a delete, on phones and tablets. They have no Ctrl+Z. */
export function UndoButton() {
  const deleted = useOrnaments((state) => state.deleted)
  const [held, setHeld] = useState(false)
  const { undo, forgetDeleted } = useOrnaments.getState()

  // Another delete, or an undo with more left to take back, starts the time again.
  useEffect(() => {
    if (!deleted) return setHeld(false)
    if (held) return
    const timer = setTimeout(forgetDeleted, VISIBLE_FOR)
    return () => clearTimeout(timer)
  }, [deleted, held, forgetDeleted])

  if (!deleted) return null

  return (
    <Glass
      className={styles.undo}
      // It never disappears from under a mouse or the keyboard.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <IconButton icon="arrow-u-up-left" label="Undo" variant="ghost" onClick={undo} />
    </Glass>
  )
}
