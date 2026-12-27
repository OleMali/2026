import { Glass } from '@/components/Glass'
import styles from './MemoryCount.module.css'
import { useOrnaments } from './store'

/** How many photos and videos hang on the tree. Nothing on an empty one. */
export function MemoryCount() {
  const count = useOrnaments((state) => state.slots.length)
  if (count === 0) return null
  return <Glass className={styles.chip}>{count === 1 ? '1 memory is uploaded' : `${count} memories are uploaded`}</Glass>
}
