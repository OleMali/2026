import { Glass } from '@/components/Glass'
import { Icon } from '@/components/Icon'
import styles from './DeleteAll.module.css'
import { useOrnaments } from './store'
import { useDeleteAll } from './useDeleteAll'

/** Shows while every ball is selected, after Ctrl+A or ⌘A. */
export function DeleteAll() {
  const selected = useOrnaments((state) => state.allSelected)
  const deleteAll = useDeleteAll()
  if (!selected) return null
  return (
    <Glass className={styles.chip}>
      <button type="button" className={styles.button} onClick={deleteAll}>
        Delete all
        <Icon name="x" />
      </button>
    </Glass>
  )
}
