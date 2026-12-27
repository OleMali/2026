import { useEffect } from 'react'
import { Glass } from '@/components/Glass'
import styles from './MemoryCount.module.css'
import { useOrnaments } from './store'

/** Long enough to read. Most uploads take less than a second. */
const STAYS_FOR = 3000

/** Counts photos and videos while they are being added, then goes away. */
export function MemoryCount() {
  const uploaded = useOrnaments((state) => state.uploaded)
  const busy = useOrnaments((state) => state.busy)

  useEffect(() => {
    if (busy || uploaded === 0) return
    const timer = setTimeout(useOrnaments.getState().forgetUploaded, STAYS_FOR)
    return () => clearTimeout(timer)
  }, [busy, uploaded])

  if (uploaded === 0) return null
  return (
    <Glass className={styles.chip}>
      {uploaded === 1 ? '1 memory is uploaded' : `${uploaded} memories are uploaded`}
    </Glass>
  )
}
