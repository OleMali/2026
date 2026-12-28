import { useEffect } from 'react'
import { Glass } from '@/components/Glass'
import { Icon } from '@/components/Icon'
import styles from './Notice.module.css'
import { useOrnaments } from './store'

/** Long enough to read twice. */
const STAYS_FOR = 5000

/** Says what went wrong, then goes away. */
export function Notice() {
  const notice = useOrnaments((state) => state.notice)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(useOrnaments.getState().forgetNotice, STAYS_FOR)
    return () => clearTimeout(timer)
  }, [notice])

  if (!notice) return null
  return (
    <Glass key={notice} className={styles.chip}>
      <Icon name="warning-circle" />
      {notice}
    </Glass>
  )
}
