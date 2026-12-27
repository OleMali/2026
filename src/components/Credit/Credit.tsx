import clsx from 'clsx'
import styles from './Credit.module.css'

interface CreditProps {
  /** Each one on its own line. */
  lines: readonly string[]
  href: string
  className?: string
}

/** Who made it, handwritten like a signature. Opens in a new tab. */
export function Credit({ lines, href, className }: CreditProps) {
  return (
    <a className={clsx(styles.credit, className)} href={href} target="_blank" rel="noopener">
      {lines.join('\n')}
    </a>
  )
}
